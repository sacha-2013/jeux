// Le mannequin : charge les données, mélange les morphologies, replace le squelette, fabrique le maillage.
import * as THREE from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
export let H, A; let blob, ablob; const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const lireBin = async u => { const r = await fetch(u); if (!r.ok) throw new Error('fichier manquant : ' + u); return gunzipSync(new Uint8Array(await r.arrayBuffer())).buffer; };
export async function charger(base = 'donnees/', v = '') { [H, blob, A, ablob] = await Promise.all([fetch(base + 'corps.json' + v).then(r => r.json()), lireBin(base + 'corps.bin' + v), fetch(base + 'anims.json' + v).then(r => r.json()), lireBin(base + 'anims.bin' + v)]); preparer(); }
let T0, NP, BASE, RV, UV, SI, SW, JX, TB; export let tete, reste;
const vue = (T, o, n) => new T(blob, o, n);
// Déformations localisées du visage en coordonnées du modèle avant mise à l’échelle.
// Les poids s'annulent sur la ligne médiane pour éviter toute cassure.
function relief26(P,p,ajouter){
 if(p.genre!==0||p.base||!p.r)return;
 for(const [cle,cible,force] of [['ecartSourcils','sourcilH',.42],['ecartBouche','boucheA',.48],['ecartJoues','pommettes',.33]]){
  const v=p.r[cle];if(!Number.isFinite(v)||!v)continue;
  const delta=new Float32Array(P.length);
  ajouter(delta,'r:'+cible+':+',.5);ajouter(delta,'r:'+cible+':-',-.5);
  for(let i=0;i<P.length;i+=3){
   const w=Math.tanh(P[i]*9)*force*Math.max(-1,Math.min(1,v));
   P[i]+=delta[i]*w;P[i+1]+=delta[i+1]*w;P[i+2]+=delta[i+2]*w;
  }
 }
}

function preparer() {
  H.reglages.push(...[{"k": "ecartSourcils", "r": "yeux", "n": "Asymétrie des sourcils", "m": 1, "f26": true}, {"k": "ecartBouche", "r": "bouche", "n": "Asymétrie du sourire", "m": 1, "f26": true}, {"k": "ecartJoues", "r": "tete", "n": "Asymétrie des pommettes", "m": 1, "f26": true}]);
  NP = H.nv + H.joints.length; BASE = vue(Float32Array, H.base, NP * 3); RV = vue(Uint16Array, H.rv, H.nr); const uv = vue(Uint16Array, H.uv, H.nr * 2); UV = new Float32Array(H.nr * 2); for (let i = 0; i < uv.length; i++) UV[i] = uv[i] / 65535;
  SI = vue(Uint8Array, H.si, H.nv * 4); SW = vue(Uint8Array, H.sw, H.nv * 4); JX = Object.fromEntries(H.joints.map((n, i) => [n, H.nv + i]));
  TB = Object.fromEntries(Object.entries(H.parts).map(([k, [o, n]]) => [k, vue(Uint16Array, o, n)])); TB.leger = TB.L_corps;
  T0 = TB.tout;
  // la tête (tout ce que les expressions touchent) est à part : le visage bouge, pas le reste
  const t = new Uint8Array(H.nv); for (const [n, c] of Object.entries(H.cibles)) if (n[0] === 'x') { const ix = vue(Uint16Array, c[2], c[1]); for (const i of ix) if (i < H.nv) t[i] = 1; }
  const couper = T => { const a = [], b = []; for (let i = 0; i < T.length; i += 3) (t[RV[T[i]]] || t[RV[T[i + 1]]] || t[RV[T[i + 2]]] ? a : b).push(T[i], T[i + 1], T[i + 2]); return [a, b]; };
  [tete, reste] = couper(TB.corps); if (TB.leger) [tete.leger, reste.leger] = couper(TB.leger);
}
export function ajouter(P, nom, w) { // additionne une morphologie
  const c = H.cibles[nom]; if (!c || Math.abs(w) < 1e-4) return; const k = c[0] * w / 32767;
  if (!c[1]) { const d = vue(Int16Array, c[2], NP * 3); for (let i = 0; i < NP; i++) { P[i * 3] += d[i] * k; P[i * 3 + 1] += d[NP + i] * k; P[i * 3 + 2] += d[2 * NP + i] * k; } }
  else { const n = c[1], ix = vue(Uint16Array, c[2], n), d = vue(Int16Array, c[3], n * 3); for (let j = 0; j < n; j++) { const i = ix[j] * 3; P[i] += d[j] * k; P[i + 1] += d[n + j] * k; P[i + 2] += d[2 * n + j] * k; } }
}
const trois = x => ({ min: Math.max(0, 1 - 2 * x), average: 1 - Math.abs(2 * x - 1), max: Math.max(0, 2 * x - 1) });
const hauteurDe = P => { let a = 1e9, b = -1e9; for (let i = 0; i < H.nv; i++) { const y = P[i * 3 + 1]; if (y < a) a = y; if (y > b) b = y; } return [a, b]; };
export const ride = p => { const t = Math.max(0, Math.min(1, (p.age - 32) / 43)); return t * (1.4 - .4 * t); }; const AGE = { sourire: 1, cernes: .8, paupiere: -.7, joueC: .45, joues: -.3, double: .4, boucheA: -.45, lobes: .7, sourcilH: -.35, levreE: -.4, nezT: -.12, tempes: -.4 };
// Le corps des hommes : des cuisses qui prennent du muscle (avant, seul le mollet grossissait) et des pectoraux larges et plats (avant, deux boules qui retombaient).
const pente = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let VOIS; // les voisins de chaque point de la peau
function voisins() { if (VOIS) return VOIS; const T = TB.tout, S = new Map(), met = (a, b) => { let s = S.get(a); if (!s) S.set(a, s = new Set()); s.add(b); }; for (let i = 0; i < T.length; i += 3) for (let j = 0; j < 3; j++) { const a = RV[T[i + j]], b = RV[T[i + (j + 1) % 3]]; met(a, b); met(b, a); } return VOIS = new Map([...S].map(([k, s]) => [k, [...s]])); }
function homme(P, p) {
  const V = voisins(), mj = (p.r || {}).mJambes || 0, plus = p.genre * (.045 + .15 * Math.max(0, Math.min(1, (p.muscle - .45) / .55)) + .05 * Math.max(0, mj));
  if (plus > .001) for (const c of 'LR') { const h = joint(P, 'thigh.' + c), g = joint(P, 'shin.' + c), s = Math.sign(h.x); for (const i of V.keys()) { const x = P[i * 3], t = (h.y - P[i * 3 + 1]) / (h.y - g.y); if (x * s < 0 || t < -.2 || t > 1) continue; const cx = h.x + (g.x - h.x) * t, cz = h.z + (g.z - h.z) * t, dx = x - cx, dz = P[i * 3 + 2] - cz; if (Math.hypot(dx, dz) > .19) continue; const f = plus * pente(-.2, .2, t) * pente(1.02, .3, t), nx = cx + dx * (1 + f * (dx * s < 0 ? .7 : 1)); P[i * 3] = s * Math.max(Math.min(.004, x * s), nx * s); P[i * 3 + 2] = cz + dz * (1 + f * (dz > 0 ? 1.05 : .95)); } }
  for (const c of 'LR') { const g = joint(P, 'shin.' + c), h = joint(P, 'foot.' + c), s = Math.sign(g.x); for (const i of V.keys()) { const x = P[i * 3], t = (g.y - P[i * 3 + 1]) / (g.y - h.y); if (x * s < 0 || t < 0 || t > 1.02) continue; const cx = g.x + (h.x - g.x) * t, cz = g.z + (h.z - g.z) * t, dx = x - cx, dz = P[i * 3 + 2] - cz; if (Math.hypot(dx, dz) > .14) continue; const mo = pente(.02, .28, t) * pente(.62, .32, t), ch = pente(.45, .75, t) * pente(1.02, .9, t), r = Math.hypot(dx, dz) || 1, ar = Math.max(0, -dz / r), f = 1 + p.genre * (mo * .10 * ar * ar - ch * .10); P[i * 3] = cx + dx * f; P[i * 3 + 2] = cz + dz * f; } } // la jambe : un vrai mollet derrière, une cheville plus fine
  const b = joint(P, 'spine.003'), n = joint(P, 'neck'), e = joint(P, 'upper_arm.L'), H1 = n.y - b.y, L = [], M = []; // les pectoraux : on étale le relief, puis on redonne un peu d'épaisseur en haut
  const F = [], R2 = new Map(); for (const i of V.keys()) { const x = Math.abs(P[i * 3]) / e.x, y = (P[i * 3 + 1] - b.y) / H1; if (x > 1.12 || y < -1.05 || y > .95 || P[i * 3 + 2] < b.z + .03) continue; let a = 0; const v = V.get(i); for (const j of v) a += (P[j * 3] - P[i * 3]) ** 2 + (P[j * 3 + 1] - P[i * 3 + 1]) ** 2; F.push(i); R2.set(i, a / v.length); const m = pente(PEC[0], PEC[1], y) * pente(PEC[3], PEC[2], y) * pente(1, .7, x) * pente(b.z + .03, b.z + .08, P[i * 3 + 2]); if (m > .001) { L.push(i); M.push(m); } }
  const fort = Math.max(0, Math.min(1, (p.muscle - .5) * 1.6 + Math.max(0, (p.r || {}).mPecs || 0) * .5)), S = (PEC[4] * (1 + .5 * fort)) ** 2 * 2, D = L.map(i => { let q = 0, w = 0; for (const j of F) { const d = (P[j * 3] - P[i * 3]) ** 2 + (P[j * 3 + 1] - P[i * 3 + 1]) ** 2; if (d > S * 4) continue; const g = Math.exp(-d / S) * R2.get(j); q += g * P[j * 3 + 2]; w += g; } return w ? q / w - P[i * 3 + 2] : 0; });
  L.forEach((i, k) => { const y = (P[i * 3 + 1] - b.y) / H1; P[i * 3 + 2] += (D[k] * Math.min(1, PEC[5] + .3 * fort) + PEC[6] * pente(-.5, .1, y)) * M[k] * p.genre; });
}
const PEC = [-.78, -.5, .3, .7, .03, .75, .004]; // hauteurs du torse (bas, haut), taille du lissage, force, épaisseur redonnée
const HOMME = { machoire: .4, mentonL: .28, mentonH: .06, mentonP: .1, cou: .4, sourcilH: -.3, yeuxO: -.3, yeuxT: -.1, nezL: .15, nezA: .2, levreE: -.3, front: -.1, joues: -.1 };
export function modeler(p) { // réglages → points en mètres, pieds au sol
  const S = { male: p.genre, female: 1 - p.genre }, vieux = Math.min(1, Math.max(0, (p.age - 25) / 55)), G = { young: 1 - vieux, old: vieux }, mu = trois(p.muscle), gros = Math.max(0, (p.poids - .58) / .42), po = trois(p.poids <= .5 ? p.poids : Math.min(1, .5 + (p.poids - .5) * 2.5)), P = new Float32Array(BASE), t = p.origine[0] + p.origine[1] + p.origine[2] || 1, E = { caucasian: p.origine[0] / t, african: p.origine[1] / t, asian: p.origine[2] / t };
  for (const s in S) for (const a in G) { for (const e in E) ajouter(P, `e:${e}:${s}:${a}`, E[e] * S[s] * G[a]); for (const m in mu) for (const w in po) ajouter(P, `u:${s}:${a}:${m}:${w}`, S[s] * G[a] * mu[m] * po[w]); }
  ajouter(P, 'o:gros', gros * 1.15); ajouter(P, 'o:maigre', Math.max(0, 1 - p.poids / .4) * .8); ajouter(P, 'o:muscle', Math.max(0, (p.muscle - .6) / .4));
  ajouter(P, 'r:yeuxO:+', .02 + .26 * p.genre);
  if (p.genre < 1) ajouter(P, 'r:femme:+', 1 - p.genre);
  if (!p.base && p.genre > .5) for (const k in HOMME) ajouter(P, `r:${k}:${HOMME[k] < 0 ? '-' : '+'}`, Math.abs(HOMME[k])); // un visage d'homme : mâchoire large, sourcils bas, yeux moins ouverts, nez et cou plus forts
  if (!p.base) for (const k in AGE) ajouter(P, `r:${k}:${AGE[k] < 0 ? '-' : '+'}`, Math.abs(AGE[k]) * ride(p)); // l'âge se voit : plis, poches, paupières qui tombent
  for (const [k, v] of Object.entries(p.r || {})) if (v) ajouter(P, `r:${k}:${v < 0 ? '-' : '+'}`, Math.abs(v) * (v > 0 && (k === 'poitrine' || k === 'fesses') ? .45 : 1)); // des formes naturelles
  relief26(P,p,ajouter);
  let [bas, haut] = hauteurDe(P); const veut = p.taille / 10, dh = Math.max(-1, Math.min(1, (veut - (haut - bas)) / (veut > haut - bas ? 3.2 : 2.6))); // les jambes et les bras s'allongent, puis on ajuste au centimètre
  if (Math.abs(dh) > .01) { for (const s in S) for (const w in po) ajouter(P, `h:${s}:${w}:${dh > 0 ? 'max' : 'min'}`, S[s] * po[w] * Math.abs(dh) * .8); [bas, haut] = hauteurDe(P); }
  const k = p.taille / 100 / (haut - bas); for (let i = 0; i < NP; i++) { P[i * 3] *= k; P[i * 3 + 1] = (P[i * 3 + 1] - bas) * k; P[i * 3 + 2] *= k; } P.k = k; if (p.genre > 0 && !p.base) homme(P, p); const lc = p.cils || (p.genre < .5 && !p.base ? .3 : 0); if (lc) for (const c of 'LR') { const e = joint(P, 'eye.' + c), L = cils().filter(v => (P[v * 3] > 0) === e.x > 0), D = v => Math.hypot(P[v * 3] - e.x, P[v * 3 + 1] - e.y, P[v * 3 + 2] - e.z), r = Math.min(...L.map(D)); for (const v of L) { const d = D(v), f = (d - r) / d * lc * .9; P[v * 3] += (P[v * 3] - e.x) * f; P[v * 3 + 1] += (P[v * 3 + 1] - e.y) * f; P[v * 3 + 2] += (P[v * 3 + 2] - e.z) * f; } } return P;
}
export function kilos(P) { let v = 0; const T = TB.tout; for (let i = 0; i < T.length; i += 3) { const a = RV[T[i]] * 3, b = RV[T[i + 1]] * 3, c = RV[T[i + 2]] * 3; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); } return Math.abs(v) / 6 * 1010; } // le vrai volume du corps → son poids
export const joint = (P, n) => new V3().fromArray(P, JX[n] * 3);
export function normales(P) { const N = new Float32Array(H.nv * 3), T = TB; for (const t of [T0, T.dents, T.langue, T.cils, T.cheveux]) { for (let i = 0; i < t.length; i += 3) { const a = RV[t[i]] * 3, b = RV[t[i + 1]] * 3, c = RV[t[i + 2]] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const v of [a, b, c]) { N[v] += x; N[v + 1] += y; N[v + 2] += z; } } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }

// ---------- le squelette (mêmes os que le héros d'Assassin, plus les yeux) ----------
const BOUT = { 'DEF-head': 'haut', 'DEF-toe.L': 'toe.bout.L', 'DEF-toe.R': 'toe.bout.R' };
export function squelette() { // les os vides, à placer avec placer()
  const os = {}, L = []; for (const o of A.os) { const b = new THREE.Bone(); b.name = o.n; os[o.n] = b; L.push(b); if (o.p) os[o.p].add(b); }
  for (const c of 'LR') { const b = new THREE.Bone(); b.name = 'DEF-eye.' + c; os[b.name] = b; L.push(b); os['DEF-head'].add(b); }
  const sq = new THREE.Skeleton(L, L.map(() => new M4())); sq.os = os; sq.racine = L[0]; return sq;
}
const mat3 = m => new M4().set(m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, 0, 0, 0, 1);
let QOS; const qos = () => QOS || (QOS = Object.fromEntries(A.os.map(o => [o.n, { p: o.p, pos: new V3(...o.pos), R: new THREE.Quaternion().setFromRotationMatrix(mat3(o.m)), r: new THREE.Quaternion(...o.r), t: new V3(...o.t) }])));
const SUITE = { 'DEF-upper_arm': 'forearm', 'DEF-forearm': 'hand', 'DEF-hand': 'f_middle.01', 'DEF-thigh': 'shin', 'DEF-shin': 'foot' };
export function placer(sq, P) {
  const Q = qos(), D = {}, W = {}, J = {}, court = n => n.slice(4), q0 = new THREE.Quaternion();
  for (const b of sq.bones) { const n = b.name; J[n] = n === 'root' ? new V3() : joint(P, court(n)); }
  const tourner = (Dp, dq, dm) => { const a = dq.clone().normalize().applyQuaternion(Dp); return new THREE.Quaternion().setFromUnitVectors(a, dm.clone().normalize()).multiply(Dp); };
  for (const b of sq.bones) { const n = b.name, c = n.slice(-2), base = /\.[LR]$/.test(n) ? n.slice(0, -2) : n, o = Q[n]; if (n.startsWith('DEF-eye')) { D[n] = q0; W[n] = new THREE.Quaternion(); continue; }
    const Dp = o.p ? D[o.p] : q0; let d = Dp;
    if (SUITE[base]) { const s = SUITE[base] + c; d = tourner(Dp, Q['DEF-' + s].pos.clone().sub(o.pos), joint(P, s).sub(J[n])); }
    else if (base === 'DEF-foot') { const a = Q['DEF-toe' + c].pos.clone().sub(o.pos), m = joint(P, 'toe.bout' + c).sub(J[n]); a.y = m.y = 0; d = tourner(q0, a, m); } // la semelle reste à plat
    else if (/f_|thumb/.test(base)) { const [f, i] = base.slice(4).split('.'), nx = i === '03' ? null : `${f}.0${+i + 1}${c}`, dq = nx ? Q['DEF-' + nx].pos.clone().sub(o.pos) : new V3(0, 1, 0).applyQuaternion(o.R); d = tourner(Dp, dq, joint(P, nx || `${f}.bout${c}`).sub(J[n])); }
    else if (!/toe/.test(base)) d = q0;
    if (base === 'DEF-hand') { // la paume : l'axe index → auriculaire fixe la rotation du poignet, l'avant-bras en prend la moitié
      const v = (a, b) => a.clone().sub(b), ax = joint(P, 'f_middle.01' + c).sub(J[n]).normalize(), plat = u => u.addScaledVector(ax, -u.dot(ax)).normalize(), a = plat(v(Q['DEF-f_pinky.01' + c].pos, Q['DEF-f_index.01' + c].pos).applyQuaternion(d)), m = plat(joint(P, 'f_pinky.01' + c).sub(joint(P, 'f_index.01' + c))), an = Math.atan2(new V3().crossVectors(a, m).dot(ax), a.dot(m));
      d = new THREE.Quaternion().setFromAxisAngle(ax, an).multiply(d); const fa = 'DEF-forearm' + c, af = J[n].clone().sub(J[fa]).normalize(); D[fa] = new THREE.Quaternion().setFromAxisAngle(af, an * .5).multiply(D[fa]); W[fa] = D[fa].clone().multiply(Q[fa].R);
    }
    D[n] = d; W[n] = d.clone().multiply(o.R); }
  sq.bones.forEach((b, i) => { const n = b.name, p = b.parent && b.parent.isBone ? b.parent.name : null, un = new V3(1, 1, 1); sq.boneInverses[i].compose(J[n], W[n], un).invert(); b.quaternion.copy(p ? W[p].clone().invert().multiply(W[n]) : W[n]); b.position.copy(p ? J[n].clone().sub(J[p]).applyQuaternion(W[p].clone().invert()) : J[n]); b.scale.set(1, 1, 1); b.userData.repos = { q: b.quaternion.clone(), p: b.position.clone() }; });
  // de combien le bassin d'Assassin est agrandi pour ces jambes-là
  const L = (a, b) => a.distanceTo(b), lm = L(J['DEF-thigh.L'], J['DEF-shin.L']) + L(J['DEF-shin.L'], J['DEF-foot.L']) + J['DEF-foot.L'].y, lq = L(Q['DEF-thigh.L'].pos, Q['DEF-shin.L'].pos) + L(Q['DEF-shin.L'].pos, Q['DEF-foot.L'].pos) + Q['DEF-foot.L'].pos.y; sq.jambe = lm / lq; sq.bassin = Q['DEF-thigh.L'].pos.y - Q['DEF-hips'].pos.y; sq.J = J; return sq;
}
// ---------- les animations ----------
export const clips = () => A.clips;
// un avant-bras ne tourne pas d'un bloc dans le coude : au-delà de 40°, la torsion se partage entre l'épaule, le coude et le poignet. Les mains, les coudes et les épaules restent exactement à leur place.
function detordre(T, sq, f, temps) {
  const Qt = THREE.Quaternion, doux = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, tour = (ax, a) => new Qt().setFromAxisAngle(ax, a);
  for (const c of ['.L', '.R']) {
    const [u, a, m] = ['DEF-upper_arm', 'DEF-forearm', 'DEF-hand'].map(n => { const o = sq.os[n + c], i = T.findIndex(t => t.name === n + c + '.quaternion'), v = i < 0 ? null : T[i].values, r = o.userData.repos, L = []; for (let k = 0; k < f; k++) L.push(v ? new Qt().fromArray(v, v.length === 4 ? 0 : k * 4) : r.q.clone()); return { n: n + c, i, L, r0: r.q.clone().invert(), p: r.p }; });
    const au = a.p.clone().normalize(), aa = m.p.clone().normalize(), torsion = (o, k, ax, avant) => { const e = o.r0.clone().multiply(o.L[k]); let t = 2 * Math.atan2(e.x * ax.x + e.y * ax.y + e.z * ax.z, e.w); while (t - avant > Math.PI) t -= 2 * Math.PI; while (t - avant < -Math.PI) t += 2 * Math.PI; return t; };
    let v = 0, w = 0, fait = false; const S = 40 * Math.PI / 180;
    for (let k = 0; k < f; k++) { v = torsion(a, k, aa, v); w = torsion(m, k, aa, w); const trop = Math.max(0, Math.abs(v) - S); if (!trop) continue; fait = true; const x = Math.sign(v) * trop * .35, g = doux(trop / .9);
      u.L[k].multiply(tour(au, x)); a.L[k].premultiply(tour(au, -x)); const y = -(torsion(a, k, aa, v) - w) / 2 * g; a.L[k].multiply(tour(aa, y)); m.L[k].premultiply(tour(aa, -y)); }
    if (fait) for (const o of [u, a, m]) { const V = new Float32Array(f * 4); o.L.forEach((q, k) => { if (k && q.dot(o.L[k - 1]) < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(V, k * 4); }); const t = new THREE.QuaternionKeyframeTrack(o.n + '.quaternion', temps, V); if (o.i < 0) T.push(t); else T[o.i] = t; }
  }
}
export function clip(k, sq, ecart = 0) { // ecart = bras plus loin du corps (gros, obèse, musclé), en radians
  const c = A.clips.find(c => c.k === k), T = [], temps = Float32Array.from({ length: c.f }, (_, i) => i / (c.f - 1) * c.d), un = new Float32Array([0]), noms = A.os.map(o => o.n), q = new THREE.Quaternion(), s = new THREE.Quaternion(), Q = qos();
  for (const [b, n, o] of c.r) { const I = new Int16Array(ablob, o, n * 4), v = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) v[i * 4 + j] = (n === 1 ? I[j] : I[j * n + i]) / 32767;
    const nom = noms[b]; if (ecart && nom.startsWith('DEF-upper_arm')) { const g = nom.endsWith('.L') ? 1 : -1, W = Q[Q[nom].p].R; s.setFromAxisAngle(new V3(0, 0, g).applyQuaternion(W.clone().invert()), ecart); for (let i = 0; i < n; i++) { q.fromArray(v, i * 4).premultiply(s).toArray(v, i * 4); } }
    T.push(new THREE.QuaternionKeyframeTrack(nom + '.quaternion', n === 1 ? un : temps, v)); }
  detordre(T, sq, c.f, temps);
  const h = new Float32Array(ablob, c.h, c.f * 3).slice(); for (let i = 0; i < c.f; i++) { h[i * 3] *= sq.jambe; h[i * 3 + 1] = h[i * 3 + 1] * sq.jambe; h[i * 3 + 2] = (h[i * 3 + 2] + sq.bassin) * sq.jambe; } // le repère de « root » est couché : sa hauteur est z
  T.push(new THREE.VectorKeyframeTrack('DEF-hips.position', temps, h)); const r = new THREE.AnimationClip(c.n, c.d, T); r.k = k; return r;
}
// ---------- le maillage ----------
export const EXPR = () => Object.keys(H.cibles).filter(n => n[0] === 'x').map(n => n.slice(2));
function geo(tri, expr) { // ne garde que les points utilisés
  const m = new Map(), I = new Uint16Array(tri.length); tri.forEach((v, i) => { if (!m.has(v)) m.set(v, m.size); I[i] = m.get(v); }); const L = [...m.keys()], n = L.length, g = new THREE.BufferGeometry(); g.L = L;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), b0 = 1;
  L.forEach((v, i) => { uv[i * 2] = UV[v * 2]; uv[i * 2 + 1] = 1 - UV[v * 2 + 1]; for (let j = 0; j < 4; j++) { si[i * 4 + j] = OSI[SI[RV[v] * 4 + j]]; sw[i * 4 + j] = SW[RV[v] * 4 + j] / 255; } }); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
  if (expr) { g.morphTargetsRelative = true; g.morphAttributes.position = expr.map(e => { const a = new THREE.BufferAttribute(new Float32Array(n * 3), 3); a.name = e; return a; }); } return g;
}
let OSI; // numéro d'os des poids → numéro dans le squelette
export function geometries(sq, leger) { OSI = H.os.map(o => sq.bones.findIndex(b => b.name === 'DEF-' + o)); const E = EXPR(), t = leger && tete.leger ? tete.leger : tete, r = leger && reste.leger ? reste.leger : reste; return { tete: geo(t, E), corps: geo(r), dents: geo(TB.dents, E), langue: geo(TB.langue, E), cils: geo(TB.cils, E), sousHaut: geo(leger ? TB.L_sousHaut : TB.sousHaut), calecon: geo(TB.calecon), haut: geo(TB.haut), long: geo(TB.cheveux), long2: geo(TB.cheveux) }; }
export function remplir(g, P, N, dec = 0, rot = 0) { const p = g.attributes.position.array, n = g.attributes.normal.array; g.L.forEach((v, i) => { const a = RV[v] * 3; for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[a + j] + N[a + j] * dec; n[i * 3 + j] = N[a + j]; } }); if (rot) { const h = joint(P, 'head'), c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < p.length; i += 3) for (const [a, x0, z0] of [[p, h.x, h.z + .03], [n, 0, 0]]) { const x = a[i] - x0, z = a[i + 2] - z0; a[i] = x0 + x * c + z * s; a[i + 2] = z0 - x * s + z * c; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); if (g.boundingSphere.radius < 1) g.boundingSphere.radius = 1.5; }
export function remplirExpr(g, k, faire) { // les déplacements des expressions, à la taille de la personne
  if (!g.morphAttributes.position) return; const tmp = new Float32Array(NP * 3); for (const a of g.morphAttributes.position) { tmp.fill(0); ajouter(tmp, 'x:' + a.name, k); g.L.forEach((v, i) => { const b = RV[v] * 3; a.array[i * 3] = tmp[b]; a.array[i * 3 + 1] = tmp[b + 1]; a.array[i * 3 + 2] = tmp[b + 2]; }); a.needsUpdate = true; }
}
let VU; export function lisser(g, n, P, N0, mini) { // un tissu bien tendu : on adoucit l'intérieur, les bords ne bougent pas
  if (!g.V) { const m = new Map(), I = g.index.array, id = g.L.map(v => { const b = RV[v]; if (!m.has(b)) m.set(b, m.size); return m.get(b); }), V = Array.from({ length: m.size }, () => new Set()), ar = new Map(); for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const x = id[I[i + a]], y = id[I[i + b]], k = Math.min(x, y) * 65536 + Math.max(x, y); V[x].add(y); V[y].add(x); ar.set(k, (ar.get(k) || 0) + 1); } const bord = new Uint8Array(m.size); for (const [k, c] of ar) if (c === 1) bord[k >> 16] = bord[k & 65535] = 1; g.V = V.map(s => [...s]); g.unq = id; g.fixe = bord; }
  for (const k of ['position', 'normal']) { const a = g.attributes[k].array, N = g.V.length; let X = new Float32Array(N * 3), Y; g.unq.forEach((b, i) => { for (let j = 0; j < 3; j++) X[b * 3 + j] = a[i * 3 + j]; }); for (let t = 0; t < n; t++) { Y = X.slice(); for (let b = 0; b < N; b++) if (!g.fixe[b]) for (let j = 0; j < 3; j++) { let s = 0; for (const c of g.V[b]) s += X[c * 3 + j]; Y[b * 3 + j] = X[b * 3 + j] * .4 + s / g.V[b].length * .6; } X = Y; } g.unq.forEach((b, i) => { for (let j = 0; j < 3; j++) a[i * 3 + j] = X[b * 3 + j]; }); g.attributes[k].needsUpdate = true; }
  if (!VU) { VU = new Uint8Array(H.nv); for (const v of TB.corps) VU[RV[v]] = 1; } const a = g.attributes.position.array; g.L.forEach((v, i) => { const b = RV[v]; if (!VU[b]) return; const j = b * 3, k = i * 3, d = (a[k] - P[j]) * N0[j] + (a[k + 1] - P[j + 1]) * N0[j + 1] + (a[k + 2] - P[j + 2]) * N0[j + 2]; if (d < mini) for (let q = 0; q < 3; q++) a[k + q] += N0[j + q] * (mini - d); }); // jamais sous la peau
}
export const peau = () => [...new Set([...TB.tout].map(v => RV[v]))]; // les points de la peau
export const voisinsPeau = () => { const V = new Map(), a = (x, y) => { V.has(x) ? V.get(x).add(y) : V.set(x, new Set([y])); }; for (let i = 0; i < TB.tout.length; i += 3) for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) { const x = RV[TB.tout[i + p]], y = RV[TB.tout[i + q]]; a(x, y); a(y, x); } return V; };
export const poidsPeau = () => ({ i: SI, w: SW }), numerosOs = sq => H.os.map(o => sq.bones.findIndex(b => b.name === 'DEF-' + o));
export const points = g => g.L.map(v => RV[v]);

// ---------- les cheveux provisoires : des couches de points au-dessus du crâne ----------
export function couches(sq, n, seuil) { OSI = H.os.map(o => sq.bones.findIndex(b => b.name === 'DEF-' + o)); const BO = vue(Uint8Array, H.bord, H.nv), b0 = v => BO[RV[v]] / 255, b = geo(TB.crane), nb = b.L.length, g = new THREE.BufferGeometry(), I = b.index.array, X = new Uint16Array(I.length * n); g.L = b.L; g.n = n; for (let c = 0; c < n; c++) for (let i = 0; i < I.length; i++) X[c * I.length + i] = I[i] + c * nb; g.setIndex(new THREE.BufferAttribute(X, 1)); const rep = (a, T) => { const r = new T(a.array.length * n); for (let c = 0; c < n; c++) r.set(a.array, c * a.array.length); return new THREE.BufferAttribute(r, a.itemSize); }; for (const [k, T] of [['position', Float32Array], ['normal', Float32Array], ['uv', Float32Array], ['skinIndex', Uint16Array], ['skinWeight', Float32Array]]) g.setAttribute(k, rep(b.attributes[k], T)); const cl = new Float32Array(nb * n * 4); for (let i = 0; i < nb * n; i++) { const t = Math.floor(i / nb) / (n - 1); cl.fill(.35 + .65 * t, i * 4, i * 4 + 3); const m = b0(b.L[i % nb]), d = m * m * (3 - 2 * m); cl[i * 4 + 3] = Math.min(1, .2 / (seuil[0] + (seuil[1] - seuil[0]) * t)) * d; } g.bord = b.L.map(b0); g.setAttribute('color', new THREE.BufferAttribute(cl, 4)); return g; }
export function remplirCouches(g, P, N, long, rep) { const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv.array, nb = g.L.length, c0 = joint(P, 'head'); for (let c = 0; c < g.n; c++) { const t = c / (g.n - 1), d = .001 + long * t; for (let i = 0; i < nb; i++) { const a = RV[g.L[i]] * 3, k = (c * nb + i) * 3, u = (c * nb + i) * 2; for (let j = 0; j < 3; j++) { p[k + j] = P[a + j] + N[a + j] * d * (.25 + .75 * g.bord[i]); n[k + j] = N[a + j]; } p[k + 1] -= long * .12 * t * t; uv[u] = UV[g.L[i] * 2] * rep + (rep < 12 ? Math.sin(c * 1.9) * .035 : 0); uv[u + 1] = UV[g.L[i] * 2 + 1] * rep + (rep < 12 ? Math.cos(c * 2.3) * .035 : 0); } } for (const k of ['position', 'normal', 'uv']) g.attributes[k].needsUpdate = true; g.computeBoundingSphere(); }
export function deplacement(e, k) { const t = new Float32Array(NP * 3); ajouter(t, 'x:' + e, k); return t; } // une expression, pour tous les points
export function cilsUV(g) { // cils : u le long de la paupière, v de la racine à la pointe (moitié haute de l'image : cils du haut)
  const L = g.L.map(v => RV[v]), P = BASE, U = g.attributes.uv, n = L.length, par = [...Array(n).keys()], I = g.index.array, f = i => par[i] === i ? i : (par[i] = f(par[i])); for (let i = 0; i < I.length; i += 3) { par[f(I[i])] = f(I[i + 1]); par[f(I[i + 1])] = f(I[i + 2]); } const G = {}; for (let i = 0; i < n; i++) (G[f(i)] ??= []).push(i); const peau_ = peau().filter(v => Math.abs(P[v * 3 + 1] - P[L[0] * 3 + 1]) < .5 && P[v * 3 + 2] > 0), R = Object.values(G).map(q => [q, q.reduce((s, i) => s + P[L[i] * 3 + 1], 0) / q.length]), my = R.reduce((s, r) => s + r[1], 0) / R.length;
  for (const [q, y] of R) { const X = q.map(i => Math.abs(P[L[i] * 3])), a = Math.min(...X), b = Math.max(...X), D = q.map(i => { let m = 9; for (const v of peau_) m = Math.min(m, Math.hypot(P[v * 3] - P[L[i] * 3], P[v * 3 + 1] - P[L[i] * 3 + 1], P[v * 3 + 2] - P[L[i] * 3 + 2])); return m; }), M = Math.max(...D), haut = y > my; q.forEach((i, k) => { const t = Math.min(1, D[k] / M), u = (X[k] - a) / (b - a); U.setXY(i, .02 + u * .96, (haut ? .02 : .52) + t * .46); }); } U.needsUpdate = true; }
let CI; export const cils = () => CI || (CI = [...new Set([...TB.cils].map(v => RV[v]))]);
export const triPeau = () => ({ T: TB.tout, rv: RV, uv: UV });
export const triangles = () => TB.tout.map(v => RV[v]);

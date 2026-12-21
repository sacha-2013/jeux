// La forme du bâtiment : plan au sol (points), murs troués, toits. Aucune interface ici.
import * as THREE from 'three';

export const PROF = 0.24, PARAPET = 0.75; // profondeur des embrasures, muret du toit plat
const V2 = (x, z) => [x, z];
export const aire = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
const xy = v => contour(v).map(p => V2(p.x, p.z));

// Les courbes : p.r arrondit le coin, p.b bombe le mur qui part du point (+ dehors, - dedans). Ici elles deviennent de petits pans.
const PAN = 1.75;
function arc(a, b, s) { // points entre a et b sur un arc de flèche s (vers l'extérieur si s > 0), sans b
  const L = Math.hypot(b.x - a.x, b.z - a.z), R = (L * L / 4 + s * s) / (2 * Math.abs(s)), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, nx = -dz * Math.sign(s), nz = dx * Math.sign(s), h = R - Math.abs(s), cx = (a.x + b.x) / 2 - nx * h, cz = (a.z + b.z) / 2 - nz * h, t = Math.atan2(L / 2, h), n = Math.max(3, Math.min(60, Math.round(2 * t * R / PAN)));
  return Array.from({ length: n }, (_, k) => { const w = -t + 2 * t * k / n, u = Math.sin(w) * R, v = Math.cos(w) * R; return { x: cx + dx * u + nx * v, z: cz + dz * u + nz * v }; });
}
export function contour(v) {
  const P = v.pts, N = P.length, r = [], bouts = P.map((p, i) => { // le début et la fin de chaque coin arrondi
    const a = P[(i + N - 1) % N], b = P[(i + 1) % N], la = Math.hypot(a.x - p.x, a.z - p.z), lb = Math.hypot(b.x - p.x, b.z - p.z); if (!(p.r > .05) || p.b || a.b) return null; const ux = (a.x - p.x) / la, uz = (a.z - p.z) / la, wx = (b.x - p.x) / lb, wz = (b.z - p.z) / lb, an = Math.acos(Math.max(-1, Math.min(1, ux * wx + uz * wz))); if (an > 3.05 || an < .2) return null;
    const t = Math.min(p.r / Math.tan(an / 2), la * (a.r ? .48 : .92), lb * (b.r ? .48 : .92)), R = t * Math.tan(an / 2), A = { x: p.x + ux * t, z: p.z + uz * t }, B = { x: p.x + wx * t, z: p.z + wz * t }, convexe = (p.x - a.x) * (b.z - p.z) - (p.z - a.z) * (b.x - p.x) < 0; return { A, B, s: R * (1 - Math.cos((Math.PI - an) / 2)) * (convexe ? 1 : -1) };
  });
  P.forEach((p, i) => { const q = bouts[i], b = P[(i + 1) % N], fin = bouts[(i + 1) % N]?.A || b; if (q) arc(q.A, q.B, q.s).forEach((c, k) => r.push({ ...c, i: p.i * 1000 + 500 + k, g: p.i * 1000 + 500, c: 1 })); const d = q ? q.B : p; if (Math.abs(p.b || 0) > .05) arc(d, fin, p.b).forEach((c, k) => r.push({ ...c, i: p.i * 1000 + k, g: p.i * 1000, c: 1 })); else if (Math.hypot(fin.x - d.x, fin.z - d.z) > .05) r.push({ x: d.x, z: d.z, i: p.i, g: p.i }); });
  return r;
}

// Les faces : d = le long du mur (de gauche à droite vu de dehors), n = vers l'extérieur
export function lesFaces(v, brut) {
  const P = brut ? v.pts : contour(v), N = P.length, F = []; let s = 0;
  for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N], L = Math.hypot(b.x - a.x, b.z - a.z) || 0.001, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L; F.push({ id: a.i, g: a.g ?? a.i, c: a.c, k: i, x: a.x, z: a.z, L, dx, dz, nx: -dz, nz: dx, s }); s += L; }
  F.forEach((f, i) => { // de combien prolonger une corniche pour fermer l'angle (par mètre de saillie)
    const j = (g, h) => { const c = g.dx * h.dz - g.dz * h.dx, p = g.dx * h.dx + g.dz * h.dz; return c < -0.01 ? Math.min(2, Math.tan(Math.acos(Math.max(-1, Math.min(1, p))) / 2)) : 0; };
    const A = F[(i + N - 1) % N], Z = F[(i + 1) % N], lisse = h => h.c && f.c && h.nx * f.nx + h.nz * f.nz > .75, moy = h => { const x = f.nx + h.nx, z = f.nz + h.nz, l = Math.hypot(x, z); return [x / l, 0, z / l]; }; f.n0 = lisse(A) ? moy(A) : [f.nx, 0, f.nz]; f.n1 = lisse(Z) ? moy(Z) : [f.nx, 0, f.nz];
    const m = (g, h) => { const c = g.dx * h.dz - g.dz * h.dx, p = g.dx * h.dx + g.dz * h.dz; return -Math.sign(c) * Math.min(2, Math.tan(Math.acos(Math.max(-1, Math.min(1, p))) / 2)); }; f.k0 = m(A, f); f.k1 = m(f, Z);
    f.e0 = j(F[(i + N - 1) % N], f); f.e1 = j(f, F[(i + 1) % N]);
  });
  return F;
}
export const matFace = (f, u = 0, y = 0, v = 0) => new THREE.Matrix4().set(f.dx, 0, f.nx, f.x + f.dx * u + f.nx * v, 0, 1, 0, y, f.dz, 0, f.nz, f.z + f.dz * u + f.nz * v, 0, 0, 0, 1);
export const yEtage = (v, n) => (v.y || 0) + (n <= 0 ? 0 : v.h0 + (n - 1) * v.h); // v.y = la hauteur où le volume est posé
// Le relief : de combien les murs de l'étage n avancent (base plus large, murs qui rétrécissent en montant, étage réglé à part)
export const relief = (v, n) => Math.max(0, v.re?.[n] ?? ((n < (v.bN || 1) ? v.bE || 0 : 0) + (v.mince || 0) * (v.et - 1 - n)));
export const hMurs = v => yEtage(v, v.et);
export const etageA = (v, y0, y = y0 - (v.y || 0)) => Math.max(0, Math.min(v.et - 1, y < v.h0 ? 0 : 1 + Math.floor((y - v.h0) / v.h)));

// Un plan est bon s'il tourne dans le bon sens et si ses murs ne se croisent pas
export function ranger(v) { if (aire(v.pts.map(p => [p.x, p.z])) > 0) v.pts.reverse(); return v; }
export function planBon(base) {
  if (base.length < 3) return false; const pts = contour({ pts: base });
  const n = pts.length; if (n < 3) return false; const c = (a, b, p) => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if (Math.hypot(a.x - b.x, a.z - b.z) < (a.c || b.c ? .02 : .5)) return false; for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const e = pts[j], f = pts[(j + 1) % n]; if (c(a, b, e) * c(a, b, f) <= 0 && c(e, f, a) * c(e, f, b) <= 0) return false; } }
  return Math.abs(aire(pts.map(p => [p.x, p.z]))) > 4;
}

// Un seau par matière : on y verse les morceaux, il en sort un seul maillage
export class Seaux {
  constructor() { this.m = new Map(); }
  s(k) { if (!this.m.has(k)) this.m.set(k, { p: [], n: [], u: [] }); return this.m.get(k); }
  tri(k, a, b, c, n, ua, ub, uc, na = n, nb = n, nc = n) { // remis dans le bon sens d'après la normale voulue
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
    if ((y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0) { [b, c] = [c, b];[ub, uc] = [uc, ub];[nb, nc] = [nc, nb]; }
    const s = this.s(k); s.p.push(...a, ...b, ...c); s.n.push(...na, ...nb, ...nc); s.u.push(...ua, ...ub, ...uc);
  }
  quad(k, a, b, c, d, n, ua, ub, uc, ud, m0 = n, m1 = n) { this.tri(k, a, b, c, n, ua, ub, uc, m0, m1, m1); this.tri(k, a, c, d, n, ua, uc, ud, m0, m1, m0); }
  poly(k, pts, n, uv) { for (let i = 1; i < pts.length - 1; i++) this.tri(k, pts[0], pts[i], pts[i + 1], n, uv(pts[0]), uv(pts[i]), uv(pts[i + 1])); }
  sortir() { const r = []; for (const [k, s] of this.m) { if (!s.p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2)); r.push([k, g]); } return r; }
}

// Un rectangle moins des trous, en rectangles : [u0,u1,y0,y1]
export function decouper(r, trous, coupes = []) {
  const [A, B, C, D] = r, T = trous.filter(t => t[1] > A + 1e-4 && t[0] < B - 1e-4 && t[3] > C + 1e-4 && t[2] < D - 1e-4);
  const ys = [...new Set([C, D, ...coupes, ...T.flatMap(t => [t[2], t[3]])].filter(y => y >= C && y <= D).map(y => +y.toFixed(4)))].sort((a, b) => a - b), res = [];
  for (let j = 0; j < ys.length - 1; j++) { const y0 = ys[j], y1 = ys[j + 1], m = (y0 + y1) / 2; if (y1 - y0 < 1e-3) continue; let u = A; for (const t of T.filter(t => t[2] < m && t[3] > m).sort((a, b) => a[0] - b[0])) { if (t[0] > u + 1e-3) res.push([u, Math.min(t[0], B), y0, y1]); u = Math.max(u, t[1]); } if (u < B - 1e-3) res.push([u, B, y0, y1]); }
  return res;
}

export function decaler(p, d) { // agrandit (d > 0) ou réduit un polygone
  const n = p.length; return p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], N = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; }, m = N(a, q), o = N(q, b), k = d / Math.max(0.3, 1 + m[0] * o[0] + m[1] * o[1]); return [q[0] + (m[0] + o[0]) * k, q[1] + (m[1] + o[1]) * k]; });
}
const couper = (p, f) => { const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], fa = f(a), fb = f(b); if (fa <= 1e-6) r.push(a); if ((fa < -1e-6 && fb > 1e-6) || (fa > 1e-6 && fb < -1e-6)) { const t = fa / (fa - fb); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return r; };
const nettoyer = p => { let r = p.filter((q, i) => { const a = p[(i + 1) % p.length]; return Math.hypot(a[0] - q[0], a[1] - q[1]) > 1e-3; }); for (let e = 0; e < 3; e++) r = r.filter((q, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1e-4; }); return r; };
const cotes = p => p.map((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return { a, b, L, dx, dz, nx: -dz, nz: dx, d: q => -((q[0] - a[0]) * -dz + (q[1] - a[1]) * dx) }; });
// Les plus grands morceaux convexes : posés les uns sur les autres, leurs toits forment tout seuls les noues et les arêtes
const dansPoly = (p, q, m = 0) => cotes(p).every(c => c.d(q) >= -m);
export function convexes(poly) {
  const vus = new Set(), res = []; let n = 0;
  (function va(p) {
    p = nettoyer(p); if (p.length < 3 || Math.abs(aire(p)) < 1) return; const k = p.map(q => q.map(x => x.toFixed(1)).join()).sort().join('|'); if (vus.has(k) || n++ > 260) return; vus.add(k); const C = cotes(p), N = p.length; let creux = 0;
    for (let i = 0; i < N; i++) { const e = C[(i + N - 1) % N], f = C[i]; if (e.dx * f.dz - e.dz * f.dx > 0.02) { creux++; for (const g of [e, f]) va(couper(p, q => -g.d(q))); } } if (!creux) res.push(p);
  })(poly); return res.filter((p, i) => !res.some((r, j) => j !== i && (Math.abs(aire(r)) > Math.abs(aire(p)) + .01 || (Math.abs(Math.abs(aire(r)) - Math.abs(aire(p))) <= .01 && j < i)) && p.every(q => dansPoly(r, q, .02))));
}
// Un toit en pente a besoin de morceaux convexes qui couvrent tout ; sinon (mur creusé) le toit reste plat
const memoToit = new Map();
export function toitReel(v) { if (v.toit === 'plat') return 'plat'; const k = v.toit + JSON.stringify(v.pts); if (!memoToit.has(k)) { if (memoToit.size > 60) memoToit.clear(); memoToit.set(k, calculToit(v)); } return memoToit.get(k); }
function calculToit(v) {
  const P = xy(v), D = convexes(P); if (!D.length || D.length > 14) return 'plat'; const a = P.map(p => p[0]), b = P.map(p => p[1]), x0 = Math.min(...a), x1 = Math.max(...a), z0 = Math.min(...b), z1 = Math.max(...b); let t = 0, r = 0;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { const q = [x0 + (x1 - x0) * (i + .5) / 24, z0 + (z1 - z0) * (j + .5) / 24]; let d = false; for (let m = 0, n = P.length - 1; m < P.length; n = m++) if ((P[m][1] > q[1]) !== (P[n][1] > q[1]) && q[0] < (P[n][0] - P[m][0]) * (q[1] - P[m][1]) / (P[n][1] - P[m][1]) + P[m][0]) d = !d; if (d) { t++; if (!D.some(p => dansPoly(p, q, .05))) r++; } } return r > t * .02 ? 'plat' : v.toit;
}

const trianguler = (S, k, p, y, n, t = 1) => { const c = p.map(q => new THREE.Vector2(q[0], q[1])); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(c, [])) { const w = i => [p[i][0], y, p[i][1]], u = i => [p[i][0] / t, p[i][1] / t]; S.tri(k, w(a), w(b), w(d), n, u(a), u(b), u(d)); } };

export function murs(v, els, matDe, tailleDe) {
  const S = new Seaux(), F = lesFaces(v), H = hMurs(v), type = toitReel(v), plat = type === 'plat', top = H + (plat ? PARAPET : 0), Y0 = v.y || 0, haut0 = v.et - 1;
  for (const f of F) {
    const T = els.filter(e => e.f === f.id && e.trou).map(e => [e.u - e.l / 2, e.u + e.l / 2, e.y, e.y + e.h]), pt = (u, y, w = 0) => [f.x + f.dx * u + f.nx * w, y, f.z + f.dz * u + f.nz * w], N = [f.nx, 0, f.nz], M = u => { const t = u / f.L, x = f.n0[0] * (1 - t) + f.n1[0] * t, z = f.n0[2] * (1 - t) + f.n1[2] * t, l = Math.hypot(x, z); return [x / l, 0, z / l]; };
    for (const [a, b, c, d] of decouper([0, f.L, Y0, top], T, Array.from({ length: haut0 }, (_, i) => i + 1).filter(n => matDe(f.g, n) !== matDe(f.g, n - 1) || relief(v, n) !== relief(v, n - 1)).map(n => yEtage(v, n)))) { const n = etageA(v, (c + d) / 2), w = relief(v, n), k = matDe(f.g, n), t = tailleDe(k), U = (u, y) => [(u + f.s) / t, y / t], a2 = a < .001 ? -f.k0 * w : a, b2 = b > f.L - .001 ? f.L + f.k1 * w : b; S.quad(k, pt(a2, c, w), pt(b2, c, w), pt(b2, d, w), pt(a2, d, w), N, U(a2, c), U(b2, c), U(b2, d), U(a2, d), M(a), M(b)); }
    for (let n = 1; n < v.et; n++) { const w0 = relief(v, n - 1), w1 = relief(v, n), y = yEtage(v, n); if (Math.abs(w0 - w1) > .004) { const L = f.L; S.quad('c:moulure', pt(-f.k0 * w1, y, w1), pt(L + f.k1 * w1, y, w1), pt(L + f.k1 * w0, y, w0), pt(-f.k0 * w0, y, w0), [0, w0 > w1 ? 1 : -1, 0], [0, 0], [L / 2, 0], [L / 2, (w0 - w1) / 2], [0, (w0 - w1) / 2]); } }
    for (const [a, b, c, d] of T) { // l'épaisseur du mur autour du trou
      const e = etageA(v, (c + d) / 2), w = relief(v, e), k = matDe(f.g, e), t = tailleDe(k), g = (p, q, n, l) => S.quad(k, p, q, [q[0] - f.nx * PROF, q[1], q[2] - f.nz * PROF], [p[0] - f.nx * PROF, p[1], p[2] - f.nz * PROF], n, [0, 0], [l / t, 0], [l / t, PROF / t], [0, PROF / t]);
      g(pt(a, c, w), pt(a, d, w), [f.dx, 0, f.dz], d - c); g(pt(b, c, w), pt(b, d, w), [-f.dx, 0, -f.dz], d - c); g(pt(a, d, w), pt(b, d, w), [0, -1, 0], b - a); g(pt(a, c, w), pt(b, c, w), [0, 1, 0], b - a);
    }
  }
  const wt = relief(v, haut0), P0 = xy(v), P = wt ? decaler(P0, wt) : P0;
  if (plat) {
    { const kt = v.terr ? 'toit:' + v.terr : 'goudron'; trianguler(S, kt, P, H + 0.06, [0, 1, 0], v.terr ? tailleDe(kt) : 3); } const I = decaler(P, -0.26), E = decaler(P, 0.05), J = decaler(P, -0.31);
    for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, f = F[i], n = [-f.nx, 0, -f.nz], k = matDe(f.g, haut0), t = tailleDe(k), q = (p, y) => [p[0], y, p[1]], L = f.L;
      S.quad(k, q(I[i], H), q(I[j], H), q(I[j], top), q(I[i], top), n, [0, 0], [L / t, 0], [L / t, PARAPET / t], [0, PARAPET / t]);
      const y = top + 0.07, c = 'c:moulure'; S.quad(c, q(E[i], y), q(E[j], y), q(J[j], y), q(J[i], y), [0, 1, 0], [0, 0], [L / 2, 0], [L / 2, .18], [0, .18]); S.quad(c, q(E[i], top), q(E[j], top), q(E[j], y), q(E[i], y), [f.nx, 0, f.nz], [0, 0], [L / 2, 0], [L / 2, .04], [0, .04]); S.quad(c, q(J[i], top), q(J[j], top), q(J[j], y), q(J[i], y), n, [0, 0], [L / 2, 0], [L / 2, .04], [0, .04]); S.quad(c, q(E[i], top), q(E[j], top), q(P[j], top), q(P[i], top), [0, -1, 0], [0, 0], [L / 2, 0], [L / 2, .02], [0, .02]); }
  } else {
    const mans = type === 'mansarde' || type === 'dome', dome = type === 'dome', k = Math.tan((v.pente || 35) * Math.PI / 180), av = 0.38, w1 = 0.75, h1 = 2.3, k2 = 0.3, tuile = 'toit:' + (v.couv || 'tuile'), tt = tailleDe(tuile);
    let R = 1; const fd = d => R * (.5 + (v.pente || 35) / 70) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, Math.max(0, d) / R)) ** 2)) + Math.min(0, d) * 2;
    const haut = d => dome ? fd(d) : !mans ? d * k : d < w1 ? d * h1 / w1 : h1 + (d - w1) * k2;
    for (const p of convexes(P)) {
      const C = cotes(p); if (dome) { R = .1; const g = [0, 1].map(i => [Math.min(...p.map(q => q[i])), Math.max(...p.map(q => q[i]))]); for (let i = 1; i < 40; i++) for (let j = 1; j < 40; j++) R = Math.max(R, Math.min(...C.map(c => c.d([g[0][0] + (g[0][1] - g[0][0]) * i / 40, g[1][0] + (g[1][1] - g[1][0]) * j / 40])))); }
      const long = C.reduce((a, b) => a.L > b.L ? a : b), pig = type === '2pans' && C.length < 5 ? C.filter(c => Math.abs(c.dx * long.dx + c.dz * long.dz) < 0.7) : [], pans = C.filter(c => !pig.includes(c)), a = mans ? 0.12 : av, O = decaler(p, a);
      for (const e of pans) {
        let r = O; for (const g of pans) if (g !== e) r = couper(r, q => e.d(q) - g.d(q)); if (r.length < 3) continue;
        const zones = []; if (dome) { const c = [-1, .02, .07, .16, .29, .45, .65, 1.05]; for (let i = 0; i < c.length - 1; i++) { const d0 = Math.max(-.12, c[i] * R), d1 = c[i + 1] * R; zones.push([couper(couper(r, q => d0 - e.d(q)), q => e.d(q) - d1), (haut(Math.min(d1, R)) - haut(d0)) / (Math.min(d1, R) - d0)]); } }
        for (const [zone, pente] of dome ? zones : mans ? [[couper(r, q => e.d(q) - w1), h1 / w1], [couper(r, q => w1 - e.d(q)), k2]] : [[r, k]]) { if (zone.length < 3) continue; const l = Math.hypot(1, pente), n = [e.nx * pente / l, 1 / l, e.nz * pente / l]; S.poly(tuile, zone.map(q => [q[0], H + 0.16 + haut(e.d(q)), q[1]]), n, q => [((q[0] - e.a[0]) * e.dx + (q[2] - e.a[1]) * e.dz) / tt, e.d([q[0], q[2]]) * l / tt]); }
      }
      // le dessous et la tranche du toit
      const yb = q => H + haut(Math.min(...pans.map(c => c.d(q))));
      for (let i = 0; i < O.length; i++) { const A = O[i], B = O[(i + 1) % O.length], c = C[i], pts = [A, B]; if (pig.includes(c)) { let best = null; for (let t = 1; t < 40; t++) { const q = [A[0] + (B[0] - A[0]) * t / 40, A[1] + (B[1] - A[1]) * t / 40]; if (!best || yb(q) > yb(best)) best = q; } pts.splice(1, 0, best); if (mans) continue; }
        for (let m = 0; m < pts.length - 1; m++) { const q = pts[m], s = pts[m + 1], dn = z => [z[0], yb(z), z[1]], up = z => [z[0], yb(z) + 0.17, z[1]], l = Math.hypot(s[0] - q[0], s[1] - q[1]); S.quad('c:moulure', dn(q), dn(s), up(s), up(q), [c.nx, 0, c.nz], [0, 0], [l / 2, 0], [l / 2, .1], [0, .1]); } }
      if (!mans) for (const e of pans) { let r = O; for (const g of pans) if (g !== e) r = couper(r, q => e.d(q) - g.d(q)); if (r.length > 2) S.poly('c:moulure', r.map(q => [q[0], H + haut(e.d(q)), q[1]]), [0, -1, 0], q => [q[0] / 2, q[2] / 2]); }
      else S.poly('c:moulure', O.map(q => [q[0], H - 0.02, q[1]]), [0, -1, 0], q => [q[0] / 2, q[2] / 2]);
      for (const c of pig) { // les pignons
        const f = F.find(f => Math.abs(f.nx - c.nx) + Math.abs(f.nz - c.nz) < 0.02 && Math.abs(c.d([f.x, f.z]) - wt) < 0.02), mk = matDe(f ? f.g : F[0].g, haut0), t = tailleDe(mk), s0 = f ? f.s : 0, y = q => H + 0.02 + haut(Math.max(0, Math.min(...pans.map(e => e.d(q))))); let best = c.a; for (let i = 1; i < 80; i++) { const q = [c.a[0] + (c.b[0] - c.a[0]) * i / 80, c.a[1] + (c.b[1] - c.a[1]) * i / 80]; if (y(q) > y(best)) best = q; }
        S.poly(mk, [[c.a[0], H, c.a[1]], [c.b[0], H, c.b[1]], [best[0], y(best), best[1]]], [c.nx, 0, c.nz], q => [((q[0] - (f ? f.x : c.a[0])) * c.dx + (q[2] - (f ? f.z : c.a[1])) * c.dz + s0) / t, q[1] / t]);
      }
    }
  }
  return S.sortir();
}

const rond4 = (a, b) => { const p = P([-a, 0], [0, b], [a, 0], [0, -b]), n = 4, r = []; for (let i = 0; i < n; i++) { const t = Math.PI - i * Math.PI / 2, u = t - Math.PI / 4, q = p[i]; r.push(q); const m = { x: a * Math.cos(u), z: b * Math.sin(u) }; r.push(m); } r.forEach((q, i) => { const s = r[(i + 1) % r.length], t = Math.PI - i * Math.PI / 4 - Math.PI / 8, mx = a * Math.cos(t), mz = b * Math.sin(t); q.b = Math.hypot(mx - (q.x + s.x) / 2, mz - (q.z + s.z) / 2); }); return r; };
const P = (...c) => c.map(([x, z]) => ({ x, z }));
export const FORMES = {
  Rectangle: () => P([-7, 6], [7, 6], [7, -6], [-7, -6]),
  L: () => P([-9, 8], [-1, 8], [-1, 0], [9, 0], [9, -8], [-9, -8]),
  U: () => P([-10, 8], [-4, 8], [-4, -1], [4, -1], [4, 8], [10, 8], [10, -8], [-10, -8]),
  T: () => P([-10, 1], [-4, 1], [-4, 9], [4, 9], [4, 1], [10, 1], [10, -7], [-10, -7]),
  Rond: () => rond4(7.5, 7.5), Ovale: () => rond4(10, 6.5),
  'Demi-rond': () => { const p = P([-7, 2], [7, 2], [7, -7], [-7, -7]); p[0].b = 6.2; return p; },
  Vague: () => { const p = P([-12, 5], [-4, 5], [4, 5], [12, 5], [12, -5], [-12, -5]); p[0].b = 1.4; p[1].b = -1.4; p[2].b = 1.4; return p; },
  Hexagone: () => P(...Array.from({ length: 6 }, (_, i) => { const t = Math.PI * (2 / 3 - i / 3); return [8 * Math.cos(t), 8 * Math.sin(t)]; })),
  Triangle: () => { const p = P([-9, 6], [9, 6], [0, -9]); p.forEach(q => { q.r = 1.5; }); return p; },
  'Angle coupé': () => P([-8, 7], [5, 7], [8, 4], [8, -7], [-8, -7]),
  'Coin rond': () => { const p = P([-8, 7], [8, 7], [8, -7], [-8, -7]); p[1].r = 5; return p; },
};

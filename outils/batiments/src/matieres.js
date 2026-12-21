// Les matières : photos (murs, toits), vitres dessinées, taches dessinées, ciel.
import * as THREE from 'three';
export const MURS = { brique: ['Brique ancienne', 1.35], neuve: ['Brique neuve', 1.0], brune: ['Brique brune', 1.35], claire: ['Brique claire', 1.0], pierre: ['Pierre', 3], enduit: ['Enduit', 3], sale: ['Enduit sale', 3], beton: ['Béton', 3], bardage: ['Bardage', 2], tole: ['Tôle', 2] };
export const COUVS = { tuile: ['Tuiles', 2.6], ardoise: ['Ardoise', 2.6], zinc: ['Zinc', 2] };
export const COULEURS = ['#ffffff', '#f1e7d3', '#e3cfa6', '#d9a87c', '#c98f7a', '#b9bfae', '#a9bac6', '#8f9aa1', '#6d6660', '#3f4347'];
export const COUL_PIECES = ['#f4f3ef', '#d8d2c4', '#8a8f92', '#2c3033', '#5b3a26', '#8a5a34', '#27452f', '#1f3a5c', '#7a1f22', '#c79a2b'];
const base = 'textures/', cache = new Map(), chargeur = new THREE.TextureLoader(); let pret = () => { };
export const quandPret = f => { pret = f; };
const enCours = new Set(); export const toutPret = async () => { while (enCours.size) await Promise.all([...enCours]); };
function photo(n, couleur) {
  const k = 'p' + n; if (cache.has(k)) return cache.get(k);
  let ok; const p = new Promise(r => { ok = () => { enCours.delete(p); r(); }; }); enCours.add(p);
  const t = chargeur.load(base + n + '.webp', () => { ok(); pret(); }, undefined, ok); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.userData.mimeType = 'image/jpeg'; cache.set(k, t); return t;
}
export function hasard(n) { let a = Math.imul(n | 0, 2654435761) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function toile(w, h, fn, alpha) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (!alpha) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.mimeType = alpha ? 'image/png' : 'image/jpeg'; return t; }
const S = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });

// Ce qu'on voit derrière une vitre : 0-1 rideaux, 2 voilage, 3 store, 4 sombre, 5 allumé, 6 magasin
function dedans(n) {
  return toile(n === 6 ? 512 : 192, 256, (g, w, h) => {
    const r = hasard(n * 71 + 5), f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, n === 5 ? '#c99a5c' : '#2a2c2e'); f.addColorStop(1, n === 5 ? '#6e4a28' : '#0d0e10'); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const drap = (x, l, c, a) => { for (let i = 0; i < l; i++) { const v = 0.72 + 0.28 * Math.sin(i * 0.55 + Math.sin(i * 0.17) * 2); g.fillStyle = `rgba(${c.map(k => k * v | 0)},${a})`; g.fillRect(x + i, 0, 1.3, h); } };
    if (n === 0) { drap(0, w * .24, [196, 184, 160], 1); drap(w * .78, w * .22, [196, 184, 160], 1); } if (n === 1) { drap(0, w * .4, [112, 96, 92], 1); drap(w * .82, w * .18, [112, 96, 92], 1); }
    if (n === 2) drap(0, w, [206, 206, 200], .78);
    if (n === 3) { for (let y = 0; y < h * .62; y += 8) { g.fillStyle = '#b8b5aa'; g.fillRect(0, y, w, 6); g.fillStyle = '#7d7b73'; g.fillRect(0, y + 6, w, 2); } }
    if (n === 5) { const q = g.createRadialGradient(w / 2, h * .2, 4, w / 2, h * .25, h * .6); q.addColorStop(0, 'rgba(255,226,160,.95)'); q.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); drap(0, w * .2, [150, 104, 60], .9); drap(w * .8, w * .2, [150, 104, 60], .9); }
    if (n === 6) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8d7a5c'); q.addColorStop(.5, '#4a4136'); q.addColorStop(1, '#211d1a'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let y = 60; y < h - 20; y += 56) { g.fillStyle = '#241d17'; g.fillRect(0, y + 40, w, 6); for (let x = 6; x < w;) { const l = 10 + r() * 26, H = 12 + r() * 26; g.fillStyle = `hsl(${r() * 360},${20 + r() * 25}%,${28 + r() * 26}%)`; g.fillRect(x, y + 40 - H, l, H); x += l + 3 + r() * 14; } } for (let i = 0; i < 5; i++) { const x = w * (i + .5) / 5, q = g.createRadialGradient(x, 18, 2, x, 30, 60); q.addColorStop(0, 'rgba(255,238,200,.9)'); q.addColorStop(1, 'rgba(255,238,200,0)'); g.fillStyle = q; g.fillRect(x - 60, 0, 120, 110); } }
  });
}
export function matiere(k) {
  if (cache.has(k)) return cache.get(k); const [t, a, b] = k.split(':'); let m;
  if (t === 'mur') m = S({ map: photo(a, 1), normalMap: photo((a === 'brune' ? 'brique' : a === 'claire' ? 'neuve' : a) + '_n'), color: b }); 
  else if (t === 'toit' && a !== 'zinc') m = S({ map: photo(a, 1), normalMap: photo(a + '_n') });
  else if (t === 'toit') m = S({ map: toile(256, 256, (g, w) => { g.fillStyle = '#8d959b'; g.fillRect(0, 0, w, w); const r = hasard(4); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < .5 ? '40,45,50' : '220,225,230'},.05)`; g.fillRect(r() * w, r() * w, 4 + r() * 30, 3 + r() * 9); } for (let i = 0; i < 4; i++) { g.fillStyle = '#5d646a'; g.fillRect(i * 64, 0, 3, w); g.fillStyle = '#b9c0c5'; g.fillRect(i * 64 + 3, 0, 3, w); } }), metalness: .35, roughness: .5 });
  else if (t === 'goudron') m = S({ map: toile(256, 256, (g, w) => { g.fillStyle = '#55575a'; g.fillRect(0, 0, w, w); const r = hasard(9); for (let i = 0; i < 9000; i++) { const v = 50 + r() * 90; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(r() * w, r() * w, 1.5, 1.5); } }) });
  else if (t === 'c' && a === 'moulure') m = S({ map: photo('moulure', 1), color: '#dcd3c2' });
  else if (t === 'rideau') m = S({ map: photo('rideau', 1), color: b || '#fff', metalness: .3, roughness: .6 });
  else if (t === 'verre') m = new THREE.MeshPhysicalMaterial({ map: dedans(+a), roughness: 0.04, ior: 2.1, envMapIntensity: 1.25, ...(a === '5' ? { emissive: 0xffc27a, emissiveIntensity: .22 } : a === '6' ? { emissive: 0xffd9a0, emissiveIntensity: .1 } : {}) });
  else if (t === 'metal') m = S({ color: a, metalness: .55, roughness: .45 });
  else if (t === 'lum') m = S({ color: a, emissive: a, emissiveIntensity: .9 });
  else if (t === 'tissu') m = S({ map: toile(128, 16, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = '#f3eee2'; g.fillRect(w / 2, 0, w / 2, h); }), side: THREE.DoubleSide }), m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
  else if (t === 'glace') m = S({ color: '#b9d2d6', transparent: true, opacity: .32, roughness: .05, metalness: .2, depthWrite: false });
  else if (t === 'feuille') m = S({ color: '#4d6e35' });
  else m = S({ color: a, roughness: +b || .55 });
  for (const q of ['map', 'normalMap']) if (m[q]) m[q].needsUpdate = m[q].image?.complete || !!m[q].image?.getContext; m.name = k; cache.set(k, m); return m;
}
for (const v of [MURS, COUVS]) Object.freeze(v);
export const tailleMat = k => { const [t, a] = k.split(':'); return t === 'mur' ? MURS[a][1] : t === 'toit' ? COUVS[a][1] : 2; };

// ---------- les taches ----------
export const TACHES = { coulure: ['Coulures', 1.4, 2.2], bas: ['Bas de mur sale', 3, 1.1], humide: ['Humidité', 1.8, 1.5], fissure: ['Fissure', 1.1, 1.8], mousse: ['Mousse', 2, 1], rouille: ['Rouille', .7, 1.6], tombe: ['Enduit tombé', 1.4, 1.1], suie: ['Suie', 1.3, 1.6], tag: ['Tag', 2.4, 1.1], affiche: ['Affiches', 1.9, 1.3] };
function flou(g, x, y, R, c, a) { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
const DESSIN = {
  coulure(g, w, h, r) { for (let i = 0; i < 46; i++) { const x = w * (.5 + (r() - .5) * (r() < .6 ? .5 : .86)), L = h * (.25 + r() * .7), l = 3 + r() * 20, q = g.createLinearGradient(0, 0, 0, L); q.addColorStop(0, `rgba(28,25,20,${.1 + r() * .24})`); q.addColorStop(1, 'rgba(28,25,20,0)'); g.fillStyle = q; g.filter = 'blur(2px)'; g.fillRect(x, 0, l, L); } },
  bas(g, w, h, r) { const q = g.createLinearGradient(0, h, 0, h * .1); q.addColorStop(0, 'rgba(36,31,24,.72)'); q.addColorStop(.35, 'rgba(36,31,24,.3)'); q.addColorStop(1, 'rgba(36,31,24,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 110; i++) flou(g, r() * w, h - r() * r() * h * .8, 8 + r() * 44, '34,30,22', .2); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, w, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.18, '#000'); m.addColorStop(.82, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); },
  humide(g, w, h, r) { for (let i = 0; i < 60; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * .3; flou(g, w * (.5 + Math.cos(a) * d), h * (.5 + Math.sin(a) * d), 26 + r() * 70, '58,56,44', .13); } g.strokeStyle = 'rgba(90,76,46,.2)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, d = .34 + Math.sin(a * 3 + 1) * .04 + Math.sin(a * 7) * .02; g.lineTo(w * (.5 + Math.cos(a) * d), h * (.5 + Math.sin(a) * d)); } g.stroke(); },
  fissure(g, w, h, r) { const f = (x, y, a, l, e) => { g.beginPath(); g.moveTo(x, y); const P = [[x, y]]; for (let i = 0; i < l; i++) { a += (r() - .5) * .9; a = a * .92 + Math.PI / 2 * .08; x += Math.cos(a) * 13; y += Math.sin(a) * 13; P.push([x, y]); if (e > 1.6 && r() < .13) f(x, y, a + (r() < .5 ? -1 : 1) * .8, l * .35, e * .5); } for (const [c, o, s] of [['rgba(255,250,235,.28)', 1.6, e + 1], ['rgba(18,15,12,.9)', 0, e]]) { g.strokeStyle = c; g.lineWidth = s; g.lineJoin = 'round'; g.beginPath(); P.forEach(p => g.lineTo(p[0] + o, p[1] + o)); g.stroke(); } }; f(w * .5, 6, 1.5, 34, 3.4); },
  mousse(g, w, h, r) { for (let i = 0; i < 1500; i++) { const y = h - r() * r() * h * .85; g.fillStyle = `hsla(${72 + r() * 34},${28 + r() * 24}%,${17 + r() * 17}%,${.25 + r() * .45})`; g.beginPath(); g.arc(w * (.5 + (r() - .5) * (.96 - .5 * (1 - y / h))), y, 1.5 + r() * 7, 0, 7); g.fill(); } },
  rouille(g, w, h, r) { for (let i = 0; i < 34; i++) { const x = w * (.5 + (r() - .5) * .62), L = h * (.3 + r() * .65), q = g.createLinearGradient(0, 0, 0, L); q.addColorStop(0, `rgba(${130 + r() * 40 | 0},62,20,.36)`); q.addColorStop(1, 'rgba(130,62,20,0)'); g.fillStyle = q; g.filter = 'blur(3px)'; g.fillRect(x, 0, 5 + r() * 20, L); } },
  tombe(g, w, h, r) { const P = []; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, d = .4 + Math.sin(a * 2 + 1) * .05 + (r() - .5) * .07; P.push([w * (.5 + Math.cos(a) * d), h * (.5 + Math.sin(a) * d)]); } const T = () => { g.beginPath(); P.forEach(p => g.lineTo(...p)); g.closePath(); }; g.save(); T(); g.clip(); g.fillStyle = '#8b8377'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 7; i++) { g.fillStyle = `hsl(${11 + r() * 8},${32 + r() * 14}%,${27 + r() * 14}%)`; g.fillRect((i + (j % 2) / 2) * w / 6 + 3, j * h / 16 + 3, w / 6 - 6, h / 16 - 6); } g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,.4)'; g.filter = 'blur(4px)'; T(); g.stroke(); g.restore(); g.strokeStyle = 'rgba(240,232,214,.8)'; g.lineWidth = 3; T(); g.stroke(); },
  suie(g, w, h, r) { for (let i = 0; i < 80; i++) { const t = r(); flou(g, w * (.5 + (r() - .5) * (.2 + .45 * t)), h * (1 - t * .85 - .06), 22 + t * 56, '12,11,10', .17 * (1.15 - t)); } },
  tag(g, w, h, r) { const c = ['#1b2a8c', '#b3152a', '#111', '#0c7a52', '#7d1c8c'][r() * 5 | 0]; g.lineCap = g.lineJoin = 'round'; const T = (o, l, s) => { g.lineWidth = l; g.strokeStyle = s; const q = hasard(99 + (r0 | 0)); g.beginPath(); let x = w * .1; g.moveTo(x, h * .6); for (let i = 0; i < 6; i++) { const y = q() < .5 ? .16 : .3; g.bezierCurveTo(x + w * .02, h * y + o, x + w * .13, h * (y - .06) + o, x + w * .09, h * (.62 + q() * .14) + o); g.bezierCurveTo(x + w * .07, h * .9 + o, x + w * .17, h * (.7 + q() * .2) + o, x += w * .13, h * (.4 + q() * .25) + o); } g.lineTo(w * .94, h * .2 + o); g.moveTo(w * .12, h * .88 + o); g.quadraticCurveTo(w * .5, h * .78 + o, w * .9, h * .9 + o); g.stroke(); }; const r0 = r() * 1e4; g.globalAlpha = .9; T(0, 26, '#e9e6dd'); T(0, 13, c); for (let i = 0; i < 7; i++) { g.fillStyle = c; g.fillRect(w * (.12 + r() * .75), h * .62, 3, h * (.08 + r() * .24)); } },
  affiche(g, w, h, r) { const n = 3; for (let i = 0; i < n; i++) { g.save(); g.translate(w * (i + .5) / n + (r() - .5) * 14, h * .5 + (r() - .5) * 26); g.rotate((r() - .5) * .1); const l = w / n * .86, H = h * .8, t = r() * 360; g.fillStyle = `hsl(${t},${26 + r() * 30}%,${50 + r() * 26}%)`; g.fillRect(-l / 2, -H / 2, l, H); g.fillStyle = `hsl(${t + 180},30%,22%)`; g.beginPath(); g.arc(0, -H * .1, l * .27, 0, 7); g.fill(); for (let j = 0; j < 4; j++) g.fillRect(-l * .36, H * (.2 + j * .065), l * (.4 + r() * .32), j ? 5 : 15); g.fillStyle = 'rgba(60,50,30,.2)'; for (let j = 0; j < 9; j++) g.fillRect(-l / 2 + r() * l, -H / 2, 2 + r() * 9, H); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(l / 2 + 2, H / 2 + 2); g.lineTo(l / 2 + 2, H * (.2 + r() * .2)); g.lineTo(l * .3, H * .36); g.lineTo(l * r() * .3, H / 2 + 2); g.fill(); g.restore(); } },
};
const images = new Map(); // les images PNG de l'utilisateur
export function ajouterImage(id, toileImg) { const t = new THREE.CanvasTexture(toileImg); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.mimeType = 'image/png'; images.set(id, t); for (const k of [...cache.keys()]) if (k.startsWith('tache:' + id + ':')) cache.delete(k); }
export function matTache(type, variante, force = 1) {
  const k = `tache:${type}:${images.has(type) ? 0 : variante}:${force}`; if (cache.has(k)) return cache.get(k); let t = images.get(type);
  if (!t) { const kt = `tt:${type}:${variante}`, d = DESSIN[type]; if (!d) return null; t = cache.get(kt); if (!t) { const [, l, h] = TACHES[type], W = 512, H = Math.round(Math.min(1.6, h / l) * 512); t = toile(W, H, (g, a, b) => d(g, a, b, hasard(variante * 97 + type.length * 13 + 3)), true); cache.set(kt, t); } }
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: force, roughness: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.name = k; cache.set(k, m); return m;
}
// Le ciel : il éclaire et se reflète dans les vitres
export function ciel(renderer) {
  const t = toile(1024, 512, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h * .52); q.addColorStop(0, '#5d8fc4'); q.addColorStop(.7, '#b5cde0'); q.addColorStop(1, '#e8e6dd'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#77756f'; g.fillRect(0, h * .52, w, h); const r = hasard(12);
    for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (.12 + r() * .3); for (let j = 0; j < 16; j++) flou(g, x + (r() - .5) * 130, y + (r() - .5) * 24, 12 + r() * 32, '255,255,255', .2); }
    for (let x = 0; x < w;) { const l = 16 + r() * 34, H = h * (.05 + r() * .11), v = 88 + r() * 60; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, h * .525 - H, l + 1, H); g.fillStyle = 'rgba(40,46,54,.6)'; for (let a = x + 4; a < x + l - 4; a += 7) for (let b = h * .53 - H + 5; b < h * .51; b += 8) g.fillRect(a, b, 3, 4); x += l; }
  }); t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); return e;
}

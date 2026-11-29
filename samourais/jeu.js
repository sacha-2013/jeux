// SAMOURAÏS — l'accueil (façon Brawl Stars), le lobby et l'arène
// La caméra : la même que dans Post Aurum et The Last Torch (3e personne, derrière le héros).
import * as THREE from 'three';
import { creerHorreur } from './horreur.js?v=20261129c';
import * as Multi from '../commun/multijoueur.js?v=20261129c';
import { PERSOS as TOUS_PERSOS, ACTIFS, SKINS, PRIX_PERSO, parId, skinParId, construire, construireOni, animer, geste, emote } from './persos.js?v=20261129c';
const VERSION = '2026-11-29-combat'; // (change à chaque mise à jour : les nouveautés s'ouvrent toutes seules)
const PERSOS = TOUS_PERSOS.filter(p => ACTIFS.includes(p.id)); // (pour l'instant : le samouraï de base seulement)
import { profil, sauver, debloquer } from './profil.js?v=20261129c';
import { RANGS, rangDe, rangSuivant, honneurDe, CADEAUX, OMAMORI_JOURS, connexionDuJour, reclamerConnexion, quetesDuJour, reclamerQuete, finDePartie, nbQuetesAReclamer, ARBRE, PRIX_NIVEAU, niveauArbre, ameliorer, bonusArbre,
  quetesDeLaSemaine, reclamerSemaine, defiDuWeekEnd, SUCCES, stats, RARETES, CONTENU, texteGain, nbOmamori, secouer, ouvrirOmamori, utiliserParchemin, emotesPossedees } from './progression.js?v=20261129c';
if (!ACTIFS.includes(profil.perso)) { profil.perso = 'ronin'; sauver(); }
const skinDe = () => 'base'; // (29/11) pas de skins pour l'instant

const $ = id => document.getElementById(id);
// les réglages (gardés dans le navigateur)
const REGLAGES_BASE = { qualite: null, sensi: 1, inverser: false, vibrations: true, fps: false, noms: true, musique: 0.5, horreur: true };
let R = { ...REGLAGES_BASE }; try { R = Object.assign(R, JSON.parse(localStorage.getItem('samourais_reglages') || '{}')); } catch (e) {}
const sauverR = () => { try { localStorage.setItem('samourais_reglages', JSON.stringify(R)); } catch (e) {} };
// LES TOUCHES (réglables dans ⚙️) : on garde la touche PHYSIQUE (e.code), pareil en AZERTY et en QWERTY
const ACTIONS = [
  ['avancer', 'Avancer', 'KeyW'], ['reculer', 'Reculer', 'KeyS'], ['gauche', 'Aller à gauche', 'KeyA'], ['droite', 'Aller à droite', 'KeyD'],
  ['camGauche', 'Caméra : tourner à gauche', 'ArrowLeft'], ['camDroite', 'Caméra : tourner à droite', 'ArrowRight'],
  ['camHaut', 'Caméra : regarder plus haut', 'ArrowUp'], ['camBas', 'Caméra : regarder plus bas', 'ArrowDown'],
  ['attaque', 'Attaquer (maintiens pour enchaîner) · massue de l’Oni', 'Space'], ['esquive', 'Esquive (ruée) · bond de l’Oni', 'ShiftLeft'],
  ['super', 'Super · charge de l’Oni', 'KeyR'], ['rugir', 'Oni : rugir', 'KeyF'], ['onde', 'Oni : onde de choc', 'KeyG'],
  ['pluie', 'Oni (phase 2) : pluie de rochers', 'KeyC'], ['rayon', 'Oni (phase 2) : rayon démoniaque', 'KeyV'],
  ['emotes', 'Emotes', 'KeyE'], ['messages', 'Messages rapides', 'KeyT'],
];
const TOUCHES_BASE = Object.fromEntries(ACTIONS.map(a => [a[0], a[2]]));
let T = { ...TOUCHES_BASE }; try { T = Object.assign(T, JSON.parse(localStorage.getItem('samourais_touches') || '{}')); } catch (e) {}
const sauverT = () => { try { localStorage.setItem('samourais_touches', JSON.stringify(T)); } catch (e) {} };
const actionDe = code => { for (const k in T) if (T[k] === code) return k; return null; };
// le nom affiché d'une touche (on demande au navigateur la vraie lettre de ton clavier ; sinon, clavier français)
const NOMS_TOUCHES = { Space: 'Espace', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Maj', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl', ControlRight: 'Ctrl droite', AltLeft: 'Alt', Enter: 'Entrée', Tab: 'Tab', Backspace: '⌫', KeyW: 'Z', KeyA: 'Q', KeyQ: 'A', KeyZ: 'W', Semicolon: 'M', KeyM: ',' };
let carteClavier = null;
try { navigator.keyboard?.getLayoutMap?.().then(m => { carteClavier = m; if (typeof dessinerTouches === 'function') { dessinerTouches(); majAides(); } }).catch(() => {}); } catch (e) {}
const nomTouche = code => { const l = carteClavier && carteClavier.get(code); if (l && l.trim()) return l.toUpperCase(); return NOMS_TOUCHES[code] || code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Pavé '); };
let TACTILE = matchMedia('(pointer:coarse)').matches;
function passerTactile() { if (TACTILE) return; TACTILE = true; document.body.classList.add('tactile'); }
if (TACTILE) document.body.classList.add('tactile');
addEventListener('touchstart', passerTactile, { passive: true, once: true });
const MONDE = { l: 60, h: 40 };
const VITESSE = 7.5, PV_MAX = 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// =====================================================================
// LA SCÈNE 3D
// =====================================================================
if (!R.qualite) R.qualite = TACTILE ? 'moyenne' : 'haute';
const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: !TACTILE, powerPreference: 'high-performance' });
function appliquerQualite() {
  const q = R.qualite;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q === 'basse' ? 1 : q === 'moyenne' ? 1.5 : 2));
  renderer.shadowMap.enabled = q !== 'basse';
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  for (const P of PETALES) P.m.count = Math.floor(P.d.length * (q === 'basse' ? 0.3 : q === 'moyenne' ? 0.65 : 1));
  if (typeof redim === 'function') redim();
}
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const horreur = creerHorreur(renderer, !TACTILE); // le filtre « jeu d'horreur »
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 220);
const ciel = new THREE.HemisphereLight('#fff1e0', '#5a6b3a', 1.1); scene.add(ciel);
const soleil = new THREE.DirectionalLight('#fff0d8', 2.2);
soleil.castShadow = true; soleil.shadow.mapSize.set(TACTILE ? 1024 : 2048, TACTILE ? 1024 : 2048);
Object.assign(soleil.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
scene.add(soleil, soleil.target);
// l'ambiance change selon l'endroit : l'accueil et le lobby la nuit, l'arène comme avant
const AMBIANCES = {
  nuit: { fond: '#17111f', brume: [16, 60], ciel: ['#8f7cc0', '#1a1420', 0.55], soleil: ['#9fb0ff', 0.7], astre: '#e04a3a' },
  aube: { fond: '#6a5068', brume: [18, 70], ciel: ['#ffd0c0', '#3a3040', 0.9], soleil: ['#ffc0a0', 1.0], astre: '#ffb0a0', texCiel: 'aube' },
  jour: { fond: '#9aa8b8', brume: [22, 90], ciel: ['#f0f4ff', '#4a5a40', 1.2], soleil: ['#fff4e0', 1.6], astre: null, texCiel: 'jour' },
  couchant: { fond: '#5a3038', brume: [18, 70], ciel: ['#ffb080', '#2a1a20', 0.85], soleil: ['#ff9a50', 1.3], astre: '#ff7a30', texCiel: 'couchant' },
  arene: { fond: '#2b2a33', brume: [14, 58], ciel: ['#7a7690', '#1b1d18', 0.75], soleil: ['#9aa0b8', 0.45] }, // (29/11) sombre, ciel couvert, pas de soleil : une ambiance pesante
};
let ambianceActuelle = 'nuit';
function ambiance(nom) {
  const A = AMBIANCES[nom];
  scene.background = new THREE.Color(A.fond); scene.fog = new THREE.Fog(A.fond, A.brume[0], A.brume[1]); // (le ciel nuageux est devant le fond)
  ciel.color.set(A.ciel[0]); ciel.groundColor.set(A.ciel[1]); ciel.intensity = A.ciel[2];
  soleil.color.set(A.soleil[0]); soleil.intensity = A.soleil[1];
  ciel3d.material.map = CIELS[A.texCiel || 'nuit']; ciel3d.material.needsUpdate = true;
  for (const l of LUNE) { l.visible = nom !== 'arene' && !!A.astre; if (A.astre) l.material.color.set(A.astre); }
  for (const L of LUCIOLES) L.pts.visible = nom === 'nuit' || nom === 'couchant';
  ambianceActuelle = nom;
}

const mat = c => new THREE.MeshLambertMaterial({ color: c });
// ----- le ciel : couvert de gros nuages sombres qui avancent lentement -----
function texCiel(degrade, nuage) { // un ciel peint : un dégradé et des nuages flous
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); degrade.forEach(([p, col]) => g.addColorStop(p, col));
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) {
    const cx = Math.random() * 1024, cy = 60 + Math.random() * 250, r = 30 + Math.random() * 90, gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    const v = nuage[0] + Math.floor(Math.random() * 30); gr.addColorStop(0, `rgba(${v},${v - 4 + nuage[1]},${v + 8 + nuage[2]},${nuage[3]})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2); if (cx < r) { x.save(); x.translate(1024, 0); x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
const CIELS = {
  nuit: texCiel([[0, '#0d0c12'], [0.45, '#1f1d27'], [0.62, '#34303c'], [1, '#1a1820']], [40, 0, 0, 0.55]),
  aube: texCiel([[0, '#2a2442'], [0.4, '#7a5a86'], [0.6, '#f0a890'], [1, '#3a2c38']], [150, -10, 10, 0.35]),
  jour: texCiel([[0, '#4a6488'], [0.42, '#8aa2c0'], [0.62, '#d2dae2'], [1, '#6a7484']], [190, 0, 10, 0.5]),
  couchant: texCiel([[0, '#221630'], [0.4, '#8a3a40'], [0.6, '#f08a40'], [1, '#2a1a20']], [110, -20, -30, 0.45]),
};
const ciel3d = (() => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.MeshBasicMaterial({ map: CIELS.nuit, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1; scene.add(m); return m;
})();
// (29/11) le ciel de l'accueil suit l'heure réelle
function heureAmbiance() { const h = new Date().getHours(); return h < 6 ? 'nuit' : h < 9 ? 'aube' : h < 17 ? 'jour' : h < 20 ? 'couchant' : 'nuit'; }
const FLAMMES = []; // les lumières des lanternes (elles vacillent)
function flamme(couleur, force, portee, x, y, z) { const l = new THREE.PointLight(couleur, force, portee, 1.6); l.position.set(x, y, z); l.userData.force = force; l.userData.p = Math.random() * 10; scene.add(l); FLAMMES.push(l); return l; }
const OBST = [];        // les cercles qui bloquent dans l'arène : { x, z, r }
const SOLIDES = [];     // ce que la caméra ne traverse pas (elle passe devant, comme dans Post Aurum)
function poser(objet, x, z, r, solide) { objet.position.set(x, 0, z); scene.add(objet); if (r) OBST.push({ x, z, r }); if (solide) SOLIDES.push(objet); return objet; }
function ombre(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }
const plat = (l, h, c, x, z, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mat(c)); m.rotation.x = -Math.PI / 2; m.position.set(x || 0, y || 0, z || 0); m.receiveShadow = true; scene.add(m); return m; };

// ----- l'arène (formes simples : elles seront remplacées par tes assets) -----
plat(MONDE.l + 40, MONDE.h + 40, '#2f3a27'); plat(MONDE.l, MONDE.h, '#3a4830', 0, 0, 0.01);
plat(6, MONDE.h, '#5e5546', 0, 0, 0.02); plat(MONDE.l, 4, '#5e5546', 0, 4, 0.02);
const etang = new THREE.Mesh(new THREE.CircleGeometry(5, 24), new THREE.MeshLambertMaterial({ color: '#1e3540', emissive: '#0a1a22' })); etang.rotation.x = -Math.PI / 2; etang.position.set(19, 0.03, -10); scene.add(etang); OBST.push({ x: 19, z: -10, r: 4.6 });
const geoTronc = new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), geoFeuilles = new THREE.IcosahedronGeometry(1.7, 0);
const mTronc = mat('#6b4630'), mRose = mat('#f4a6c4'), mRose2 = mat('#ffc2d8'), mRouge = mat('#c8332b'), mNoir = mat('#2a2026');
function cerisier(x, z, liste = OBST) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(geoTronc, mTronc); t.position.y = 1.2; g.add(t);
  for (const [dx, dy, dz, s, m] of [[0, 3, 0, 1, mRose], [0.9, 2.6, 0.5, .7, mRose2], [-0.8, 2.7, -0.4, .75, mRose2]]) { const f = new THREE.Mesh(geoFeuilles, m); f.position.set(dx, dy, dz); f.scale.setScalar(s); g.add(f); }
  g.rotation.y = Math.random() * 6; poser(ombre(g), x, z, 0, false); liste.push({ x, z, r: 0.8 }); SOLIDES.push(t); return g;
}
function torii(x, z, liste = OBST) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.4, 8), mRouge); p.position.set(s * 2.2, 2.2, 0); g.add(p); }
  const h = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 0.6), mNoir); h.position.y = 4.5; g.add(h);
  const b = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 0.4), mRouge); b.position.y = 3.7; g.add(b);
  poser(ombre(g), x, z, 0, true); liste.push({ x: x - 2.2, z, r: 0.5 }, { x: x + 2.2, z, r: 0.5 }); return g;
}
function temple(x, z) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 6), mat('#9a8f86')); base.position.y = 0.3; g.add(base);
  const murs = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.6, 4.4), mat('#efe3cf')); murs.position.y = 1.9; g.add(murs);
  for (const sx of [-3, 3]) for (const sz of [-2, 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.7, 0.35), mRouge); p.position.set(sx * 1.05, 1.95, sz * 1.05); g.add(p); }
  const toit = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 4), mNoir); toit.position.y = 4.4; toit.rotation.y = Math.PI / 4; toit.scale.set(1.25, 1, 0.95); g.add(toit);
  poser(ombre(g), x, z, 0, true); for (const dx of [-2.2, 0, 2.2]) OBST.push({ x: x + dx, z, r: 2.8 });
}
const pierre = mat('#a8a39b'), mFlamme = new THREE.MeshLambertMaterial({ color: '#ffe3a1', emissive: '#ffb84d', emissiveIntensity: 0.8 });
function lanterne(x, z, liste = OBST) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 6), pierre); p.position.y = 0.6; g.add(p);
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), mFlamme); l.position.y = 1.5; g.add(l);
  const t = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.5, 4), pierre); t.position.y = 2.05; t.rotation.y = Math.PI / 4; g.add(t);
  poser(ombre(g), x, z); liste.push({ x, z, r: 0.5 }); return g;
}
function rocher(x, z, s) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat('#8c8a85')); r.position.y = s * 0.5; r.rotation.set(Math.random(), Math.random(), 0); const g = new THREE.Group(); g.add(r); return poser(ombre(g), x, z, s * 0.9, true); }
const mBambou = mat('#79b04a');
function bambous(x, z) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) { const h = 4 + Math.random() * 3; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, h, 5), mBambou); b.position.set((Math.random() - .5) * 2.2, h / 2, (Math.random() - .5) * 2.2); g.add(b); }
  return poser(ombre(g), x, z, 1.4, true);
}
const mBois = mat('#8a5a3a');
for (let i = -MONDE.l / 2; i <= MONDE.l / 2; i += 2) for (const z of [-MONDE.h / 2, MONDE.h / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), mBois); p.position.set(i, 0.7, z); p.castShadow = true; scene.add(p); }
for (let i = -MONDE.h / 2; i <= MONDE.h / 2; i += 2) for (const x of [-MONDE.l / 2, MONDE.l / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), mBois); p.position.set(x, 0.7, i); p.castShadow = true; scene.add(p); }
temple(0, -12); torii(0, -4.5); torii(0, 13);
for (const [x, z] of [[-8, -14], [8, -14], [-20, -12], [-24, 6], [-14, 14], [12, 15], [24, 8], [26, -16], [-26, -4], [14, -4], [-10, 6]]) cerisier(x, z);
for (const [x, z] of [[-3.5, -6], [3.5, -6], [-3.5, 9], [3.5, 9]]) lanterne(x, z);
for (const [x, z, s] of [[-17, -2, 1.3], [16, 2, 1.1], [7, 11, 0.9], [-22, 16, 1.2], [24, -2, 0.9]]) rocher(x, z, s);
for (const [x, z] of [[-26, -16], [-27, 12], [27, 15], [10, -17]]) bambous(x, z);

// ----- le petit lobby : la cour d'un dojo, le soir -----
const LOBBY = { x: 0, z: 80, l: 18, h: 12 };
const GONG = { m: null, t: 0 }, MANNEQUIN = { g: null, t: 0, x: 0, z: 0 }, TABLEAU = { c: null, tex: null, cle: '' };
function dessinerTableau(lignes) { // lignes : [{ rg, nom, sr, hote, oni }]
  const cle = JSON.stringify(lignes); if (cle === TABLEAU.cle || !TABLEAU.c) return; TABLEAU.cle = cle;
  const x = TABLEAU.c.getContext('2d'); x.fillStyle = '#efe3cf'; x.fillRect(0, 0, 512, 640);
  x.fillStyle = '#7a1610'; x.font = '900 46px serif'; x.textAlign = 'center'; x.fillText('名誉 · HONNEUR', 256, 70);
  x.fillStyle = '#2a2026'; x.fillRect(40, 92, 432, 4);
  x.textAlign = 'left'; x.font = '700 32px system-ui, sans-serif';
  lignes.slice(0, 10).forEach((l, i) => { x.fillStyle = '#2a2026'; x.fillText(`${l.rg} ${l.nom}${l.sr > 1 ? '  🔥' + l.sr : ''}`, 44, 150 + i * 48); });
  if (!lignes.length) { x.fillStyle = '#6a6070'; x.fillText('…', 44, 150); }
  TABLEAU.tex.needsUpdate = true;
}
const OBST_L = [];
{
  plat(70, 60, '#2f3a2a', LOBBY.x, LOBBY.z, 0.005);
  const g = new THREE.Group(); g.position.set(LOBBY.x, 0, LOBBY.z); scene.add(g);
  const plancher = new THREE.Mesh(new THREE.BoxGeometry(LOBBY.l + 1, 0.3, LOBBY.h + 1), mat('#7a5236')); plancher.receiveShadow = true; g.add(plancher);
  for (let i = -LOBBY.l / 2; i < LOBBY.l / 2; i += 1.5) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, LOBBY.h + 1), mat('#5c3d28')); l.position.set(i, 0.16, 0); g.add(l); }
  const mur = mat('#efe3cf');
  const fond = new THREE.Mesh(new THREE.BoxGeometry(LOBBY.l + 1, 3.2, 0.4), mur); fond.position.set(0, 1.6, -LOBBY.h / 2 - 0.5); g.add(fond); SOLIDES.push(fond);
  const toitF = new THREE.Mesh(new THREE.BoxGeometry(LOBBY.l + 3, 0.4, 2.4), mNoir); toitF.position.set(0, 3.4, -LOBBY.h / 2 - 0.2); toitF.rotation.x = 0.35; g.add(toitF);
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, LOBBY.h + 1), mur); c.position.set(sx * (LOBBY.l / 2 + 0.5), 0.6, 0); g.add(c); }
  for (let i = -3; i <= 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.3), mRouge); p.position.set(i * 2.8, 1.6, -LOBBY.h / 2 - 0.25); g.add(p); }
  const gong = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.15, 20), new THREE.MeshLambertMaterial({ color: '#c99a2e', emissive: '#4a3208', emissiveIntensity: .5 })); gong.rotation.x = Math.PI / 2; gong.position.set(0, 2.2, -LOBBY.h / 2 + 0.6); g.add(gong); GONG.m = gong;
  for (const sx of [-1.4, 1.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 0.2), mNoir); p.position.set(sx, 1.7, -LOBBY.h / 2 + 0.6); g.add(p); }
  const barre = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.2), mNoir); barre.position.set(0, 3.4, -LOBBY.h / 2 + 0.6); g.add(barre);
  OBST_L.push({ x: LOBBY.x, z: LOBBY.z - LOBBY.h / 2 + 0.6, r: 1.3 });
  for (const [x, z] of [[-7.5, -4], [7.5, -4], [-7.5, 4.5], [7.5, 4.5]]) {
    lanterne(LOBBY.x + x, LOBBY.z + z, OBST_L);
    flamme('#ffb050', 18, 9, LOBBY.x + x, 1.8, LOBBY.z + z);
  }
  cerisier(LOBBY.x - 5.5, LOBBY.z + 1, OBST_L);
  // le mannequin d'entraînement en paille : on tape dessus pour tester ses coups
  { const m = new THREE.Group(), paille = mat('#c9a35a'), bois = mat('#6b4630');
    const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 6), bois); poteau.position.y = 0.95; m.add(poteau);
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.0, 8), paille); corps.position.y = 1.3; m.add(corps);
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), paille); tete.position.y = 2.05; m.add(tete);
    const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 6), bois); bras.rotation.z = Math.PI / 2; bras.position.y = 1.55; m.add(bras);
    for (const y of [1.05, 1.55]) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.03, 4, 16), mat('#7a2a20')); c.rotation.x = Math.PI / 2; c.position.y = y; m.add(c); }
    MANNEQUIN.x = LOBBY.x + 5; MANNEQUIN.z = LOBBY.z - 1.5; m.position.set(MANNEQUIN.x, 0.15, MANNEQUIN.z); ombre(m); scene.add(m); MANNEQUIN.g = m; OBST_L.push({ x: MANNEQUIN.x, z: MANNEQUIN.z, r: 0.45 }); }
  // le tableau d'honneur, au mur du dojo
  { const c = document.createElement('canvas'); c.width = 512; c.height = 640; TABLEAU.c = c; TABLEAU.tex = new THREE.CanvasTexture(c); TABLEAU.tex.colorSpace = THREE.SRGBColorSpace;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), new THREE.MeshBasicMaterial({ map: TABLEAU.tex })); p.position.set(LOBBY.x - 6.2, 1.9, LOBBY.z - LOBBY.h / 2 - 0.28); scene.add(p);
    const cadre = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.1), mNoir); cadre.position.set(LOBBY.x - 6.2, 1.9, LOBBY.z - LOBBY.h / 2 - 0.34); scene.add(cadre); }
  torii(LOBBY.x, LOBBY.z + LOBBY.h / 2 + 3, []);
  ombre(g);
}

// ----- la vitrine de l'accueil : ton personnage sur une estrade, devant un sanctuaire, la nuit -----
const VITRINE = { x: 0, z: -140 };
const LUNE = []; // la lune et son halo : seulement à l'accueil et dans le lobby (pas dans l'arène : ciel couvert, pas de lumière)
{
  plat(80, 80, '#1d2219', VITRINE.x, VITRINE.z, 0);
  const estrade = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.35, 32), mat('#4a3a33')); estrade.position.set(VITRINE.x, 0.17, VITRINE.z); estrade.receiveShadow = true; scene.add(estrade);
  const bord = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.06, 6, 48), new THREE.MeshLambertMaterial({ color: '#c99a2e', emissive: '#5a3c0a', emissiveIntensity: .6 })); bord.rotation.x = Math.PI / 2; bord.position.set(VITRINE.x, 0.36, VITRINE.z); scene.add(bord);
  const t = torii(VITRINE.x, VITRINE.z - 7, []); t.scale.setScalar(1.3);
  for (const [x, z] of [[-4, -3], [4, -3]]) { lanterne(VITRINE.x + x, VITRINE.z + z, []); flamme('#ffb050', 22, 10, VITRINE.x + x, 1.8, VITRINE.z + z); }
  // un halo autour de la lune
  const halo = new THREE.Mesh(new THREE.CircleGeometry(7, 32), new THREE.MeshBasicMaterial({ color: '#e04a3a', transparent: true, opacity: 0.18, fog: false, depthWrite: false })); halo.position.set(VITRINE.x + 6, 11, VITRINE.z - 30.1); scene.add(halo); LUNE.push(halo);
  cerisier(VITRINE.x - 7, VITRINE.z - 6, []); cerisier(VITRINE.x + 7.5, VITRINE.z - 5, []);
  const lune = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: '#e04a3a', fog: false })); lune.position.set(VITRINE.x + 6, 11, VITRINE.z - 30); scene.add(lune); LUNE.push(lune);
  const lumPerso = new THREE.SpotLight('#ffd9a0', 40, 14, 0.6, 0.5, 1.2); lumPerso.position.set(VITRINE.x + 2, 7, VITRINE.z + 4); lumPerso.target.position.set(VITRINE.x, 1, VITRINE.z); scene.add(lumPerso, lumPerso.target);
}

// ----- l'ambiance : des pétales de cerisier qui tombent et des lucioles (à l'accueil et dans le lobby) -----
const PETALES = [], LUCIOLES = [];
const rondLumineux = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#fff8'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
function nuee(cx, cz, nb, nbL) {
  const geo = new THREE.PlaneGeometry(0.14, 0.09);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#ffb7d0', side: THREE.DoubleSide, transparent: true, opacity: 0.9 }), nb);
  const d = []; for (let i = 0; i < nb; i++) d.push({ x: cx + (Math.random() - .5) * 22, y: Math.random() * 8, z: cz - 12 + Math.random() * 16, v: 0.5 + Math.random() * 0.6, p: Math.random() * 10, r: Math.random() * 6 });
  m.frustumCulled = false; scene.add(m); PETALES.push({ m, d, cx, cz });
  const gl = new THREE.BufferGeometry(), pos = new Float32Array(nbL * 3), dl = [];
  for (let i = 0; i < nbL; i++) dl.push({ x: cx + (Math.random() - .5) * 18, y: 0.4 + Math.random() * 2.5, z: cz + (Math.random() - .5) * 14, p: Math.random() * 10 });
  gl.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(gl, new THREE.PointsMaterial({ color: '#fff1a0', size: 0.16, map: rondLumineux, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts); LUCIOLES.push({ pts, d: dl });
}
nuee(VITRINE.x, VITRINE.z, TACTILE ? 70 : 140, TACTILE ? 20 : 40);
nuee(LOBBY.x, LOBBY.z, TACTILE ? 60 : 120, TACTILE ? 16 : 30);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function majAmbiance(dt, t) {
  for (const P of PETALES) {
    if (Math.abs(camera.position.z - P.cz) > 40) continue; // on n'anime que ceux qu'on voit
    P.d.forEach((d, i) => {
      d.y -= d.v * dt; d.x += Math.sin(t * 0.8 + d.p) * 0.4 * dt + 0.25 * dt; d.r += dt * 1.5;
      if (d.y < 0) { d.y = 7 + Math.random() * 2; d.x = P.cx + (Math.random() - .5) * 22 - 3; }
      _e.set(d.r, d.r * 0.7, d.p); _q.setFromEuler(_e); _p.set(d.x, d.y, d.z);
      const pres = _p.distanceTo(camera.position); _s.setScalar(pres < 3 ? 0 : 1); // trop près de la caméra : on le cache (sinon il paraît énorme)
      _m.compose(_p, _q, _s); P.m.setMatrixAt(i, _m);
    });
    P.m.instanceMatrix.needsUpdate = true;
  }
  for (const L of LUCIOLES) {
    const a = L.pts.geometry.attributes.position;
    L.d.forEach((d, i) => a.setXYZ(i, d.x + Math.sin(t * 0.5 + d.p) * 0.6, d.y + Math.sin(t * 0.9 + d.p * 2) * 0.3, d.z + Math.cos(t * 0.4 + d.p) * 0.6));
    a.needsUpdate = true; L.pts.material.opacity = 0.6 + Math.sin(t * 3) * 0.3;
  }
  for (const l of FLAMMES) l.intensity = l.userData.force * (0.85 + Math.sin(t * 9 + l.userData.p) * 0.08 + Math.sin(t * 23 + l.userData.p) * 0.05);
}

// ----- LA PRESSION dans l'arène : cendres qui montent, brume au sol, éclairs dans les nuages, la caméra qui tremble -----
const PRESS = { secousse: 0, prochainEclair: 6, eclair: 0 };
const cendres = (() => {
  const n = TACTILE ? 90 : 180, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), d = [];
  for (let i = 0; i < n; i++) d.push({ x: (Math.random() - .5) * 30, y: Math.random() * 8, z: (Math.random() - .5) * 30, v: 0.3 + Math.random() * 0.7, p: Math.random() * 10 });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ff6a2a', size: 0.11, map: rondLumineux, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; pts.visible = false; scene.add(pts); return { pts, d };
})();
const brume = (() => { // des nappes de brume sombre qui glissent au ras du sol
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(150,150,170,.55)'); g.addColorStop(1, 'rgba(150,150,170,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c), grp = new THREE.Group(), n = TACTILE ? 10 : 18;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.35, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set((Math.random() - .5) * MONDE.l, 0.35 + Math.random() * 0.4, (Math.random() - .5) * MONDE.h); m.userData.v = 0.4 + Math.random() * 0.6; grp.add(m); }
  grp.visible = false; scene.add(grp); return grp;
})();
function majPression(dt, t) {
  const arene = !!(moi && moi.lieu === 'arene' && partie);
  cendres.pts.visible = brume.visible = arene;
  if (!arene) return;
  const a = cendres.pts.geometry.attributes.position;
  cendres.d.forEach((d, i) => { d.y += d.v * dt; if (d.y > 9) { d.y = 0; d.x = (Math.random() - .5) * 30; d.z = (Math.random() - .5) * 30; } a.setXYZ(i, moi.x + d.x + Math.sin(t * 0.7 + d.p) * 0.8, d.y, moi.z + d.z + Math.cos(t * 0.5 + d.p) * 0.8); });
  a.needsUpdate = true;
  for (const m of brume.children) { m.position.x += m.userData.v * dt; if (m.position.x > MONDE.l / 2 + 7) m.position.x = -MONDE.l / 2 - 7; }
  // un éclair dans les nuages, puis le tonnerre fait trembler la caméra
  if (horloge > PRESS.prochainEclair) { PRESS.prochainEclair = horloge + 9 + Math.random() * 14; PRESS.eclair = 1; setTimeout(() => { PRESS.secousse = Math.max(PRESS.secousse, 0.35); }, 700 + Math.random() * 600); }
  if (PRESS.eclair > 0) {
    PRESS.eclair = Math.max(0, PRESS.eclair - dt * 2.5);
    const f = PRESS.eclair > 0.7 || (PRESS.eclair < 0.5 && PRESS.eclair > 0.35) ? 1 : 0; // deux coups de lumière
    $('eclair').style.opacity = (f * 0.35).toFixed(2); ciel.intensity = AMBIANCES.arene.ciel[2] + f * 2.2;
    if (PRESS.eclair === 0) { $('eclair').style.opacity = 0; ciel.intensity = AMBIANCES.arene.ciel[2]; }
  }
}

// =====================================================================
// L'ACCUEIL (façon Brawl Stars)
// =====================================================================
let vitrine = null; // le modèle montré sur l'estrade
function majVitrine() {
  if (vitrine) scene.remove(vitrine.g);
  vitrine = construire(profil.perso, skinDe(profil.perso));
  vitrine.g.position.set(VITRINE.x, 0.35, VITRINE.z); vitrine.g.scale.multiplyScalar(1.25); scene.add(vitrine.g);
  vitrine.arrivee = 1; prochainGeste = horloge + 4; // il saute sur l'estrade
  const P = parId(profil.perso);
  $('accueil-perso').textContent = P.nom.toUpperCase(); $('accueil-role').textContent = P.role;
}
let prochainGeste = 4;
// ----- la célébration : ton samouraï fête ta victoire ou ton nouveau rang en revenant à l'accueil -----
let aFeter = null; const CONFETTIS = [];
function feter() {
  if (!vitrine || partie) return;
  emote(vitrine, 'joie'); prochainGeste = horloge + 6;
  montrer(aFeter === 'rang' ? '🎉 Nouveau rang : ' + rangDe(honneurDe(profil.perso)).icone + ' ' + rangDe(honneurDe(profil.perso)).nom + ' !' : '🎉 Bravo pour ta victoire !', 2200);
  const geo = new THREE.PlaneGeometry(0.12, 0.08);
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: ['#f2c45a', '#ffffff', '#e0402a', '#ffb7d0'][i % 4], side: THREE.DoubleSide }));
    m.position.set(VITRINE.x, 2.5, VITRINE.z); scene.add(m);
    CONFETTIS.push({ m, vx: (Math.random() - .5) * 6, vy: 3 + Math.random() * 4, vz: (Math.random() - .5) * 4 + 1, t: 2.5 });
  }
  aFeter = null;
}
function majConfettis(dt) {
  for (let i = CONFETTIS.length - 1; i >= 0; i--) { const c = CONFETTIS[i]; c.t -= dt; c.vy -= 6 * dt; c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt; c.m.rotation.x += dt * 8; c.m.rotation.y += dt * 5; if (c.t <= 0 || c.m.position.y < 0) { scene.remove(c.m); c.m.material.dispose(); CONFETTIS.splice(i, 1); } }
}
const rayAccueil = new THREE.Raycaster(), v2 = new THREE.Vector2();
$('scene').addEventListener('pointerdown', e => { // toucher ton personnage à l'accueil : il fait son geste
  if (partie || !vitrine) return;
  v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); rayAccueil.setFromCamera(v2, camera);
  if (rayAccueil.intersectObject(vitrine.g, true).length) { geste(vitrine); prochainGeste = horloge + 8; }
});
function majProfil() {
  $('pieces').textContent = profil.pieces; $('gemmes').textContent = profil.gemmes;
  const rg = rangDe(honneurDe(profil.perso)); $('profil-rang').textContent = rg.icone + ' ' + rg.nom + (profil.serie > 1 ? ' · 🔥 ' + profil.serie : '');
  $('nb-omamori').textContent = nbOmamori(); $('b-omamori').classList.toggle('brille', nbOmamori() > 0);
  const nq = nbQuetesAReclamer() + (connexionDuJour() ? 1 : 0); $('pastille-quetes').textContent = nq; $('pastille-quetes').classList.toggle('cache', !nq);
  $('profil-nom').textContent = profil.nom || 'Samouraï'; $('avatar').textContent = (profil.nom || 'S')[0].toUpperCase();
  $('avatar').style.background = parId(profil.perso).couleur;
}
function ouvrir(id) { $(id).classList.remove('cache'); const f = $(id).querySelector('input,button:not(.fermer)'); if (f && !TACTILE) setTimeout(() => f.focus(), 50); }
function fermer(id) { $(id).classList.add('cache'); }
for (const b of document.querySelectorAll('[data-fermer]')) b.onclick = () => b.closest('.fenetre').classList.add('cache');
for (const f of document.querySelectorAll('.fenetre')) f.addEventListener('pointerdown', e => { if (e.target === f) f.classList.add('cache'); });
addEventListener('keydown', e => { if (e.key === 'Escape') for (const f of document.querySelectorAll('.fenetre:not(.cache)')) f.classList.add('cache'); });

// ----- les quêtes du jour et la récompense de connexion -----
function dessinerQuetes() {
  const z = $('liste-quetes'); z.textContent = '';
  for (const q of quetesDuJour()) {
    const finie = q.fait >= q.but, d = el('div', 'quete' + (q.reclamee ? ' reclamee' : finie ? ' finie' : ''));
    d.append(el('b', null, q.texte), el('small', null, Math.min(q.fait, q.but) + ' / ' + q.but + ' · ' + q.prime + ' ¥'));
    const i = el('i'), s = el('s'); s.style.width = Math.min(100, q.fait / q.but * 100) + '%'; i.appendChild(s); d.appendChild(i);
    const b = el('button', 'btn' + (finie && !q.reclamee ? '' : ' second'), q.reclamee ? '✔' : finie ? 'Réclamer' : '…'); b.disabled = !finie || q.reclamee;
    b.onclick = () => { const g = reclamerQuete(q.id); if (g) montrer('+' + g + ' ¥ !', 1400); majProfil(); dessinerQuetes(); };
    d.appendChild(b); z.appendChild(d);
  }
  const zs = $('liste-semaine'); zs.textContent = '';
  for (const q of quetesDeLaSemaine()) {
    const finie = q.fait >= q.but, d = el('div', 'quete' + (q.reclamee ? ' reclamee' : finie ? ' finie' : ''));
    d.append(el('b', null, q.texte), el('small', null, Math.min(q.fait, q.but) + ' / ' + q.but + ' · ' + q.prime + ' ¥ + 🧧'));
    const i = el('i'), s2 = el('s'); s2.style.width = Math.min(100, q.fait / q.but * 100) + '%'; i.appendChild(s2); d.appendChild(i);
    const b = el('button', 'btn' + (finie && !q.reclamee ? '' : ' second'), q.reclamee ? '✔' : finie ? 'Réclamer' : '…'); b.disabled = !finie || q.reclamee;
    b.onclick = () => { const m = reclamerSemaine(q.id); if (m) { montrer('+' + m.prime + ' ¥ et un 🧧 Omamori !', 1600); proposerOmamori(); } majProfil(); dessinerQuetes(); };
    d.appendChild(b); zs.appendChild(d);
  }
  const D = defiDuWeekEnd(), zd = $('defi-we'); zd.textContent = '';
  if (D) { const d = el('div', 'defi'); d.append(el('b', null, D.icone + ' Défi du week-end : ' + D.nom), el('p', null, D.texte), el('small', null, profil.defiGagne === D.cle ? '✔ Tu as déjà gagné ton 🧧 Omamori ce week-end' : 'Gagne une partie pendant le défi : +1 🧧 Omamori')); d.querySelector('p').style.margin = '4px 0'; zd.appendChild(d); }
  else zd.appendChild(el('p', 'note', '🗓 Le samedi et le dimanche : un défi spécial qui change les règles (et un 🧧 Omamori à gagner).'));
  const cal = $('calendrier'); cal.textContent = '';
  const aRecl = connexionDuJour(), fait = profil.connexion ? profil.connexion.jour : 0;
  for (let j = 1; j <= 7; j++) {
    const prochain = aRecl || 0, d = el('div', j === prochain ? 'aujourdhui' : (!aRecl && j <= fait) || (aRecl && j < aRecl) ? 'pris' : '');
    d.append(el('b', null, 'J' + j), document.createTextNode(CADEAUX[j - 1] + ' ¥' + (OMAMORI_JOURS.includes(j) ? ' 🧧' : '') + (j === 7 ? ' 💎5' : ''))); cal.appendChild(d);
  }
  $('b-connexion').disabled = !aRecl; $('b-connexion').textContent = aRecl ? 'Réclamer ' + CADEAUX[aRecl - 1] + ' ¥ (jour ' + aRecl + ')' : '✔ Déjà réclamé aujourd’hui';
}
$('b-connexion').onclick = () => { const avant = nbOmamori(), g = reclamerConnexion(); if (g) montrer('🎁 +' + g + ' ¥ !', 1600); majProfil(); dessinerQuetes(); if (nbOmamori() > avant) proposerOmamori(); };
$('b-quetes').onclick = () => { dessinerQuetes(); ouvrir('f-quetes'); };
let connexionApres = false;
setTimeout(() => {
  if (location.hash) return;
  if (profil.vuVersion !== VERSION) { profil.vuVersion = VERSION; sauver(); $('b-nouveautes').click(); connexionApres = !!connexionDuJour(); return; } // une mise à jour : les nouveautés d'abord
  if (connexionDuJour()) { dessinerQuetes(); ouvrir('f-quetes'); } // en arrivant : la récompense du jour
}, 900);
new MutationObserver(() => { if (connexionApres && $('f-nouveautes').classList.contains('cache')) { connexionApres = false; dessinerQuetes(); ouvrir('f-quetes'); } }).observe($('f-nouveautes'), { attributes: true, attributeFilter: ['class'] });

// ----- les réglages -----
function dessinerReglages() {
  for (const b of $('r-qualite').children) b.setAttribute('aria-pressed', b.dataset.v === R.qualite);
  $('r-sensi').value = R.sensi; $('r-sensi-v').textContent = '×' + (+R.sensi).toFixed(1);
  $('r-inverser').checked = R.inverser; $('r-vibrations').checked = R.vibrations; $('r-fps').checked = R.fps; $('r-noms').checked = R.noms; $('r-horreur').checked = R.horreur;
  $('fps').classList.toggle('cache', !R.fps);
}
for (const b of $('r-qualite').children) b.onclick = () => { R.qualite = b.dataset.v; sauverR(); appliquerQualite(); dessinerReglages(); };
$('r-sensi').oninput = () => { R.sensi = +$('r-sensi').value; sauverR(); dessinerReglages(); };
for (const [id, k] of [['r-inverser', 'inverser'], ['r-vibrations', 'vibrations'], ['r-fps', 'fps'], ['r-noms', 'noms'], ['r-horreur', 'horreur']]) $(id).onchange = () => { R[k] = $(id).checked; sauverR(); dessinerReglages(); };
$('r-defaut').onclick = () => { R = { ...REGLAGES_BASE, qualite: TACTILE ? 'moyenne' : 'haute' }; sauverR(); appliquerQualite(); dessinerReglages(); };
// les touches : on clique sur une touche, puis on appuie sur la nouvelle
let enAttenteTouche = null;
function dessinerTouches() {
  const box = $('r-touches'); if (!box) return; box.innerHTML = '';
  for (const [id, nom] of ACTIONS) {
    const l = document.createElement('div'); l.className = 'touche-ligne';
    const s = document.createElement('span'); s.textContent = nom;
    const b = document.createElement('button'); b.className = 'touche' + (enAttenteTouche === id ? ' attend' : '');
    b.textContent = enAttenteTouche === id ? 'Appuie sur une touche…' : nomTouche(T[id]);
    b.onclick = () => { enAttenteTouche = enAttenteTouche === id ? null : id; dessinerTouches(); };
    l.append(s, b); box.appendChild(l);
  }
}
addEventListener('keydown', e => {
  if (!enAttenteTouche) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.code !== 'Escape') { // Échap : on annule
    const ancien = T[enAttenteTouche], autre = actionDe(e.code);
    if (autre && autre !== enAttenteTouche) T[autre] = ancien; // si la touche servait déjà : on échange les deux
    T[enAttenteTouche] = e.code; sauverT(); majAides();
  }
  enAttenteTouche = null; dessinerTouches();
}, true);
$('r-touches-defaut').onclick = () => { T = { ...TOUCHES_BASE }; enAttenteTouche = null; sauverT(); dessinerTouches(); majAides(); };
function majAides() {
  const n = nomTouche;
  $('aide-pc').textContent = `${n(T.avancer)}${n(T.gauche)}${n(T.reculer)}${n(T.droite)} : bouger · ${n(T.camGauche)} ${n(T.camDroite)} ${n(T.camHaut)} ${n(T.camBas)} : caméra · ${n(T.attaque)} ou le bouton ⚔ : frapper (maintiens pour enchaîner, essaie le mannequin !) · ${n(T.esquive)} : esquive · ${n(T.emotes)} : emotes · ${n(T.messages)} : messages · molette : zoom · touches réglables dans ⚙️`;
  for (const k of document.querySelectorAll('.kbd-super')) k.textContent = n(T.super);
  if (typeof C !== 'undefined') $('combat-aide').textContent = C.role === 'boss' ? `Clique sur tes attaques (en bas à droite) ou : ${n(T.attaque)} massue ×3 · ${n(T.esquive)} bond · ${n(T.super)} charge · ${n(T.rugir)} rugir · ${n(T.onde)} onde · phase 2 : ${n(T.pluie)} rochers, ${n(T.rayon)} rayon` : `${n(T.attaque)} : frapper (3 coups d’affilée = estoc) · ${n(T.esquive)} : esquive (invincible un instant) · ${n(T.super)} : super (jauge pleine)`;
  if (typeof construireBarre === 'function' && $('capacites').children.length) for (const b of $('capacites').children) { const k = b.querySelector('.capa-touche'); if (k) k.textContent = n(T[b.dataset.id]); }
}
const ouvrirReglages = () => { if (document.pointerLockElement) document.exitPointerLock(); dessinerReglages(); enAttenteTouche = null; dessinerTouches(); ouvrir('f-reglages'); };
$('b-reglages').onclick = ouvrirReglages; $('b-reglages2').onclick = ouvrirReglages;

// ----- les nouveautés -----
const NOUVEAUTES = [
  { titre: 'Nouveau style et touches réglables', date: '29 novembre', points: ['Une interface toute neuve : boutons en relief, fenêtres en laque et or, icônes peintes', 'Les vraies armes 3D : le katana du Ronin et le kanabō clouté de l’Oni', 'Tourne la caméra avec les flèches du clavier (plus besoin de la souris)', 'Change toutes tes touches dans ⚙️ Réglages → Les touches', 'La musique est retirée, en attendant de vraies musiques', 'Un filtre « jeu d’horreur » : grain de film, bords sombres, couleurs ternies, l’image qui tremble quand on est touché (se coupe dans ⚙️)'] },
  { titre: 'Le vrai combat', date: '29 novembre', points: ['Les boutons d’attaque à l’écran : la souris sert à cliquer dessus (plus à tourner la caméra)', 'Le Ronin enchaîne 3 coups : coup, revers, puis un estoc qui avance et fait mal', 'L’esquive 💨 : une ruée rapide, invincible un instant', 'L’Oni a 7 attaques : massue ×3, charge, rugissement, bond sur le plus proche, onde de choc, et en phase 2 : pluie de rochers et rayon de feu', 'Une zone rouge se remplit au sol avant chaque coup de l’Oni : c’est le moment d’esquiver', 'PHASE 2 : à la moitié de sa vie, l’Oni entre en rage (plus grand, plus rapide, plus fort)', 'Relève tes amis à terre : reste près d’eux 4 s (cercle vert), mais attention, pendant ce temps tu prends 2× plus de dégâts', 'L’Oni est entouré de magie noire : fumée, braises, cercle de runes, et des éclats sombres à chaque coup (tout devient rouge sang en phase 2)'] },
  { titre: 'Un accueil vivant', date: '29 novembre', points: ['Ton profil complet (touche ton nom) avec tes stats et tes succès 🏅', 'Les 🧧 Omamori : des récompenses qu’on ouvre dès qu’on les gagne (on ne les achète jamais)', 'Les quêtes de la semaine et le défi du week-end', 'Le ciel de l’accueil suit l’heure réelle', 'Ton samouraï fête tes victoires', 'Gagner donne de l’honneur ; les yens et les Omamori viennent des quêtes, de la connexion, des rangs et des succès'] },
  { titre: 'Le vrai combat contre l’Oni', date: '29 novembre', points: ['Un joueur devient l’Oni géant (👹 « Je veux être l’Oni » dans le lobby), les autres l’affrontent pendant 3 minutes', 'Le samouraï de base, son attaque, son super et son arbre de stats', 'Les rangs (Ashigaru → Shōgun), la série de victoires 🔥, la récompense de connexion et les quêtes du jour', 'Les yens (¥) : à dépenser dans l’arbre de stats', 'L’histoire de la Lune Rouge', 'Les samouraïs ne peuvent pas se blesser entre eux'] },
  { titre: 'Sous pression', date: '29 novembre', points: ['Dans l’arène : bords sombres qui battent, cendres rouges qui montent, brume au sol', 'Des éclairs dans les nuages, et le tonnerre qui fait trembler la caméra', 'Quand tu as peu de vie : ton cœur bat et les couleurs s’éteignent', 'Quand on te touche : l’écran rougit et tremble'] },
  { titre: 'Le lobby se fait beau', date: '29 novembre', points: ['Pétales de cerisier, lucioles et lanternes qui vacillent', 'Chaque samouraï a son geste (touche-le à l’accueil, ou 🙌 Geste dans le lobby)', 'Une arène sombre sous un ciel couvert', 'Les réglages ⚙️ et le bouton 📨 Inviter'] },
  { titre: 'L’accueil et les personnages', date: '29 novembre', points: ['L’écran d’accueil, la boutique et les 5 samouraïs (le Ronin est offert à tous)', 'Le choix du personnage dans le lobby', 'La caméra derrière ton samouraï'] },
  { titre: 'Le premier test multijoueur', date: '29 novembre', points: ['Jusqu’à 10 joueurs, sans compte', 'Le petit lobby du dojo'] },
];
$('b-nouveautes').onclick = () => {
  const z = $('liste-nouveautes'); z.textContent = '';
  for (const n of NOUVEAUTES) { const d = el('div', 'nouv'); d.append(el('b', null, n.titre), el('small', null, n.date)); const ul = el('ul'); for (const p of n.points) ul.appendChild(el('li', null, p)); d.appendChild(ul); z.appendChild(d); }
  ouvrir('f-nouveautes');
};

// ----- inviter des amis (WhatsApp…) : le lien ouvre directement la partie -----
async function inviter() {
  const code = partie ? partie.code : '';
  const url = location.origin + location.pathname + (code ? '#rejoindre-' + code : '');
  const texte = code ? `Viens jouer à Samouraïs avec moi ! Code de la partie : ${code.toUpperCase()}` : 'Viens jouer à Samouraïs avec moi !';
  try { if (navigator.share) { await navigator.share({ title: 'Samouraïs', text: texte, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(texte + ' ' + url); montrer('Lien copié ! Colle-le dans WhatsApp 📨', 2200); } catch (e) { montrer('Le lien : ' + url, 5000); }
}
$('b-inviter').onclick = inviter; $('b-inviter2').onclick = inviter;
// arriver avec un lien d'invitation : la fenêtre Jouer s'ouvre avec le code déjà écrit
{ const m = location.hash.match(/^#rejoindre-([a-z0-9]{2,8})$/i); if (m) { $('code').value = m[1].toUpperCase(); setTimeout(() => { ouvrir('f-jouer'); dire('Ton ami t’invite ! Écris ton nom, puis « Rejoindre ».'); }, 300); history.replaceState(null, '', location.pathname); } }

// ----- le profil -----
function dessinerProfil() {
  const S = stats(), P = parId(profil.perso), h = honneurDe(profil.perso), rg = rangDe(h), sv = rangSuivant(h);
  $('pf-avatar').textContent = (profil.nom || 'S')[0].toUpperCase(); $('pf-avatar').style.background = P.couleur; $('pf-nom').value = profil.nom;
  $('pf-rang').textContent = `${rg.icone} ${rg.nom} · ${h} honneur` + (sv ? ` · encore ${sv.min - h} pour ${sv.icone} ${sv.nom}` : ' · rang maximum !');
  const z = $('pf-stats'); z.textContent = '';
  const taux = S.parties ? Math.round(S.victoires / S.parties * 100) + ' %' : '–';
  for (const [v, t] of [[S.parties, 'Parties'], [S.victoires, 'Victoires'], [S.defaites, 'Défaites'], [taux, 'Victoires (%)'], [(profil.serie || 0) + ' 🔥', 'Série actuelle'], [S.meilleureSerie + ' 🔥', 'Meilleure série'], [S.oniParties, 'Fois l’Oni'], [S.oniVictoires, 'Victoires en Oni'], [S.degats, 'Dégâts à l’Oni'], [S.kos, 'Fois à terre']]) { const d = el('div'); d.append(el('b', null, String(v)), el('small', null, t)); z.appendChild(d); }
  const zs = $('pf-succes'); zs.textContent = ''; let n = 0;
  for (const A of SUCCES) { const ok = !!profil.succes[A.id]; if (ok) n++; const d = el('div', ok ? 'ok' : ''); d.append(el('b', null, (ok ? '🏅 ' : '🔒 ') + A.nom), el('small', null, A.texte + ' · ' + (A.omamori ? A.omamori + ' 🧧' : A.yens + ' ¥'))); zs.appendChild(d); }
  $('pf-nb-succes').textContent = n + ' / ' + SUCCES.length;
}
$('pf-nom').addEventListener('input', () => { profil.nom = $('pf-nom').value.trim().slice(0, 14); $('nom').value = profil.nom; sauver(); majProfil(); $('pf-avatar').textContent = (profil.nom || 'S')[0].toUpperCase(); });
$('b-profil').onclick = () => { dessinerProfil(); ouvrir('f-profil'); };

// ----- les Omamori -----
let omRarete = 0, omSecousses = 0;
function dessinerOmamori(reset) {
  if (reset) { omRarete = 0; omSecousses = 0; }
  const n = nbOmamori(), R0 = RARETES[omRarete];
  $('om-dessin').style.setProperty('--cor', R0.couleur);
  $('om-dessin').style.visibility = n ? 'visible' : 'hidden';
  $('om-etat').textContent = n ? R0.nom + (omSecousses < 3 ? ' · secoue-le encore ' + (3 - omSecousses) + ' fois' : ' · prêt à ouvrir !') : 'Tu n’as pas d’Omamori. Fais tes quêtes de la semaine !';
  $('om-action').disabled = !n; $('om-action').textContent = omSecousses < 3 ? '🫨 Secouer' : '🧧 Ouvrir';
  const c = $('om-chances'); c.textContent = '';
  for (const R1 of RARETES) { const t = el('table', 'chances'); const cap = el('caption', null, R1.nom); cap.style.cssText = 'text-align:left;font-weight:800;margin-top:8px;color:' + R1.couleur; t.appendChild(cap); for (const g of CONTENU[R1.id]) { const tr = el('tr'); tr.append(el('td', null, texteGain(g)), el('td', null, Math.round(g.p * 100) + ' %')); t.appendChild(tr); } c.appendChild(t); }
  c.appendChild(el('p', 'note', 'Chaque secousse : 35 % de chances de passer de blanche à rouge, puis 20 % de passer de rouge à dorée.'));
}
$('om-action').onclick = () => {
  if (!nbOmamori()) return;
  const d = $('om-dessin');
  if (omSecousses < 3) {
    omSecousses++; const av = omRarete; omRarete = secouer(omRarete);
    d.classList.remove('secoue'); void d.offsetWidth; d.classList.add('secoue');
    if (omRarete > av) montrer('✨ La cordelette devient ' + (omRarete === 1 ? 'ROUGE' : 'DORÉE') + ' !', 1300);
    if (R.vibrations && navigator.vibrate) try { navigator.vibrate(omRarete > av ? [40, 40, 80] : 30); } catch (e) {}
    dessinerOmamori(); return;
  }
  const g = ouvrirOmamori(omRarete);
  if (g) montrer('🧧 ' + texteGain(g) + ' !', 2600);
  majProfil(); dessinerOmamori(true); ouvrirSuivant();
};
$('b-omamori').onclick = () => { dessinerOmamori(true); ouvrir('f-omamori'); };
// (29/11) comme une vraie récompense : dès qu'on gagne un Omamori, la fenêtre s'ouvre pour l'ouvrir tout de suite
function proposerOmamori() { if (nbOmamori() > 0) setTimeout(() => { dessinerOmamori(true); ouvrir('f-omamori'); }, 400); }
// après l'ouverture, s'il en reste, on enchaîne ; sinon la fenêtre se ferme
const ouvrirSuivant = () => { if (!nbOmamori()) setTimeout(() => fermer('f-omamori'), 1800); };
$('jouer').onclick = () => ouvrir('f-jouer');
$('b-persos').onclick = () => { persoVu = profil.perso; dessinerPersos(); ouvrir('f-persos'); };
$('b-boutique').onclick = () => { dessinerBoutique(); ouvrir('f-boutique'); };
$('nom').value = profil.nom;
$('nom').addEventListener('input', () => { profil.nom = $('nom').value.trim().slice(0, 14); sauver(); majProfil(); });

// ----- l'écran des personnages -----
let persoVu = profil.perso;
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
function dessinerPersos() {
  const zone = $('cartes-persos'); zone.textContent = ''; zone.classList.toggle('cache', PERSOS.length < 2);
  for (const P of PERSOS) {
    const b = el('button', 'carte'); b.setAttribute('aria-pressed', P.id === persoVu);
    const pa = el('div', 'pastille', profil.debloques[P.id] ? P.nom[0] : '🔒'); pa.style.background = P.couleur;
    b.append(pa, el('b', null, P.nom), el('small', null, profil.debloques[P.id] ? (P.id === profil.perso ? '✔ choisi' : P.role) : '🔒 ' + PRIX_PERSO[P.id] + ' ¥'));
    b.onclick = () => { persoVu = P.id; dessinerPersos(); };
    zone.appendChild(b);
  }
  const P = parId(persoVu), f = $('fiche-perso'); f.textContent = '';
  const g = el('div'); g.append(el('h3', null, P.nom), el('p', null, P.texte));
  const dl = el('dl'); dl.append(el('dt', null, '⚔ Attaque'), el('dd', null, P.attaque), el('dt', null, '✨ Super'), el('dd', null, P.superp)); g.appendChild(dl);
  const d = el('div');
  { const h = honneurDe(P.id), rg = rangDe(h), sv = rangSuivant(h);
    const l = el('div', 'rang-ligne', rg.icone + ' ' + rg.nom + ' · ' + h + ' honneur'); d.appendChild(l);
    const r = el('div', 'barre'); r.append(el('span', null, sv ? '→ ' + sv.nom : 'Rang max')); const i = el('i'), s2 = el('s'); s2.style.width = (sv ? (h - rg.min) / (sv.min - rg.min) * 100 : 100) + '%'; i.appendChild(s2); r.appendChild(i); d.appendChild(r); }
  for (const [k, n] of [['vie', 'Vie'], ['degats', 'Dégâts'], ['vitesse', 'Vitesse'], ['portee', 'Portée']]) { const r = el('div', 'barre'); r.append(el('span', null, n)); const i = el('i'), s = el('s'); s.style.width = (P.stats[k] / 4 * 100) + '%'; i.appendChild(s); r.appendChild(i); d.appendChild(r); }
  if (profil.debloques[P.id]) {
    if (PERSOS.length > 1) {
      const choisir = el('button', 'btn grand', P.id === profil.perso ? '✔ C’est ton personnage' : 'Choisir ' + P.nom);
      choisir.disabled = P.id === profil.perso;
      choisir.onclick = () => { profil.perso = P.id; sauver(); majVitrine(); majProfil(); dessinerPersos(); };
      d.appendChild(choisir);
    }
    // l'arbre de stats
    const arbre = el('div', 'arbre'); arbre.appendChild(el('p', 'arbre-titre', '🌳 Arbre de stats · ' + profil.pieces + ' ¥'));
    for (const B of ARBRE) {
      const n = niveauArbre(P.id, B.id), col = el('div', 'branche');
      col.append(el('b', null, B.icone + ' ' + B.nom), el('small', null, B.texte));
      const pts = el('div', 'niveaux'); for (let k = 0; k < PRIX_NIVEAU.length; k++) pts.appendChild(el('span', k < n ? 'pris' : ''));
      col.appendChild(pts);
      const bt = el('button', 'btn' + (n >= PRIX_NIVEAU.length ? ' second' : ''), n >= PRIX_NIVEAU.length ? 'Max' : 'Niveau ' + (n + 1) + ' · ' + PRIX_NIVEAU[n] + ' ¥');
      bt.disabled = n >= PRIX_NIVEAU.length;
      bt.onclick = () => { const r = ameliorer(P.id, B.id); if (r === 'pas_assez') montrer('Pas assez de yens ¥ : joue, fais tes quêtes !', 1600); else if (r === 'ok') montrer(B.icone + ' ' + B.nom + ' niveau ' + (n + 1) + ' !', 1300); majProfil(); dessinerPersos(); };
      col.appendChild(bt);
      if (profil.parchemins > 0 && n < PRIX_NIVEAU.length) { const bp = el('button', 'btn second', '📜 Parchemin (' + profil.parchemins + ')'); bp.title = 'Un niveau gratuit'; bp.onclick = () => { if (utiliserParchemin(P.id, B.id) === 'ok') montrer('📜 ' + B.nom + ' niveau ' + (n + 1) + ' gratuit !', 1400); majProfil(); dessinerPersos(); }; col.appendChild(bp); }
      arbre.appendChild(col);
    }
    d.appendChild(arbre);
    // (29/11) pas de skins pour l'instant : ils reviendront plus tard (le code est gardé dans persos.js)
  } else {
    const deb = el('button', 'btn grand', `🔒 Débloquer pour ${PRIX_PERSO[P.id]} ¥`);
    deb.onclick = () => { const r = debloquer(P.id, PRIX_PERSO[P.id]); if (r === 'pas_assez') montrer('Pas assez de yens ¥', 1500); majProfil(); dessinerPersos(); };
    d.appendChild(deb);
  }
  f.append(g, d);
}

// ----- la boutique -----
function dessinerBoutique() {
  const zone = $('offres'); zone.textContent = '';
  for (const P of PERSOS) {
    if (profil.debloques[P.id]) continue;
    const o = el('div', 'offre'); const a = el('div', 'apercu', P.nom[0]); a.style.background = P.couleur; a.style.color = '#1a1208'; a.style.fontWeight = '900';
    const b = el('button', 'btn', `Débloquer · ${PRIX_PERSO[P.id]} ¥`);
    b.onclick = () => { const r = debloquer(P.id, PRIX_PERSO[P.id]); if (r === 'pas_assez') montrer('Pas assez de yens ¥', 1500); majProfil(); dessinerBoutique(); };
    o.append(a, el('b', null, 'Personnage : ' + P.nom), el('small', null, P.role), b); zone.appendChild(o);
  }
  if (!zone.children.length) zone.appendChild(el('p', null, 'Bientôt : de nouveaux samouraïs et des objets. En attendant, utilise tes yens dans l’arbre de stats de ton samouraï (⚔️).'));
}

// ----- jouer : créer ou rejoindre -----
const dire = t => { $('statut').textContent = t; };
const ERREURS = { hote_introuvable: 'Aucune partie avec ce code. Vérifie le code (et que ton ami est bien dans la partie).', partie_pleine: 'Cette partie est pleine (10 joueurs).', peerjs_absent: 'Pas d’internet ? Le jeu n’a pas pu se charger.', delai: 'La connexion met trop de temps. Vérifie internet et réessaie.', network: 'Problème de réseau. Réessaie dans un instant.', 'server-error': 'Le serveur de contact ne répond pas. Réessaie dans un instant.' };
const texteErreur = e => ERREURS[e && e.message] || ERREURS[e && e.type] || ('Erreur : ' + (e && (e.type || e.message) || 'inconnue'));
const infos = () => ({ nom: profil.nom || 'Samouraï', couleur: parId(profil.perso).couleur });
function boutons(actifs) { $('creer').disabled = $('rejoindre').disabled = !actifs; }
$('creer').onclick = async () => {
  boutons(false); dire('Création de la partie…');
  try { lancer(await Multi.creerPartie('samourai', infos())); } catch (e) { dire(texteErreur(e)); boutons(true); }
};
$('rejoindre').onclick = async () => {
  const code = $('code').value.trim(); if (code.length < 2) { dire('Écris le code de ton ami.'); $('code').focus(); return; }
  boutons(false); dire('Connexion à la partie ' + code.toUpperCase() + '…');
  try { lancer(await Multi.rejoindrePartie('samourai', code, infos())); } catch (e) { dire(texteErreur(e)); boutons(true); }
};
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('rejoindre').click(); });

// =====================================================================
// LA PARTIE (lobby puis arène)
// =====================================================================
let partie = null, moi = null, monSam = null;
const autres = new Map(); // id -> { sam, div, px, pz, pe, sk }
let phase = 'lobby', pret = false, dernierCoup = 0, rougir = 0;

function placeDepart(lieu) {
  if (lieu === 'lobby') return { x: LOBBY.x + (Math.random() - .5) * (LOBBY.l - 4), z: LOBBY.z + 1 + Math.random() * 3.5 };
  for (let i = 0; i < 40; i++) { const x = (Math.random() - .5) * (MONDE.l - 8), z = 6 + Math.random() * 10; if (!OBST.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1)) return { x, z }; }
  return { x: 0, z: 6 };
}
function etiquette(nom) { const d = el('div', 'nom'); const i = el('i'); i.appendChild(el('s')); d.append(el('span', null, nom), i); $('noms').appendChild(d); return d; }
function changerMonModele() {
  const garde = monSam && monSam.div;
  if (monSam) scene.remove(monSam.g);
  monSam = construire(moi.pe, moi.sk); monSam.div = garde || etiquette((profil.nom || 'Samouraï') + ' (toi)'); scene.add(monSam.g);
}

function lancer(p) {
  partie = p; phase = 'lobby'; pret = false;
  const d = placeDepart('lobby');
  moi = { x: d.x, z: d.z, a: Math.PI, pv: PV_MAX, lieu: 'lobby', pe: profil.perso, sk: skinDe(profil.perso), ko: false, role: 'combattant' };
  C.enCours = false; C.veutBoss = false; $('b-veut-boss').setAttribute('aria-pressed', 'false');
  changerMonModele();
  cam.yaw = 0; cam.pitch = 0.3; camSauter = true;
  fermer('f-jouer'); $('accueil').classList.add('cache'); $('hud').classList.remove('cache'); $('aide').classList.remove('cache');
  document.body.classList.add('en-jeu'); ambiance('nuit'); if (vitrine) vitrine.g.visible = false;
  $('code-affiche').textContent = p.code.toUpperCase();
  p.quandJoueurs(majJoueurs);
  p.quand('att', (d, j) => { if (!j.estMoi) jouerAttaque(d, j.id, false); });
  p.quand('oni', (d, j) => { if (!j.estMoi && j.id === C.boss) jouerAttaqueOni(d, false); });
  p.quand('debut', (d, j) => { if (j.estHote && !j.estMoi) commencer(d); });
  p.quand('fin', (d, j) => { if (j.estHote && !j.estMoi && d && (d.gagnant === 'oni' || d.gagnant === 'samourais')) finCombat(d); });
  p.quand('geste', (d, j) => { if (j.estMoi) return; const o = autres.get(j.id); if (o && o.sam) geste(o.sam); });
  p.quand('emote', (d, j) => { if (j.estMoi) return; const o = autres.get(j.id); if (o && o.sam && typeof d === 'string') emote(o.sam, d); });
  p.quand('msg', (d, j) => { if (j.estMoi || !Number.isInteger(d) || !MESSAGES[d]) return; const o = autres.get(j.id); if (o) bulle(o.div, MESSAGES[d]); });
  p.quand('gong', (d, j) => { if (j.estHote && !j.estMoi) frapperGong(); });
  p.quand('mannequin', (d, j) => { if (!j.estMoi && moi.lieu === 'lobby' && isFinite(d)) { MANNEQUIN.t = 1; fxChiffre(MANNEQUIN.x, 2.6, MANNEQUIN.z, '-' + Math.round(clamp(d, 0, 999)), '#ffffff'); } });
  p.quand('phase', (d, j) => { if (j.estHote && d === 'lobby') { quitterCombat(); aller('lobby'); } });
  p.quandFin(raison => finir(raison === 'hote_parti' ? 'Celui qui a créé la partie est parti : la partie est finie.' : raison === 'partie_pleine' ? 'La partie est pleine (10 joueurs).' : 'La connexion a été coupée.'));
  boutons(true); dire('');
  dessinerChoixPerso(); majSalon();
  montrer(p.estHote() ? 'Partie créée ! Donne le code <b>' + p.code.toUpperCase() + '</b> à tes amis.<br>Choisis ton personnage, puis ▶ Lancer la partie.' : 'Bienvenue dans le lobby ! Choisis ton personnage : l’hôte lance la partie.', 4000);
  envoyer();
}
function finir(texte) {
  if (C.enCours) quitterCombat();
  partie = null;
  for (const o of autres.values()) { scene.remove(o.sam.g); o.div.remove(); } autres.clear();
  if (monSam) { scene.remove(monSam.g); monSam.div.remove(); monSam = null; }
  $('accueil').classList.remove('cache'); $('hud').classList.add('cache'); $('aide').classList.add('cache'); $('salon').classList.add('cache');
  document.body.classList.remove('en-jeu', 'arene', 'danger'); $('eclair').style.opacity = 0; ambiance(heureAmbiance()); if (vitrine) vitrine.g.visible = true;
  if (aFeter) setTimeout(feter, 700);
  setTimeout(proposerOmamori, aFeter ? 3000 : 600);
  if (document.pointerLockElement) document.exitPointerLock();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (texte) { ouvrir('f-jouer'); dire(texte); }
}
$('quitter').onclick = async () => { const p = partie; finir('Tu as quitté la partie.'); if (p) await p.quitter(); };
$('plein').onclick = () => { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); };

let tMsg = null;
function montrer(html, ms) { const m = $('message'); m.innerHTML = html; m.classList.remove('cache'); clearTimeout(tMsg); tMsg = setTimeout(() => m.classList.add('cache'), ms || 2500); }

// ----- le lobby : choisir son personnage, prêt, lancer -----
function dessinerChoixPerso() {
  const z = $('choix-perso'); z.textContent = ''; z.classList.toggle('vide', PERSOS.length < 2);
  for (const P of PERSOS) {
    if (!profil.debloques[P.id]) continue;
    const b = el('button'); const u = el('u'); u.style.background = P.couleur; b.append(u, document.createTextNode(P.nom));
    b.setAttribute('aria-pressed', moi.pe === P.id);
    b.onclick = () => { if (moi.lieu !== 'lobby') return; moi.pe = P.id; moi.sk = skinDe(P.id); profil.perso = P.id; sauver(); changerMonModele(); dessinerChoixPerso(); envoyer(); majVitrine(); majProfil(); };
    z.appendChild(b);
  }
}
function estPret(j) { const e = partie && partie.etatLisse(j.id); return !!(e && e.pr); }
function majSalon() {
  if (!partie) return;
  const hote = partie.estHote(), js = partie.joueurs(), enLobby = moi.lieu === 'lobby';
  $('salon').classList.toggle('cache', !enLobby && !hote);
  $('choix-perso').classList.toggle('cache', !enLobby); $('b-veut-boss').classList.toggle('cache', !enLobby); $('b-geste').classList.toggle('cache', !enLobby);
  $('pret').classList.toggle('cache', !enLobby); $('pret').setAttribute('aria-pressed', pret); $('pret').textContent = pret ? '✅ Prêt' : '✋ Prêt';
  $('lancer').classList.toggle('cache', !(hote && enLobby)); $('retour').classList.toggle('cache', !(hote && !enLobby));
  const nPrets = js.filter(j => j.estMoi ? pret : estPret(j)).length;
  $('salon-txt').textContent = enLobby ? `🏯 Lobby · ${nPrets}/${js.length} prêt(s)` + (hote ? '' : ' · l’hôte lance') : '⚔ Combat en cours';
}
$('pret').onclick = () => { pret = !pret; majSalon(); envoyer(); };
let dernierGeste = 0;
function faireGeste() { if (!partie || !monSam || horloge - dernierGeste < 1.5) return; dernierGeste = horloge; geste(monSam); partie.envoyer('geste', 1); }
// ----- les emotes (communes à tous) et le geste de ton samouraï -----
function dessinerEmotes() {
  const z = $('menu-emotes'); z.textContent = '';
  const ajouter = (txt, f) => { const b = el('button', null, txt); b.onclick = () => { f(); z.classList.add('cache'); }; z.appendChild(b); };
  ajouter('✨ Mon geste', faireGeste);
  for (const E of emotesPossedees()) ajouter(E.icone + ' ' + E.nom, () => faireEmote(E.id));
}
function faireEmote(id) { if (!partie || !monSam || monSam.oni || horloge - dernierGeste < 1.5) return; dernierGeste = horloge; emote(monSam, id); partie.envoyer('emote', id); }
$('b-geste').onclick = () => { $('menu-msg').classList.add('cache'); dessinerEmotes(); $('menu-emotes').classList.toggle('cache'); };
// ----- les messages rapides -----
const MESSAGES = ['GG !', 'On y va !', 'Aidez-moi !', 'Je suis prêt', 'Bien joué !', 'Attention à l’Oni !', 'Merci !', '😂'];
{ const z = $('menu-msg'); MESSAGES.forEach((m, i) => { const b = el('button', null, m); b.onclick = () => { envoyerMessage(i); z.classList.add('cache'); }; z.appendChild(b); }); }
$('b-msg').onclick = () => { $('menu-emotes').classList.add('cache'); $('menu-msg').classList.toggle('cache'); };
let dernierMsg = 0;
function envoyerMessage(i) { if (!partie || horloge - dernierMsg < 1.2) return; dernierMsg = horloge; partie.envoyer('msg', i); bulle(monSam && monSam.div, MESSAGES[i]); }
function bulle(div, texte) { if (!div) return; let b = div.querySelector('.bulle'); if (!b) { b = el('em', 'bulle'); div.prepend(b); } b.textContent = texte; b.classList.remove('cache'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.add('cache'), 3000); }
// ----- le gong : l'hôte le frappe, compte à rebours, puis le combat -----
function frapperGong() {
  GONG.t = 1; PRESS.secousse = Math.max(PRESS.secousse, 0.3);
  const cr = $('compte'); let n = 3;
  const suite = () => { if (!partie || moi.lieu !== 'lobby') { cr.classList.add('cache'); return; } cr.textContent = n > 0 ? n : '戦'; cr.classList.remove('cache'); cr.classList.remove('pop'); void cr.offsetWidth; cr.classList.add('pop'); if (n-- >= 0) setTimeout(suite, 900); else cr.classList.add('cache'); };
  suite();
}
$('lancer').onclick = () => { if (!partie || !partie.estHote() || GONG.t > 0) return; partie.envoyer('gong', 1); frapperGong(); setTimeout(() => { if (partie && moi.lieu === 'lobby') lancerCombat(); }, 3300); };
$('retour').onclick = retourLobby;
$('b-veut-boss').onclick = () => { C.veutBoss = !C.veutBoss; $('b-veut-boss').setAttribute('aria-pressed', C.veutBoss); envoyer(); };
function aller(lieu, garderPlace) {
  if (!moi || moi.lieu === lieu) return;
  if (!garderPlace) { const d = placeDepart(lieu); moi.x = d.x; moi.z = d.z; moi.pv = PV_MAX; }
  moi.lieu = lieu; pret = false;
  ambiance(lieu === 'arene' ? 'arene' : 'nuit'); camSauter = true;
  document.body.classList.toggle('arene', lieu === 'arene'); document.body.classList.remove('danger');
  if (lieu === 'arene') { PRESS.prochainEclair = horloge + 3; PRESS.secousse = 0.5; }
  if (lieu === 'lobby') montrer('🏯 Retour au lobby', 1600);
  envoyer(); majSalon();
}

function majJoueurs(js) {
  const ul = $('liste'); ul.textContent = '';
  for (const j of js) {
    const e = j.estMoi ? moi : partie && partie.etatLisse(j.id);
    const estOni = C.enCours && j.id === C.boss, veut = !C.enCours && (j.estMoi ? C.veutBoss : e && e.vb);
    const rgI = j.estMoi ? rangDe(honneurDe(moi.pe)).icone : (e && typeof e.rg === 'string' ? e.rg.slice(0, 4) : ''), sr = j.estMoi ? profil.serie : e && +e.sr;
    const li = el('li', null, (j.estHote ? '👑 ' : '') + rgI + ' ' + j.nom + (j.estMoi ? ' (toi)' : '') + (sr > 1 ? ' 🔥' + sr : '') + (estOni ? ' · 👹 L’ONI' : e && e.pe ? ' · ' + parId(e.pe).nom : '') + (veut ? ' · 👹?' : '') + ((j.estMoi ? pret : estPret(j)) ? ' ✅' : ''));
    li.style.color = j.couleur; ul.appendChild(li);
  }
  $('nb').textContent = js.length; majSalon();
  dessinerTableau(js.map(j => { const e = j.estMoi ? null : partie && partie.etatLisse(j.id); return { rg: j.estMoi ? rangDe(honneurDe(moi.pe)).icone : (e && typeof e.rg === 'string' ? e.rg.slice(0, 4) : '🪖'), nom: j.nom, sr: j.estMoi ? (profil.serie || 0) : (e && +e.sr || 0) }; }));
  const ids = new Set();
  for (const j of js) {
    if (j.estMoi) continue; ids.add(j.id);
    if (!autres.has(j.id)) { autres.set(j.id, { sam: null, div: etiquette(j.nom), px: null, pz: null, pe: null, sk: null }); if (partie) montrer(j.nom + ' est arrivé !', 1800); }
  }
  for (const [id, o] of autres) if (!ids.has(id)) { if (o.sam) scene.remove(o.sam.g); if (o.anneauKO) scene.remove(o.anneauKO); o.div.remove(); autres.delete(id); }
}

// =====================================================================
// LE COMBAT : un joueur est l'Oni géant, les autres le combattent
// Règle du réseau : chacun vérifie LUI-MÊME s'il est touché (la victime décide) ; l'hôte décide du début et de la fin.
// =====================================================================
const DUREE_PARTIE = 180;                       // 3 minutes
const ONI = { vieBase: 1500, vieParJoueur: 2600, vitesse: 5.6, rayon: 2.1 };
// LA RÉANIMATION : un ami reste près de toi (2,6 m) pendant 4 s et te relève avec la moitié de ta vie.
// Pendant qu'il te relève, il prend 2 fois plus de dégâts (c'est risqué !)
const RELEVE = { rayon: 2.6, duree: 4, vie: 0.5, degatsAide: 2 };
// ÉQUILIBRAGE : retour automatique long (8 s, puis +4 s à chaque fois) pour que se relever entre amis compte ;
// seul contre l'Oni, ses coups font 15 % de dégâts en moins
const vieMax = pe => 60 + parId(pe).stats.vie * 20;   // 100, 120 ou 140 selon le samouraï
// les attaques de chaque samouraï (aussi forts, mais différents) : dégâts, recharge, et ce qu'il faut infliger pour remplir le super
const KITS = {
  ronin:    { att: { sorte: 'arc', portee: 3.1, angle: 1.05, degats: 34, recharge: 0.45 }, sup: { sorte: 'ruee', longueur: 8, degats: 120 }, jauge: 260 },
  kunoichi: { att: { sorte: 'shurikens', nb: 3, ecart: 0.2, vitesse: 22, portee: 15, degats: 12, recharge: 0.55 }, sup: { sorte: 'fumee', duree: 3.5 }, jauge: 220 },
  sohei:    { att: { sorte: 'cercle', rayon: 3.3, degats: 40, recharge: 0.8 }, sup: { sorte: 'cri', rayon: 7, degats: 40, duree: 4 }, jauge: 240 },
  archere:  { att: { sorte: 'fleche', vitesse: 34, portee: 30, degats: 42, recharge: 0.85 }, sup: { sorte: 'pluie', distance: 11, rayon: 3.6, degats: 22, coups: 5 }, jauge: 240 },
  onmyoji:  { att: { sorte: 'talisman', vitesse: 18, portee: 17, degats: 26, recharge: 0.6 }, sup: { sorte: 'soin', rayon: 5, duree: 4, soin: 22 }, jauge: 220 },
};
// les attaques de l'Oni
// prepa / delai = le temps pendant lequel la zone rouge se remplit au sol : c'est l'INDICATION pour esquiver
const ONI_ATT = {
  massue: { portee: 5.2, angle: 1.0, degats: 28, delai: 0.45, recharge: 0.55, fin: 1.1, cercle: 3.6, degats3: 40 }, // un enchaînement de 3 coups
  charge: { longueur: 11, duree: 0.7, degats: 35, recharge: 6, prepa: 0.5 },
  rugir:  { rayon: 8, degats: 12, recul: 6, recharge: 10, prepa: 0.35 },
  bond:   { portee: 18, rayon: 3.8, degats: 35, recul: 4, recharge: 7, duree: 0.95, hauteur: 6 },    // il saute sur le samouraï le plus proche
  onde:   { degats: 20, recul: 2.5, recharge: 9, nb: 3 },                                            // 3 anneaux qui s'élargissent
  pluie:  { nb: 8, rayon: 2.2, degats: 25, recharge: 10, duree: 1.3 },                               // phase 2 : des rochers tombent du ciel
  rayon:  { longueur: 24, largeur: 3, degats: 14, recharge: 12, prepa: 1.0, duree: 1.2 },             // phase 2 : un rayon de feu devant lui
};
// les boutons d'attaque (à l'écran, on clique dessus à la souris ou au doigt ; chacun a aussi sa touche)
const CAPA = {
  combattant: [
    { id: 'attaque', nom: 'Frapper', img: 'katana', grand: true }, { id: 'esquive', nom: 'Esquive', txt: '💨' }, { id: 'super', nom: 'Super', img: 'super' },
  ],
  boss: [
    { id: 'attaque', nom: 'Massue', img: 'oni', grand: true }, { id: 'esquive', nom: 'Bond', txt: '⤴️' }, { id: 'super', nom: 'Charge', txt: '🐗' },
    { id: 'rugir', nom: 'Rugir', txt: '👹' }, { id: 'onde', nom: 'Onde', txt: '🌊' }, { id: 'pluie', nom: 'Rochers', txt: '☄️', p2: true }, { id: 'rayon', nom: 'Rayon', txt: '🔥', p2: true },
  ],
};
const CLE_ONI = { attaque: 'att', esquive: 'bond', super: 'charge', rugir: 'rugir', onde: 'onde', pluie: 'pluie', rayon: 'rayon' };
const C = { // l'état du combat chez moi
  enCours: false, role: 'combattant', boss: null, finA: 0, kos: 0, revientA: 0, sup: 0, pvMax: PV_MAX,
  recharge: { att: 0, sup: 0, charge: 0, rugir: 0, bond: 0, onde: 0, pluie: 0, rayon: 0, esq: 0 }, duree: {}, chargeT: 0, chargeDir: 0, invisA: 0, bouclierA: 0,
  combo: 0, dernierCoup: -9, esquiveA: 0, dash: null, bond: null, occupeA: 0, p2: false,
  degats: 0, touches: 0, fini: false, veutBoss: false,
};
const PROJ = [];   // les projectiles en vol (shurikens, flèches, talismans)
const ZONES = [];  // les zones au sol (pluie de flèches, cercle de soin, onde de choc…)
const FX = [];     // les effets qui disparaissent (coups, anneaux)

// ---------- les effets visuels ----------
const mFx = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
function fxArc(x, z, a, portee, angle, couleur) { // un coup de lame en arc devant soi
  const m = new THREE.Mesh(new THREE.RingGeometry(portee * 0.45, portee, 20, 1, -angle, angle * 2), mFx(couleur || '#ffffff'));
  m.rotation.x = -Math.PI / 2; m.rotation.z = a - Math.PI / 2; m.position.set(x, 1.0, z); scene.add(m); FX.push({ m, vie: 0.25, t: 0.25 });
}
function fxAnneau(x, z, r, couleur, vie, y) { // un anneau qui s'élargit au sol
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), mFx(couleur)); m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0.12, z);
  scene.add(m); FX.push({ m, vie: vie || 0.5, t: vie || 0.5, r });
}
function fxChiffre(x, y, z, txt, couleur) { // les dégâts qui s'envolent
  const d = el('div', 'chiffre', txt); d.style.color = couleur || '#fff'; $('noms').appendChild(d); FX.push({ div: d, x, y, z, vie: 0.9, t: 0.9 });
}
const geoShur = new THREE.OctahedronGeometry(0.22, 0), geoFleche = new THREE.BoxGeometry(0.06, 0.06, 1.1), geoTal = new THREE.PlaneGeometry(0.32, 0.5);
const mShur = new THREE.MeshBasicMaterial({ color: '#c9d4ff' }), mFleche = new THREE.MeshBasicMaterial({ color: '#f2e6c8' }), mTal = new THREE.MeshBasicMaterial({ color: '#fff4d6', side: THREE.DoubleSide });
function lancerProjectile(sorte, x, z, a, vitesse, portee, degats, de, estAMoi) {
  const m = new THREE.Mesh(sorte === 'shurikens' ? geoShur : sorte === 'fleche' ? geoFleche : geoTal, sorte === 'shurikens' ? mShur : sorte === 'fleche' ? mFleche : mTal);
  if (sorte === 'shurikens') m.scale.set(1, 0.25, 1);
  m.position.set(x, 1.2, z); m.rotation.y = a; scene.add(m);
  PROJ.push({ m, sorte, x, z, dx: Math.sin(a), dz: Math.cos(a), vitesse, reste: portee, degats, de, estAMoi, fini: false });
}
// ---------- LA MAGIE NOIRE (des particules faites par le code : fumée sombre + braises qui brillent) ----------
function creerParticules(nb, additif) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(nb * 3), Co = new Float32Array(nb * 3), T = new Float32Array(nb), A = new Float32Array(nb);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('couleur', new THREE.BufferAttribute(Co, 3)); g.setAttribute('taille', new THREE.BufferAttribute(T, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(A, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: 'attribute vec3 couleur; attribute float taille, alpha; varying vec3 vC; varying float vA; void main(){ vC = couleur; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = taille * 300.0 / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }',
    transparent: true, depthWrite: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; scene.add(pts);
  const S = { pts, g, P, Co, T, A, nb, vie: new Float32Array(nb), vieMax: new Float32Array(nb), v: new Float32Array(nb * 3), t0: new Float32Array(nb), t1: new Float32Array(nb), i: 0 };
  return S;
}
const FUMEE = creerParticules(420, false), BRAISES = creerParticules(320, true);
const cTmp = new THREE.Color();
// une particule : position, vitesse, durée, taille de départ → d'arrivée, couleur
function emettre(S, x, y, z, vx, vy, vz, vie, t0, t1, couleur) {
  const i = S.i; S.i = (S.i + 1) % S.nb;
  S.P[i * 3] = x; S.P[i * 3 + 1] = y; S.P[i * 3 + 2] = z; S.v[i * 3] = vx; S.v[i * 3 + 1] = vy; S.v[i * 3 + 2] = vz;
  S.vie[i] = S.vieMax[i] = vie; S.t0[i] = t0; S.t1[i] = t1; cTmp.set(couleur); S.Co[i * 3] = cTmp.r; S.Co[i * 3 + 1] = cTmp.g; S.Co[i * 3 + 2] = cTmp.b;
}
function majParticules(S, dt, alphaMax) {
  for (let i = 0; i < S.nb; i++) {
    if (S.vie[i] <= 0) { S.A[i] = 0; continue; }
    S.vie[i] -= dt; const k = 1 - S.vie[i] / S.vieMax[i];
    S.P[i * 3] += S.v[i * 3] * dt; S.P[i * 3 + 1] += S.v[i * 3 + 1] * dt; S.P[i * 3 + 2] += S.v[i * 3 + 2] * dt;
    S.v[i * 3] *= 1 - dt * 0.8; S.v[i * 3 + 2] *= 1 - dt * 0.8;
    S.T[i] = S.t0[i] + (S.t1[i] - S.t0[i]) * k; S.A[i] = alphaMax * Math.min(1, k * 5) * (1 - k);
  }
  for (const n of ['position', 'couleur', 'taille', 'alpha']) S.g.attributes[n].needsUpdate = true;
}
const NOIR = ['#3a0f5a', '#4a1470', '#2a0a40', '#5a1a7a'], VIOLET = ['#9b3cff', '#c45cff', '#ff3a6a', '#7a2bff'];
const NOIR2 = ['#5a0a0a', '#7a1010', '#3a0606', '#6a1a0a'], ROUGE = ['#ff3a1a', '#ff7a2a', '#ffcc4a', '#c0102a']; // phase 2
const au = l => l[Math.floor(Math.random() * l.length)];
// une explosion de magie noire (les coups de l'Oni)
function eclatNoir(x, y, z, nb, force) {
  const p2 = C.p2; force = force || 1;
  for (let k = 0; k < nb; k++) { const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 3.5) * force;
    emettre(FUMEE, x + Math.sin(a) * 0.4, y + Math.random() * 0.5, z + Math.cos(a) * 0.4, Math.sin(a) * v, 0.8 + Math.random() * 2, Math.cos(a) * v, 0.9 + Math.random() * 0.7, 0.8, 2.6, au(p2 ? NOIR2 : NOIR));
    if (k % 2 === 0) emettre(BRAISES, x, y + 0.3, z, Math.sin(a) * v * 1.3, 2 + Math.random() * 4, Math.cos(a) * v * 1.3, 0.5 + Math.random() * 0.6, 0.35, 0.05, au(p2 ? ROUGE : VIOLET)); }
}
// le cercle de runes sous l'Oni (dessiné par le code)
let texRunes = null;
function runesOni() {
  if (!texRunes) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.translate(128, 128); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 5;
    g.beginPath(); g.arc(0, 0, 120, 0, Math.PI * 2); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 100, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 58, 0, Math.PI * 2); g.stroke();
    g.font = 'bold 22px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const signes = '鬼呪闇怨魔死影炎';
    for (let k = 0; k < 8; k++) { g.save(); g.rotate(k / 8 * Math.PI * 2); g.fillText(signes[k], 0, -110); g.restore(); }
    g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 5; k++) { const a = k * 4 / 5 * Math.PI * 2 - Math.PI / 2; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * 98, Math.sin(a) * 98); } g.stroke(); // une étoile
    texRunes = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texRunes, color: '#9b3cff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.07; return m;
}
let tAura = 0;
function majMagie(dt) {
  // autour de l'Oni (le mien ou celui d'un autre), seulement dans l'arène
  const sb = C.enCours ? (C.role === 'boss' ? monSam : autres.get(C.boss)?.sam) : null;
  if (sb && sb.g.visible) {
    if (!sb.runes) { sb.runes = runesOni(); sb.g.add(sb.runes); }
    const echelle = 6.5 / (sb.g.scale.x || 1); sb.runes.scale.setScalar(echelle);
    sb.runes.rotation.z += dt * 0.35; sb.runes.material.color.set(C.p2 ? '#ff2a1a' : '#9b3cff'); sb.runes.material.opacity = 0.75 + Math.sin(horloge * 3) * 0.2;
    const x = sb.g.position.x, y0 = sb.g.position.y, z = sb.g.position.z, rythme = C.p2 ? 1.7 : 1;
    tAura += dt * 34 * rythme;
    while (tAura >= 1) { tAura -= 1; // la fumée qui monte de son corps, et quelques braises
      const a = Math.random() * Math.PI * 2, rr = 0.8 + Math.random() * 1.6, y = y0 + 0.3 + Math.random() * 4.5;
      emettre(FUMEE, x + Math.sin(a) * rr, y, z + Math.cos(a) * rr, Math.cos(a) * 0.6, 0.6 + Math.random() * 0.9, -Math.sin(a) * 0.6, 1.8 + Math.random() * 1.2, 0.9, 3.2, au(C.p2 ? NOIR2 : NOIR));
      if (Math.random() < 0.8) emettre(BRAISES, x + Math.sin(a) * rr * 0.8, y0 + 0.2 + Math.random() * 3, z + Math.cos(a) * rr * 0.8, Math.cos(a) * 0.9, 1.2 + Math.random() * 1.8, -Math.sin(a) * 0.9, 1.2 + Math.random() * 0.8, 0.42, 0.06, au(C.p2 ? ROUGE : VIOLET));
    }
    if (sb.charge) eclatNoir(x, y0 + 0.5, z, 2, 0.4); // il laisse une traînée noire en chargeant
  }
  majParticules(FUMEE, dt, 0.75); majParticules(BRAISES, dt, 1);
}
function majEffets(dt) {
  majMagie(dt);
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t -= dt; const k = 1 - f.t / f.vie;
    if (f.m) { f.m.material.opacity = 0.85 * (1 - k); if (f.r) f.m.scale.setScalar(0.2 + k * f.r); }
    if (f.div) { proj.set(f.x, f.y + k * 1.5, f.z).project(camera); f.div.style.left = ((proj.x + 1) / 2 * innerWidth) + 'px'; f.div.style.top = ((1 - proj.y) / 2 * innerHeight) + 'px'; f.div.style.opacity = 1 - k * k; }
    if (f.t <= 0) { if (f.m) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); } if (f.div) f.div.remove(); FX.splice(i, 1); }
  }
  // les projectiles : ils avancent ; s'ils touchent l'Oni, c'est l'Oni (la victime) qui compte les dégâts
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const p = PROJ[i], pas = p.vitesse * dt;
    p.x += p.dx * pas; p.z += p.dz * pas; p.reste -= pas;
    p.m.position.set(p.x, 1.2, p.z); if (p.sorte === 'shurikens') p.m.rotation.y += dt * 25; if (p.sorte === 'talisman') p.m.rotation.z += dt * 8;
    if (OBST.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r)) p.fini = true;
    const bossPos = positionBoss();
    if (!p.fini && bossPos && Math.hypot(bossPos.x - p.x, bossPos.z - p.z) < ONI.rayon) {
      p.fini = true;
      if (C.role === 'boss' && C.enCours && !p.estAMoi) recevoirDegats(p.degats, p.de);
      if (p.estAMoi) toucheBoss(p.degats, bossPos);
      fxAnneau(p.x, p.z, 1.2, '#ffffff', 0.25, 1.2);
    }
    if (p.fini || p.reste <= 0) { scene.remove(p.m); PROJ.splice(i, 1); }
  }
  // les zones au sol
  for (let i = ZONES.length - 1; i >= 0; i--) {
    const z = ZONES[i]; z.t -= dt; z.m.material.opacity = 0.35 + Math.sin(horloge * 8) * 0.1; z.m.rotation.z += dt * 0.6;
    if (z.tic !== undefined) { z.tic -= dt; if (z.tic <= 0) { z.tic += z.intervalle; z.tick(); } }
    if (z.t <= 0) { scene.remove(z.m); ZONES.splice(i, 1); }
  }
}
function zoneAuSol(x, z, rayon, couleur, duree, intervalle, tick) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(rayon, 40), mFx(couleur)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.1, z); scene.add(m);
  ZONES.push({ m, t: duree, tic: intervalle ? 0 : undefined, intervalle, tick });
}

// ---------- les ALERTES : la zone rouge qui se remplit au sol avant le coup (pour avoir le temps d'esquiver) ----------
const ALERTES = [], TACHES = [];
function planifier(delai, f) { TACHES.push({ a: horloge + delai, f }); }
const mAlerte = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false });
const geoRocher = new THREE.DodecahedronGeometry(0.9, 0), mRocher = new THREE.MeshLambertMaterial({ color: '#4a3a36', emissive: '#3a0a04' });
function geoForme(f) {
  if (f.forme === 'cercle') return new THREE.CircleGeometry(f.r, 40);
  if (f.forme === 'anneau') return new THREE.RingGeometry(f.r1, f.r2, 48);
  if (f.forme === 'arc') return new THREE.CircleGeometry(f.r, 24, Math.PI / 2 - f.angle, f.angle * 2);
  const g = new THREE.PlaneGeometry(f.w, f.l); g.translate(0, f.l / 2, 0); return g; // la ligne part du point vers l'avant
}
// f = { forme: 'cercle'|'anneau'|'arc'|'ligne', x, z, a, r, r1, r2, angle, w, l } ; impact() est appelé quand la zone est pleine
function alerte(f, duree, impact, opts) {
  const g = new THREE.Group(); g.position.set(f.x, 0.13 + ALERTES.length * 0.002, f.z); g.rotation.y = f.a || 0;
  const bord = new THREE.Mesh(geoForme(f), mAlerte('#ff2a1a', 0.22)), rempli = new THREE.Mesh(bord.geometry, mAlerte('#ff5a2a', 0.5));
  bord.rotation.x = rempli.rotation.x = Math.PI / 2; g.add(bord, rempli); scene.add(g);
  let rocher = null; if (opts && opts.rocher) { rocher = new THREE.Mesh(geoRocher, mRocher); rocher.position.set(f.x, 16, f.z); scene.add(rocher); }
  ALERTES.push({ g, rempli, f, t: 0, duree, impact, rocher });
}
function dansForme(f, px, pz, marge) {
  marge = marge == null ? 0.45 : marge;
  const dx = px - f.x, dz = pz - f.z, d = Math.hypot(dx, dz), a = f.a || 0;
  if (f.forme === 'cercle') return d < f.r + marge;
  if (f.forme === 'anneau') return d > f.r1 - marge && d < f.r2 + marge;
  if (f.forme === 'arc') { if (d > f.r + marge) return false; let e = Math.atan2(dx, dz) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return Math.abs(e) < f.angle || d < 1.6; }
  const av = dx * Math.sin(a) + dz * Math.cos(a), cote = dx * Math.cos(a) - dz * Math.sin(a);
  return av > -marge && av < f.l + marge && Math.abs(cote) < f.w / 2 + marge;
}
function majAlertes(dt) {
  for (let i = ALERTES.length - 1; i >= 0; i--) {
    const A = ALERTES[i]; A.t += dt; const k = Math.min(1, A.t / A.duree);
    if (A.f.forme === 'ligne') A.rempli.scale.set(1, k, 1); else A.rempli.scale.set(k, k, 1);
    A.rempli.material.opacity = 0.35 + 0.3 * k;
    if (A.rocher) { A.rocher.position.y = 16 * (1 - k * k); A.rocher.rotation.x += dt * 3; }
    if (k >= 1) { scene.remove(A.g); A.g.children[0].geometry.dispose(); if (A.rocher) scene.remove(A.rocher); ALERTES.splice(i, 1); try { A.impact && A.impact(); } catch (e) { console.warn(e); } }
  }
  for (let i = TACHES.length - 1; i >= 0; i--) if (horloge >= TACHES[i].a) { const T0 = TACHES[i]; TACHES.splice(i, 1); try { T0.f(); } catch (e) { console.warn(e); } }
}
// suis-je dans une zone rouge ? (pour l'indication « Sors de la zone ! »)
const enDanger = () => C.role === 'combattant' && !moi.ko && ALERTES.some(A => A.t / A.duree > 0.15 && dansForme(A.f, moi.x, moi.z, 0.2));
function viderAlertes() { for (const A of ALERTES) { scene.remove(A.g); if (A.rocher) scene.remove(A.rocher); } ALERTES.length = 0; TACHES.length = 0; }
function recharger(cle, duree) { C.recharge[cle] = horloge + duree; C.duree[cle] = duree; }
// les samouraïs encore debout dans l'arène (vus de chez moi)
function ciblesCombattants() {
  const l = [];
  if (C.role === 'combattant' && !moi.ko) l.push({ x: moi.x, z: moi.z });
  if (!partie) return l;
  for (const [id, o] of autres) { if (id === C.boss || o.px == null) continue; const e = partie.etatLisse(id); if (e && e.l === 'arene' && !e.b && !e.ko) l.push({ x: o.px, z: o.pz }); }
  return l;
}
function viserOni(portee) { // l'Oni vise le samouraï le plus proche (pas besoin de souris), sinon tout droit
  let m = null, md = portee; for (const c of ciblesCombattants()) { const d = Math.hypot(c.x - moi.x, c.z - moi.z); if (d < md) { md = d; m = c; } }
  return m ? Math.atan2(m.x - moi.x, m.z - moi.z) : moi.a;
}

// ---------- qui est où ----------
function positionBoss() {
  if (!C.boss) return null;
  if (C.boss === partie?.id) return { x: moi.x, z: moi.z };
  const o = autres.get(C.boss); return o && o.px != null ? { x: o.px, z: o.pz } : null;
}
function combattantsProches(x, z, r) { // les combattants (moi compris) à moins de r
  const l = [];
  if (C.role === 'combattant' && !moi.ko && Math.hypot(moi.x - x, moi.z - z) < r) l.push('moi');
  return l;
}
function directionVisee() { // vers où je vise : là où regarde la caméra, ou vers l'Oni s'il est tout près
  const b = positionBoss();
  if (C.role === 'combattant' && b && Math.hypot(b.x - moi.x, b.z - moi.z) < 9) return Math.atan2(b.x - moi.x, b.z - moi.z);
  return moi.a; // sinon : droit devant lui (là où il marche)
}

// ---------- mes attaques ----------
function attaquer() {
  if (!partie || !monSam) return;
  if (!C.enCours) { coupDeLobby(); return; }
  if (moi.ko || C.fini) return;
  if (C.role === 'boss') { attaqueOni('massue'); return; }
  const K = KITS[moi.pe] || KITS.ronin, A = K.att;
  if (horloge < C.recharge.att) return;
  // l'ENCHAÎNEMENT : 3 coups si on refrappe vite (coup, revers, estoc qui avance)
  const n = A.sorte === 'arc' && horloge - C.dernierCoup < 0.9 && C.combo < 3 ? C.combo + 1 : 1; C.combo = n; C.dernierCoup = horloge;
  recharger('att', (A.sorte === 'arc' ? (n === 3 ? 0.75 : 0.32) : A.recharge) * (C.bonus ? C.bonus.recharge : 1));
  moi.a = directionVisee(); monSam.coup = 1; monSam.coupN = n;
  const d = { k: 'att', n, pe: moi.pe, x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: +moi.a.toFixed(3), m: C.bonus ? +C.bonus.degats.toFixed(2) : 1 };
  partie.envoyer('att', d); jouerAttaque(d, partie.id, true);
}
// l'ESQUIVE : une ruée rapide (on ne peut pas être touché pendant 0,3 s)
let dirMarche = { x: 0, z: 0 };
function esquiver() {
  if (!partie || !monSam || moi.ko || C.fini || C.dash) return;
  if (horloge < C.recharge.esq) return;
  recharger('esq', 2 * (C.bonus && C.enCours ? C.bonus.recharge : 1));
  let dx = dirMarche.x, dz = dirMarche.z; if (Math.hypot(dx, dz) < 0.1) { dx = Math.sin(moi.a); dz = Math.cos(moi.a); }
  const l = Math.hypot(dx, dz); C.dash = { dx: dx / l, dz: dz / l, t: 0.18 }; C.esquiveA = horloge + 0.32;
  moi.a = Math.atan2(dx, dz);
  const d = { k: 'esq', pe: moi.pe, x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: +moi.a.toFixed(3) };
  partie.envoyer('att', d); jouerAttaque(d, partie.id, true);
}
function superAttaque() {
  if (!partie || !C.enCours || moi.ko || C.fini) return;
  if (C.role === 'boss') { attaqueOni('charge'); return; }
  if (C.sup < 1) { montrer('Ton super n’est pas encore chargé : frappe l’Oni !', 1200); return; }
  C.sup = 0; moi.a = directionVisee(); geste(monSam);
  const d = { k: 'sup', pe: moi.pe, x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: +moi.a.toFixed(3), m: C.bonus ? +C.bonus.degats.toFixed(2) : 1 };
  partie.envoyer('att', d); jouerAttaque(d, partie.id, true);
}
// une attaque (la mienne ou celle d'un autre) : on la montre, et la victime vérifie si elle est touchée
function jouerAttaque(d, de, estAMoi) {
  if (!d || !KITS[d.pe]) return;
  const x = +d.x, z = +d.z, a = +d.a; if (![x, z, a].every(isFinite)) return;
  const o = estAMoi ? monSam : autres.get(de)?.sam;
  if (d.k === 'lobby') { if (o) o.coup = 1; if (!estAMoi && moi.lieu === 'lobby') fxArc(x, z, a, 2.4, 0.9, '#ffffff'); return; }
  if (d.k === 'esq') { fxAnneau(x, z, 1.6, '#cfe6ff', 0.3, 0.5); if (o) o.esq = 1; return; } // la ruée : un petit souffle au sol
  if (!C.enCours) return;
  const bossPos = positionBoss();
  const force = clamp(+d.m || 1, 1, 1.3); // le bonus d'attaque de son arbre de stats (au plus +30 %)
  const contre = (degats0) => { // un coup au corps à corps contre l'Oni
    const degats = Math.round(degats0 * force);
    if (C.role === 'boss' && !estAMoi) recevoirDegats(degats, de);
    if (estAMoi && bossPos) toucheBoss(degats, bossPos);
  };
  const dansArc = (px, pz, portee, angle) => { const dx = px - x, dz = pz - z, dist = Math.hypot(dx, dz); if (dist > portee) return false; let e = Math.atan2(dx, dz) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return Math.abs(e) < angle || dist < 1; };
  const K = KITS[d.pe];
  if (d.k === 'att') {
    if (o) o.coup = 1;
    const A = K.att;
    if (A.sorte === 'arc') {
      const n = [1, 2, 3].includes(+d.n) ? +d.n : 1; if (o) o.coupN = n;
      if (n < 3) { fxArc(x, z, a + (n === 2 ? 0.15 : -0.15), A.portee, A.angle, n === 2 ? '#cfe6ff' : '#ffffff'); if (bossPos && dansArc(bossPos.x, bossPos.z, A.portee + ONI.rayon * 0.6, A.angle)) contre(A.degats); }
      else { // le 3e coup : un estoc qui avance et fait plus mal
        const L = 4.6, ligne = new THREE.Mesh(new THREE.PlaneGeometry(1.2, L), mFx('#ffe9a8')); ligne.geometry.translate(0, L / 2, 0); ligne.rotation.x = -Math.PI / 2; ligne.rotation.z = Math.PI - a; ligne.rotation.order = 'YXZ'; ligne.rotation.set(-Math.PI / 2, 0, Math.PI + a); ligne.position.set(x, 1, z); scene.add(ligne); FX.push({ m: ligne, vie: 0.3, t: 0.3 });
        if (estAMoi) { moi.x += Math.sin(a) * 1.4; moi.z += Math.cos(a) * 1.4; bouger(0, 0, 0); fxChiffre(moi.x, 3.1, moi.z, '⚔ ×3', '#ffe9a8'); }
        if (bossPos && dansForme({ forme: 'ligne', x, z, a, w: 1.6, l: L }, bossPos.x, bossPos.z, ONI.rayon * 0.7)) contre(Math.round(A.degats * 1.75));
      }
    }
    else if (A.sorte === 'cercle') { fxAnneau(x, z, A.rayon, '#f0e6d0', 0.3, 0.6); if (bossPos && Math.hypot(bossPos.x - x, bossPos.z - z) < A.rayon + ONI.rayon * 0.6) contre(A.degats); }
    else if (A.sorte === 'shurikens') { for (let i = 0; i < A.nb; i++) lancerProjectile('shurikens', x, z, a + (i - (A.nb - 1) / 2) * A.ecart, A.vitesse, A.portee, Math.round(A.degats * force), de, estAMoi); }
    else lancerProjectile(A.sorte, x, z, a, A.vitesse, A.portee, Math.round(A.degats * force), de, estAMoi);
    return;
  }
  // les supers
  const S = K.sup;
  if (S.sorte === 'ruee') { // le Ronin traverse tout devant lui d'un éclair de lame
    const fx = x + Math.sin(a) * S.longueur, fz = z + Math.cos(a) * S.longueur;
    if (estAMoi) { moi.x = fx; moi.z = fz; bouger(0, 0, 0); }
    const ligne = new THREE.Mesh(new THREE.PlaneGeometry(0.5, S.longueur), mFx('#ffe9a8')); ligne.rotation.x = -Math.PI / 2; ligne.rotation.z = -a; ligne.position.set((x + fx) / 2, 1, (z + fz) / 2); scene.add(ligne); FX.push({ m: ligne, vie: 0.4, t: 0.4 });
    if (bossPos) { const t = clamp(((bossPos.x - x) * Math.sin(a) + (bossPos.z - z) * Math.cos(a)) / S.longueur, 0, 1); if (Math.hypot(bossPos.x - (x + Math.sin(a) * S.longueur * t), bossPos.z - (z + Math.cos(a) * S.longueur * t)) < ONI.rayon + 0.6) contre(S.degats); }
  } else if (S.sorte === 'fumee') { // la Kunoichi disparaît dans la fumée
    fxAnneau(x, z, 3, '#8a7aa8', 0.8, 0.8);
    if (estAMoi) { C.invisA = horloge + S.duree; montrer('💨 Invisible !', 1000); } else { const oo = autres.get(de); if (oo) oo.invisA = horloge + S.duree; }
  } else if (S.sorte === 'cri') { // le Sōhei protège ses amis et repousse l'Oni
    fxAnneau(x, z, S.rayon, '#ffd36a', 0.6, 0.4); PRESS.secousse = Math.max(PRESS.secousse, 0.25);
    if (C.role === 'combattant' && Math.hypot(moi.x - x, moi.z - z) < S.rayon) { C.bouclierA = horloge + S.duree; if (!estAMoi) montrer('🛡 Le Sōhei te protège !', 1000); }
    if (bossPos && Math.hypot(bossPos.x - x, bossPos.z - z) < S.rayon) { contre(S.degats); if (C.role === 'boss' && !estAMoi) { const an = Math.atan2(moi.x - x, moi.z - z); moi.x += Math.sin(an) * 5; moi.z += Math.cos(an) * 5; bouger(0, 0, 0); } }
  } else if (S.sorte === 'pluie') { // l'Archère fait pleuvoir des flèches devant elle
    const px = x + Math.sin(a) * S.distance, pz = z + Math.cos(a) * S.distance;
    zoneAuSol(px, pz, S.rayon, '#ff9a4a', S.coups * 0.5 + 0.1, 0.5, () => {
      fxAnneau(px, pz, S.rayon, '#ffd0a0', 0.3, 0.3);
      const b = positionBoss(); if (b && Math.hypot(b.x - px, b.z - pz) < S.rayon + ONI.rayon * 0.5) contre(S.degats);
    });
  } else if (S.sorte === 'soin') { // l'Onmyōji pose un cercle sacré qui soigne
    zoneAuSol(x, z, S.rayon, '#7dffb0', S.duree, 0.5, () => {
      if (C.role === 'combattant' && !moi.ko && Math.hypot(moi.x - x, moi.z - z) < S.rayon && moi.pv < C.pvMax) { moi.pv = Math.min(C.pvMax, moi.pv + S.soin / 2); fxChiffre(moi.x, 2.6, moi.z, '+' + Math.round(S.soin / 2), '#7dffb0'); }
    });
  }
}
// j'ai touché l'Oni (estimation chez moi) : ça remplit mon super et affiche les dégâts
function toucheBoss(degats, pos) {
  C.degats += degats; C.touches++;
  const K = KITS[moi.pe]; if (K) C.sup = Math.min(1, C.sup + degats / K.jauge * (C.defi === 'esprit' ? 2 : 1));
  fxChiffre(pos.x, 6.5, pos.z, '-' + degats, '#ffd36a'); eclatNoir(pos.x, 3 + Math.random() * 2, pos.z, 5, 0.5);
}

// ---------- les attaques de l'Oni ----------
const NOMS_ONI = { massue: 'La massue', charge: 'La charge', rugir: 'Le rugissement', bond: 'Le bond', onde: 'L’onde de choc', pluie: 'La pluie de rochers', rayon: 'Le rayon' };
function attaqueOni(sorte) {
  if (!partie || !C.enCours || C.fini || moi.ko || C.role !== 'boss') return;
  const A = ONI_ATT[sorte]; if (!A) return;
  if (C.bond || C.chargeT > 0 || horloge < C.occupeA) return; // déjà en train de faire une grosse attaque
  if ((sorte === 'pluie' || sorte === 'rayon') && !C.p2) { montrer('🔒 ' + NOMS_ONI[sorte] + ' se débloque en PHASE 2<br><small>(quand tu as perdu la moitié de ta vie)</small>', 1500); return; }
  const cle = sorte === 'massue' ? 'att' : sorte;
  if (horloge < C.recharge[cle]) { if (sorte !== 'massue') montrer(NOMS_ONI[sorte] + ' revient dans ' + Math.ceil(C.recharge[cle] - horloge) + ' s', 900); return; }
  const f = C.p2 ? 0.75 : 1; // en phase 2, tout revient plus vite
  const d = { k: sorte, x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: 0, p2: C.p2 ? 1 : 0 };
  if (sorte === 'massue') {
    const n = horloge - C.dernierCoup < 1.3 && C.combo < 3 ? C.combo + 1 : 1; C.combo = n; C.dernierCoup = horloge; d.n = n;
    recharger('att', (n === 3 ? A.fin : A.recharge) * f); d.a = viserOni(9);
  } else {
    recharger(cle, A.recharge * f); d.a = viserOni(sorte === 'rayon' ? 22 : 14);
    if (sorte === 'charge') C.occupeA = horloge + A.prepa;
    if (sorte === 'rayon') C.occupeA = horloge + A.prepa + A.duree;
    if (sorte === 'onde') C.occupeA = horloge + 0.5;
    if (sorte === 'bond') { // il saute sur le samouraï le plus proche (ou droit devant)
      let m = null, md = A.portee; for (const c of ciblesCombattants()) { const dd = Math.hypot(c.x - moi.x, c.z - moi.z); if (dd < md && dd > 1) { md = dd; m = c; } }
      const tx = m ? m.x : moi.x + Math.sin(moi.a) * 9, tz = m ? m.z : moi.z + Math.cos(moi.a) * 9;
      d.tx = +clamp(tx, -MONDE.l / 2 + 2, MONDE.l / 2 - 2).toFixed(2); d.tz = +clamp(tz, -MONDE.h / 2 + 2, MONDE.h / 2 - 2).toFixed(2); d.a = Math.atan2(d.tx - moi.x, d.tz - moi.z);
      C.bond = { x0: moi.x, z0: moi.z, tx: d.tx, tz: d.tz, t0: horloge, duree: A.duree };
    }
    if (sorte === 'pluie') { // des rochers sur les samouraïs, et d'autres un peu partout autour de l'Oni
      const pts = []; for (const c of ciblesCombattants()) if (pts.length < A.nb && Math.hypot(c.x - moi.x, c.z - moi.z) < 22) pts.push([c.x + (Math.random() - .5) * 2, c.z + (Math.random() - .5) * 2]);
      while (pts.length < A.nb) { const an = Math.random() * Math.PI * 2, r0 = 3 + Math.random() * 11; pts.push([moi.x + Math.sin(an) * r0, moi.z + Math.cos(an) * r0]); }
      d.pts = pts.map(([x, z]) => [+clamp(x, -MONDE.l / 2 + 1, MONDE.l / 2 - 1).toFixed(1), +clamp(z, -MONDE.h / 2 + 1, MONDE.h / 2 - 1).toFixed(1)]);
    }
  }
  d.a = +d.a.toFixed(3); moi.a = d.a;
  partie.envoyer('oni', d); jouerAttaqueOni(d, true);
}
function jouerAttaqueOni(d, estAMoi) {
  if (!d) return;
  if (d.k === 'p2') { passerPhase2(); return; }
  const x = +d.x, z = +d.z, a = +d.a; if (![x, z, a].every(isFinite)) return;
  const sam = estAMoi ? monSam : autres.get(C.boss)?.sam;
  const fort = (d.p2 ? 1.2 : 1) * (C.seul ? 0.85 : 1); // en phase 2 il frappe plus fort ; contre un seul samouraï, un peu moins
  const moiCible = () => C.role === 'combattant' && !moi.ko;
  const toucher = (f, degats, recul) => { if (moiCible() && dansForme(f, moi.x, moi.z)) recevoirDegats(Math.round(degats * fort), C.boss, f.x, f.z, recul); };
  const choc = (fx, fz, r, s) => { fxAnneau(fx, fz, r, '#ff5a3a', 0.45); eclatNoir(fx, 0.2, fz, Math.round(10 + r * 5), 0.6 + r * 0.15); PRESS.secousse = Math.max(PRESS.secousse, estAMoi ? s * 0.6 : s); };
  if (d.k === 'massue') {
    const M = ONI_ATT.massue, n = [1, 2, 3].includes(+d.n) ? +d.n : 1; if (sam) { sam.coup = 1; sam.coupN = n; }
    if (n < 3) { const f = { forme: 'arc', x, z, a: a + (n === 2 ? 0.2 : -0.2), r: M.portee, angle: M.angle }; alerte(f, M.delai, () => { fxArc(x, z, f.a, M.portee, M.angle, '#ff8a6a'); choc(x + Math.sin(a) * 3, z + Math.cos(a) * 3, 2.5, 0.35); toucher(f, M.degats, 2.5); }); }
    else { const fx = x + Math.sin(a) * 3.2, fz = z + Math.cos(a) * 3.2, f = { forme: 'cercle', x: fx, z: fz, r: M.cercle }; alerte(f, M.delai + 0.25, () => { choc(fx, fz, M.cercle + 1, 0.6); toucher(f, M.degats3, 3.5); }); }
  } else if (d.k === 'charge') {
    const H = ONI_ATT.charge, f = { forme: 'ligne', x, z, a, w: 3.6, l: H.longueur };
    if (sam) geste(sam);
    alerte(f, H.prepa, () => {
      if (sam) sam.charge = true; if (estAMoi) { C.chargeT = H.duree; C.chargeDir = a; }
      planifier(H.duree, () => { if (sam) sam.charge = false; });
      if (moiCible()) { const t0 = horloge, verif = () => { if (horloge - t0 > H.duree || moi.ko || !C.enCours) return; const b = positionBoss(); if (b && Math.hypot(b.x - moi.x, b.z - moi.z) < ONI.rayon + 0.5) { recevoirDegats(Math.round(H.degats * fort), C.boss, b.x, b.z, 5); return; } requestAnimationFrame(verif); }; verif(); }
    });
  } else if (d.k === 'rugir') {
    const G = ONI_ATT.rugir, f = { forme: 'cercle', x, z, r: G.rayon }; if (sam) geste(sam);
    alerte(f, G.prepa, () => { eclatNoir(x, 1, z, 40, 2.2); fxAnneau(x, z, G.rayon, '#ff2a2a', 0.7, 0.3); fxAnneau(x, z, G.rayon * 0.7, '#ffb0a0', 0.5, 2.5); PRESS.secousse = Math.max(PRESS.secousse, 0.7); toucher(f, G.degats, G.recul); });
  } else if (d.k === 'bond') {
    const B = ONI_ATT.bond, tx = +d.tx, tz = +d.tz; if (!isFinite(tx) || !isFinite(tz)) return;
    const f = { forme: 'cercle', x: tx, z: tz, r: B.rayon }; if (sam) geste(sam);
    alerte(f, B.duree, () => { choc(tx, tz, B.rayon + 1.5, 0.9); fxAnneau(tx, tz, B.rayon * 0.6, '#ffb070', 0.5, 0.5); toucher(f, B.degats, B.recul); });
  } else if (d.k === 'onde') {
    const O = ONI_ATT.onde; if (sam) { sam.coup = 1; sam.coupN = 3; }
    for (let i = 0; i < O.nb; i++) { const f = { forme: 'anneau', x, z, r1: 1.5 + i * 3.2, r2: 4.3 + i * 3.2 }; alerte(f, 0.6 + i * 0.45, () => { for (let q = 0; q < 10; q++) { const an = q / 10 * Math.PI * 2; eclatNoir(x + Math.sin(an) * f.r2 * 0.9, 0.2, z + Math.cos(an) * f.r2 * 0.9, 2, 0.5); } fxAnneau(x, z, f.r2, '#ff7a4a', 0.4, 0.3); PRESS.secousse = Math.max(PRESS.secousse, 0.35); toucher(f, O.degats, O.recul); }); }
  } else if (d.k === 'pluie') {
    const P = ONI_ATT.pluie; if (!Array.isArray(d.pts)) return; if (sam) geste(sam);
    for (const p of d.pts.slice(0, 12)) { const px = +p[0], pz = +p[1]; if (!isFinite(px) || !isFinite(pz)) continue; const f = { forme: 'cercle', x: px, z: pz, r: P.rayon }; alerte(f, P.duree + Math.random() * 0.3, () => { choc(px, pz, P.rayon + 0.8, 0.3); toucher(f, P.degats, 1.5); }, { rocher: true }); }
  } else if (d.k === 'rayon') {
    const Y = ONI_ATT.rayon, f = { forme: 'ligne', x, z, a, w: Y.largeur, l: Y.longueur }; if (sam) geste(sam);
    alerte(f, Y.prepa, () => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(Y.largeur * 0.7, 1.4, Y.longueur), mFx('#ff6a2a')); g.geometry.translate(0, 0, Y.longueur / 2);
      g.position.set(x, 1.4, z); g.rotation.y = a; scene.add(g); FX.push({ m: g, vie: Y.duree, t: Y.duree }); PRESS.secousse = Math.max(PRESS.secousse, 0.6);
      for (let q = 0; q < 12; q++) { const dq = q / 12 * Y.longueur; eclatNoir(x + Math.sin(a) * dq, 1.2, z + Math.cos(a) * dq, 3, 0.5); } // le rayon crache de la magie noire tout du long
      const nb = Math.round(Y.duree / 0.3); for (let i = 0; i < nb; i++) planifier(i * 0.3, () => toucher(f, Y.degats, 0.8));
    });
  }
}
// LA PHASE 2 : à la moitié de sa vie, l'Oni entre en rage (plus grand, rougeoyant, plus rapide, 2 nouvelles attaques)
function enRage(sam) {
  if (!sam || sam.rage) return; sam.rage = true;
  sam.g.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material = o.material.clone(); o.material.emissive.set('#3a0400'); } });
  sam.c.scale.multiplyScalar(1.15);
  const aura = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.7, 40), mAlerte('#ff3010', 0.45)); aura.rotation.x = -Math.PI / 2; aura.position.y = 0.08; sam.g.add(aura); sam.aura = aura;
}
function passerPhase2() {
  if (C.p2 || !C.enCours) return; C.p2 = true;
  PRESS.secousse = 1; PRESS.prochainEclair = horloge + 0.2;
  { const b = positionBoss(); if (b) { eclatNoir(b.x, 2, b.z, 90, 3); eclatNoir(b.x, 5, b.z, 40, 2); } }
  if (scene.fog) scene.fog.color.lerp(new THREE.Color('#3a0505'), 0.6);
  montrer(C.role === 'boss' ? '🔥 PHASE 2 !<br>Tu entres en rage : plus rapide, plus fort.<br><small>Nouvelles attaques : ☄️ Rochers (' + nomTouche(T.pluie) + ') et 🔥 Rayon (' + nomTouche(T.rayon) + ')</small>' : '🔥 PHASE 2 !<br>L’Oni entre en rage !<br><small>Attention aux rochers qui tombent et à son rayon de feu</small>', 3200);
  construireBarre();
}
// ---------- je suis touché (c'est moi qui décide, comme la victime) ----------
function recevoirDegats(degats, de, dx, dz, recul) {
  if (!C.enCours || moi.ko || C.fini) return;
  if (C.role === 'combattant' && horloge < C.esquiveA) { fxChiffre(moi.x, 2.6, moi.z, 'Esquivé !', '#cfe6ff'); return; }
  if (C.role === 'combattant' && C.enReleve) { degats *= RELEVE.degatsAide; fxChiffre(moi.x, 3.2, moi.z, '×2 (tu relèves un ami)', '#ff9a8a'); }
  if (C.role === 'combattant' && horloge < C.bouclierA) degats = Math.round(degats * 0.5); // protégé par le cri du Sōhei
  moi.pv -= degats;
  if (C.role === 'boss') { fxChiffre(moi.x, 6.5, moi.z, '-' + degats, '#ffd36a'); rougir = 0.12; PRESS.secousse = Math.max(PRESS.secousse, 0.12); }
  else {
    fxChiffre(moi.x, 2.6, moi.z, '-' + degats, '#ff6a5a');
    if (recul && dx != null) { const an = Math.atan2(moi.x - dx, moi.z - dz); moi.x += Math.sin(an) * recul; moi.z += Math.cos(an) * recul; bouger(0, 0, 0); }
    rougir = 0.25; PRESS.secousse = Math.max(PRESS.secousse, 0.5); $('touche').style.transition = 'none'; $('touche').style.opacity = 1; requestAnimationFrame(() => { $('touche').style.transition = 'opacity .5s'; $('touche').style.opacity = 0; });
    if (R.vibrations && navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  }
  if (moi.pv <= 0) { moi.pv = 0; tomber(); }
  envoyer();
}
function tomber() {
  if (C.role === 'boss') { moi.ko = true; envoyer(); return; } // l'Oni est vaincu : l'hôte verra sa vie à 0
  C.kos++; moi.ko = true; monSam.ko = 0.01;
  const attente = 8 + (C.kos - 1) * 4; C.revientA = horloge + attente; C.releve = 0;
  montrer('💀 Tu es à terre !<br><small>Un ami peut te relever en restant près de toi, sinon tu reviens dans ' + attente + ' s</small>', 2200);
}
function relever() { // un ami m'a relevé : je me remets debout sur place
  moi.ko = false; monSam.ko = 0; moi.pv = Math.round(C.pvMax * RELEVE.vie); C.releve = 0; C.bouclierA = horloge + 2;
  fxAnneau(moi.x, moi.z, 3, '#7dffb0', 0.6, 0.3); fxChiffre(moi.x, 2.8, moi.z, '💚 Relevé !', '#7dffb0'); envoyer();
}
function revenir() {
  const p = departCombat('combattant'); moi.x = p.x; moi.z = p.z; moi.pv = C.pvMax; moi.ko = false; monSam.ko = 0; camSauter = true;
  C.bouclierA = horloge + 2; // 2 secondes protégé en revenant
}
function departCombat(role) {
  if (role === 'boss') return { x: 0, z: 2 };
  for (let i = 0; i < 40; i++) { const x = (Math.random() - .5) * 20, z = 13 + Math.random() * 4; if (!OBST.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1)) return { x, z }; }
  return { x: 0, z: 15 };
}

// ---------- le début et la fin (c'est l'hôte qui décide) ----------
function lancerCombat() { // l'hôte : on tire l'Oni au sort et on part
  if (!partie || !partie.estHote()) return;
  const js = partie.joueurs(); if (!js.length) return;
  const volontaires = js.filter(j => j.estMoi ? C.veutBoss : partie.etatLisse(j.id)?.vb);
  const liste = volontaires.length ? volontaires : js;
  const boss = liste[Math.floor(Math.random() * liste.length)].id;
  const D = defiDuWeekEnd();
  const d = { boss, duree: DUREE_PARTIE, n: js.length, defi: D ? D.id : '' };
  phase = 'arene'; partie.envoyer('debut', d); commencer(d);
}
function commencer(d) {
  if (!d || typeof d.boss !== 'string') return;
  C.enCours = true; C.fini = false; C.boss = d.boss; C.role = d.boss === partie.id ? 'boss' : 'combattant';
  C.finA = horloge + (+d.duree || DUREE_PARTIE); C.kos = 0; C.sup = 0; C.degats = 0; C.touches = 0; C.invisA = 0; C.bouclierA = 0; C.chargeT = 0;
  for (const k in C.recharge) C.recharge[k] = 0; C.duree = {}; C.combo = 0; C.dash = null; C.bond = null; C.occupeA = 0; C.p2 = false; C.esquiveA = 0; moi.h = 0; viderAlertes();
  const n = Math.max(1, (+d.n || 2) - 1); // le nombre de combattants
  C.seul = n === 1; C.releve = 0; C.releves = 0;
  C.bonus = bonusArbre(moi.pe);
  C.defi = ['brouillard', 'enrage', 'esprit'].includes(d.defi) ? d.defi : '';
  C.pvMax = C.role === 'boss' ? Math.round((ONI.vieBase + ONI.vieParJoueur * n) * (C.defi === 'enrage' ? 0.75 : 1)) : Math.round(vieMax(moi.pe) * C.bonus.vie);
  moi.pv = C.pvMax; moi.ko = false; moi.role = C.role;
  if (C.role === 'boss') { if (monSam) scene.remove(monSam.g); monSam = Object.assign(construireOni(), { div: monSam.div }); scene.add(monSam.g); cam.dist = 13; }
  else { changerMonModele(); cam.dist = 7.2; }
  const p = departCombat(C.role); moi.x = p.x; moi.z = p.z; moi.a = C.role === 'boss' ? 0 : Math.PI;
  cam.yaw = C.role === 'boss' ? Math.PI : 0;
  aller('arene', true);
  $('combat').classList.remove('cache'); document.body.classList.toggle('est-boss', C.role === 'boss');
  majAides(); construireBarre();
  if (C.defi === 'brouillard') scene.fog = new THREE.Fog(AMBIANCES.arene.fond, 3, 20);
  { const jb = partie.joueurs().find(j => j.id === C.boss); const r = $('revelation'); $('rev-nom').textContent = C.role === 'boss' ? 'TOI !' : (jb ? jb.nom : '…') + ' !'; r.classList.remove('cache'); r.classList.remove('montre'); void r.offsetWidth; r.classList.add('montre'); PRESS.secousse = 0.8; setTimeout(() => r.classList.add('cache'), 2600); }
  const nomDefi = C.defi ? '<br><small>' + ({ brouillard: '🌫 Défi : Nuit de brouillard', enrage: '😡 Défi : Oni enragé', esprit: '✨ Défi : Esprit combatif' })[C.defi] + '</small>' : '';
  setTimeout(() => montrer((C.role === 'boss' ? '👹 TU ES L’ONI !<br>Écrase-les tous, ou tiens 3 minutes.<br><small>Tes attaques sont les boutons en bas à droite. À la moitié de ta vie : PHASE 2 !</small>' : '⚔ L’Oni est là !<br>Unissez-vous pour l’abattre avant 3 minutes.<br><small>Zone rouge au sol = son attaque arrive : sors-en ou fais une esquive 💨 (' + nomTouche(T.esquive) + ')</small>') + nomDefi, 3000), 2400);
  envoyer();
}
function verifierFin() { // l'hôte, toutes les demi-secondes
  if (!C.enCours || C.fini || !partie.estHote()) return;
  const js = partie.joueurs(), etat = j => j.estMoi ? { pv: moi.pv, b: C.role === 'boss' ? 1 : 0, ko: moi.ko ? 1 : 0 } : partie.etatLisse(j.id) || {};
  const bossJ = js.find(j => j.id === C.boss);
  if (!bossJ || (etat(bossJ).b && etat(bossJ).pv <= 0)) return annoncerFin('samourais');
  if (horloge >= C.finA) return annoncerFin('oni');
  const combattants = js.filter(j => j.id !== C.boss);
  if (combattants.length && combattants.every(j => etat(j).ko)) annoncerFin('oni');
}
function annoncerFin(gagnant) { const d = { gagnant }; partie.envoyer('fin', d); finCombat(d); }
function finCombat(d) {
  if (!C.enCours || C.fini) return;
  C.fini = true;
  const gagne = (d.gagnant === 'oni') === (C.role === 'boss');
  const temps = Math.max(0, Math.round(DUREE_PARTIE - (C.finA - horloge)));
  $('fin-titre').textContent = gagne ? 'VICTOIRE' : 'DÉFAITE';
  $('fin-titre').className = gagne ? 'gagne' : 'perdu';
  $('fin-sous').textContent = d.gagnant === 'oni' ? (C.role === 'boss' ? 'Les samouraïs n’ont rien pu faire.' : 'L’Oni a gagné…') : (C.role === 'boss' ? 'Les samouraïs t’ont abattu.' : 'L’Oni est tombé !');
  $('fin-stats').textContent = C.role === 'boss' ? `Temps : ${Math.floor(temps / 60)} min ${String(temps % 60).padStart(2, '0')}` : `Dégâts à l’Oni : ${C.degats} · Coups : ${C.touches} · À terre : ${C.kos} fois · Amis relevés : ${C.releves || 0}`;
  $('fin').classList.remove('cache');
  if (document.pointerLockElement) document.exitPointerLock();
  recompenser(gagne);
  if (partie.estHote()) setTimeout(() => { if (partie && C.fini) retourLobby(); }, 9000);
}
function retourLobby() { if (!partie || !partie.estHote()) return; phase = 'lobby'; partie.envoyer('phase', 'lobby'); quitterCombat(); aller('lobby'); }
function quitterCombat() {
  C.enCours = false; C.fini = false; C.boss = null; C.role = 'combattant'; moi.ko = false; moi.role = 'combattant';
  $('combat').classList.add('cache'); $('fin').classList.add('cache'); document.body.classList.remove('est-boss');
  for (const p of PROJ) scene.remove(p.m); PROJ.length = 0; for (const z of ZONES) scene.remove(z.m); ZONES.length = 0; viderAlertes();
  C.p2 = false; C.bond = null; C.dash = null; moi.h = 0; C.releve = 0;
  for (const o of autres.values()) if (o.anneauKO) o.anneauKO.visible = false; $('releve-txt').classList.add('cache'); $('releve-txt').dataset.t = ''; $('alerte-txt').classList.add('cache');
  if (monSam && monSam.oni) changerMonModele(); else if (monSam) monSam.ko = 0;
  cam.dist = 7.2; construireBarre();
}
$('fin-lobby').onclick = () => { if (partie && partie.estHote()) retourLobby(); else montrer('L’hôte va ramener tout le monde au lobby…', 1500); };

// ---------- le combat à chaque image ----------
function majCombat(dt) {
  if (!C.enCours) return;
  // mon retour après être tombé
  if (moi.ko && C.role === 'combattant') {
    monSam.ko = Math.min(1, (monSam.ko || 0) + dt * 3);
    // des amis debout près de moi ? (c'est moi qui compte, comme pour les dégâts)
    let aides = 0; for (const [id, o] of autres) { if (id === C.boss || o.px == null) continue; const e = partie.etatLisse(id); if (e && e.l === 'arene' && !e.b && !e.ko && Math.hypot(o.px - moi.x, o.pz - moi.z) < RELEVE.rayon) aides++; }
    C.releve = aides ? C.releve + dt / RELEVE.duree * (1 + 0.5 * (aides - 1)) : Math.max(0, C.releve - dt * 0.25);
    if (C.releve >= 1) relever(); else if (horloge >= C.revientA) revenir();
  }
  // je peux relever un ami à terre : l'indication
  { let txt = ''; C.enReleve = false;
    if (C.role === 'combattant' && !moi.ko) for (const [id, o] of autres) {
      if (id === C.boss || o.px == null) continue; const e = partie.etatLisse(id); if (!e || !e.ko || e.l !== 'arene') { if (o.vuKO && e && !e.ko && o.vuPres) { C.releves++; fxChiffre(o.px, 2.8, o.pz, '💚 Tu l’as relevé !', '#7dffb0'); } o.vuKO = false; o.vuPres = false; continue; }
      const dist = Math.hypot(o.px - moi.x, o.pz - moi.z); o.vuKO = true; o.vuPres = dist < RELEVE.rayon + 0.5; if (dist < RELEVE.rayon) C.enReleve = true;
      if (dist < 9 && !txt) { const nom = partie.joueurs().find(x => x.id === id)?.nom || 'ton ami', p = Math.round(clamp(+e.rv || 0, 0, 1) * 100); txt = (dist < RELEVE.rayon ? '💚 Tu relèves ' + nom + '… reste près de lui (⚠ tu prends 2× plus de dégâts)' : '💚 ' + nom + ' est à terre : va près de lui pour le relever') + '<i><s style="width:' + p + '%"></s></i>'; }
      if (!o.anneauKO) { o.anneauKO = new THREE.Mesh(new THREE.RingGeometry(RELEVE.rayon - 0.15, RELEVE.rayon, 40), mAlerte('#7dffb0', 0.5)); o.anneauKO.rotation.x = -Math.PI / 2; scene.add(o.anneauKO); }
      o.anneauKO.visible = true; o.anneauKO.position.set(o.px, 0.14, o.pz); o.anneauKO.material.opacity = 0.35 + Math.sin(horloge * 5) * 0.15; o.anneauFrame = horloge;
    }
    for (const o of autres.values()) if (o.anneauKO && o.anneauFrame !== horloge) o.anneauKO.visible = false;
    if (moi.ko && C.role === 'combattant' && C.releve > 0.01) txt = '💚 Un ami te relève…<i><s style="width:' + Math.round(C.releve * 100) + '%"></s></i>';
    const rt = $('releve-txt'); if (rt.dataset.t !== txt) { rt.dataset.t = txt; rt.innerHTML = txt; rt.classList.toggle('cache', !txt); } }
  // la charge de l'Oni : il fonce tout droit
  if (C.role === 'boss' && C.chargeT > 0) { C.chargeT -= dt; bouger(Math.sin(C.chargeDir), Math.cos(C.chargeDir), dt, ONI_ATT.charge.longueur / ONI_ATT.charge.duree); moi.a = C.chargeDir; }
  // le bond de l'Oni : il vole jusqu'à sa cible
  if (C.role === 'boss' && C.bond) { const B = C.bond, k = Math.min(1, (horloge - B.t0) / B.duree); moi.x = B.x0 + (B.tx - B.x0) * k; moi.z = B.z0 + (B.tz - B.z0) * k; moi.h = Math.sin(k * Math.PI) * ONI_ATT.bond.hauteur; if (k >= 1) { moi.h = 0; C.bond = null; bouger(0, 0, 0); } }
  // la phase 2 : c'est l'Oni qui la déclenche (il connaît sa vie) et prévient tout le monde
  if (C.role === 'boss' && !C.p2 && moi.pv > 0 && moi.pv <= C.pvMax * 0.5) { partie.envoyer('oni', { k: 'p2' }); passerPhase2(); }
  if (C.role !== 'boss' && !C.p2 && C.boss) { const e = partie.etatLisse(C.boss); if (e && e.p2) passerPhase2(); }
  if (C.p2) { const sb = C.role === 'boss' ? monSam : autres.get(C.boss)?.sam; if (sb) { enRage(sb); if (sb.aura) { sb.aura.material.opacity = 0.3 + Math.sin(horloge * 6) * 0.15; sb.aura.rotation.z += dt; } } }
  // l'indication : je suis dans une zone rouge
  $('alerte-txt').classList.toggle('cache', !enDanger());
  // la Kunoichi invisible
  const invis = horloge < C.invisA; monSam.g.traverse(o => { if (o.material && o.material.opacity !== undefined && !o.material.isMeshBasicMaterial) { o.material.transparent = invis; o.material.opacity = invis ? 0.35 : 1; } });
  // l'affichage
  const reste = Math.max(0, C.finA - horloge);
  $('chrono').textContent = Math.floor(reste / 60) + ':' + String(Math.floor(reste % 60)).padStart(2, '0');
  $('chrono').classList.toggle('urgent', reste < 30);
  const b = C.role === 'boss' ? { pv: moi.pv, pm: C.pvMax } : (C.boss && partie.etatLisse(C.boss)) || null;
  if (b && b.pm) { $('vie-oni').style.width = clamp(b.pv / b.pm * 100, 0, 100) + '%'; $('vie-oni-txt').textContent = Math.max(0, Math.round(b.pv)) + ' / ' + b.pm; }
  $('ma-vie').style.width = clamp(moi.pv / C.pvMax * 100, 0, 100) + '%'; $('ma-vie-txt').textContent = Math.max(0, Math.round(moi.pv)) + ' / ' + C.pvMax;
  if (C.role === 'boss') $('ma-jauge').style.width = (100 - clamp((C.recharge.charge - horloge) / (C.duree.charge || 1) * 100, 0, 100)) + '%';
  else $('ma-jauge').style.width = (C.sup * 100) + '%';
  document.body.classList.toggle('danger', C.role === 'combattant' && moi.pv <= C.pvMax * 0.35 && !moi.ko);
  if (moi.ko && C.role === 'combattant') $('ko-txt').textContent = 'Tu reviens dans ' + Math.ceil(C.revientA - horloge) + ' s (ou un ami te relève)'; else $('ko-txt').textContent = '';
}

// dans le lobby, le clic fait juste un petit coup « pour rire » (sans dégâts)
function coupDeLobby() {
  if (horloge < C.recharge.att) return; C.recharge.att = horloge + 0.45;
  monSam.coup = 1; monSam.coupN = 1;
  { const dx = MANNEQUIN.x - moi.x, dz = MANNEQUIN.z - moi.z; if (Math.hypot(dx, dz) < 4) moi.a = Math.atan2(dx, dz); } // il vise le mannequin s'il est tout près
  fxArc(moi.x, moi.z, moi.a, 2.4, 0.9, '#ffffff');
  { const dx = MANNEQUIN.x - moi.x, dz = MANNEQUIN.z - moi.z, d = Math.hypot(dx, dz); let e = Math.atan2(dx, dz) - moi.a; e = Math.atan2(Math.sin(e), Math.cos(e));
    if (d < 3.2 && Math.abs(e) < 1.1) { const K = KITS[moi.pe] || KITS.ronin, b = bonusArbre(moi.pe); const deg = Math.round(K.att.degats * b.degats); MANNEQUIN.t = 1; fxChiffre(MANNEQUIN.x, 2.6, MANNEQUIN.z, '-' + deg, '#ffd36a'); partie.envoyer('mannequin', deg); } }
  partie.envoyer('att', { k: 'lobby', pe: moi.pe, x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: +moi.a.toFixed(3) });
}

// les récompenses de fin de partie
function recompenser(gagne) {
  const r = finDePartie({ gagne, role: C.role, pe: moi.pe, degats: C.degats, kos: C.kos, defi: C.defi });
  const z = $('fin-recomp'); z.textContent = '';
  const puce = t => z.appendChild(el('span', 'recomp', t));
  puce((r.honneur >= 0 ? '+' : '') + r.honneur + ' honneur'); if (r.yens) puce('+' + r.yens + ' ¥');
  if (r.omamori) { const b = el('button', 'btn', '🧧 Ouvrir ' + (r.omamori > 1 ? 'tes ' + r.omamori + ' Omamori' : 'ton Omamori')); b.onclick = () => { dessinerOmamori(true); ouvrir('f-omamori'); }; z.appendChild(b); }
  for (const A of r.succes) puce('🏅 Succès : ' + A.nom);
  if (r.serie > 1) puce('🔥 Série de ' + r.serie);
  if (r.nouveauRang) puce(r.nouveauRang.icone + ' Nouveau rang : ' + r.nouveauRang.nom + ' !');
  if (r.nouveauRang) aFeter = 'rang'; else if (gagne) aFeter = 'victoire';
  for (const q of r.quetesFinies) puce('🎯 Quête finie : ' + q);
  majProfil(); envoyer();
}

// =====================================================================
// LES COMMANDES et LA CAMÉRA (celles de Post Aurum)
// =====================================================================
const touches = new Set();
const cam = { yaw: 0, pitch: 0.3, dist: 7.2, dernierTour: -99 };
const souris = { verrou: false, essai: false, glisse: false, bouge: 0 };
const joy = { x: 0, y: 0, id: null };
let horloge = 0;
function tourner(dx, dy, k) { k *= R.sensi; cam.dernierTour = horloge; cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + (R.inverser ? -dy : dy) * k, -0.15, 1.2); }

addEventListener('keydown', e => {
  if (!partie || e.target.tagName === 'INPUT' || enAttenteTouche) return;
  touches.add(e.code); const a = actionDe(e.code);
  if (a || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (a === 'emotes') $('b-geste').click(); else if (a === 'messages') $('b-msg').click(); else if (a && CLE_ONI[a]) utiliser(a);
});
addEventListener('keyup', e => touches.delete(e.code));
addEventListener('blur', () => { touches.clear(); tenus.clear(); });
const toile = $('scene');
toile.addEventListener('contextmenu', e => e.preventDefault());
// (29/11) la souris ne sert plus à bouger ni à tourner la caméra : seulement à cliquer sur les boutons d'attaque. La molette zoome.
addEventListener('wheel', e => { if (partie) cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * 0.8, 3.5, C.role === 'boss' ? 22 : 16); }, { passive: true });

// ---------- les BOUTONS D'ATTAQUE (en bas à droite, sur ordinateur et téléphone) ----------
const tenus = new Set(); // les boutons qu'on garde appuyés (l'attaque : on maintient pour enchaîner)
function utiliser(id) {
  if (!partie) return;
  if (!C.enCours) { if (id === 'attaque') attaquer(); else if (id === 'esquive') esquiver(); return; } // dans le lobby
  if (C.role === 'boss') { attaqueOni(id === 'attaque' ? 'massue' : id === 'esquive' ? 'bond' : id === 'super' ? 'charge' : id); return; }
  if (id === 'attaque') attaquer(); else if (id === 'esquive') esquiver(); else if (id === 'super') superAttaque();
}
let roleBarre = '';
function construireBarre() {
  const box = $('capacites'); box.textContent = '';
  const role = C.enCours && C.role === 'boss' ? 'boss' : 'combattant'; roleBarre = role;
  const liste = CAPA[role].filter(c => C.enCours || c.id !== 'super');
  // la disposition : le gros bouton dans le coin, les autres en arc de cercle autour (comme sur téléphone)
  const petits = liste.filter(c => !c.grand), places = [];
  const anneau1 = petits.length <= 2 ? [12, 78] : [4, 46, 88], anneau2 = [18, 54, 90];
  petits.forEach((c, i) => { const [r0, phi] = i < anneau1.length ? [108, anneau1[i]] : [180, anneau2[i - anneau1.length]]; places.push([r0, phi]); });
  let ip = 0;
  for (const c of liste) {
    const b = el('button', 'capa' + (c.grand ? ' grand' : '')); b.dataset.id = c.id; b.setAttribute('aria-label', c.nom);
    if (c.img) { const im = document.createElement('img'); im.src = 'img/' + c.img + '.webp'; im.alt = ''; b.appendChild(im); } else b.appendChild(el('span', 'capa-ico', c.txt));
    b.appendChild(el('b', 'capa-cd')); b.appendChild(el('kbd', 'capa-touche', nomTouche(T[c.id]))); b.appendChild(el('small', 'capa-nom', c.nom));
    const taille = c.grand ? 96 : 64, centre = [70, 78];
    let rx = centre[0] - taille / 2, ry = centre[1] - taille / 2;
    if (!c.grand) { const [r0, phi] = places[ip++], p = phi * Math.PI / 180; rx = centre[0] + r0 * Math.sin(p) - taille / 2; ry = centre[1] + r0 * Math.cos(p) - taille / 2; }
    b.style.right = rx + 'px'; b.style.bottom = ry + 'px';
    const appui = e => { e.preventDefault(); e.stopPropagation(); tenus.add(c.id); b.classList.add('appuye'); utiliser(c.id); };
    const lache = () => { tenus.delete(c.id); b.classList.remove('appuye'); };
    b.addEventListener('pointerdown', appui); b.addEventListener('pointerup', lache); b.addEventListener('pointerleave', lache); b.addEventListener('pointercancel', lache);
    b.addEventListener('contextmenu', e => e.preventDefault());
    box.appendChild(b);
  }
  majBarre(true);
}
const cacheBarre = new Map();
function etatCapa(id) { // { reste (s), frac (0..1 : la part qui reste à attendre), verrou, pret }
  if (C.role === 'boss' && C.enCours) {
    const c = CAPA.boss.find(x => x.id === id); if (c && c.p2 && !C.p2) return { verrou: true };
    const cle = CLE_ONI[id], reste = Math.max(0, C.recharge[cle] - horloge); return { reste, frac: reste / (C.duree[cle] || 1), pret: reste <= 0 };
  }
  if (id === 'super') return { frac: 1 - C.sup, pct: Math.floor(C.sup * 100), pret: C.sup >= 1 };
  const cle = id === 'attaque' ? 'att' : 'esq', reste = Math.max(0, C.recharge[cle] - horloge); return { reste, frac: reste / (C.duree[cle] || 1), pret: reste <= 0 };
}
function majBarre(force) {
  const role = C.enCours && C.role === 'boss' ? 'boss' : 'combattant'; if (role !== roleBarre) { construireBarre(); return; }
  for (const b of $('capacites').children) {
    const id = b.dataset.id, s = etatCapa(id);
    const txt = s.verrou ? '🔒' : s.pct != null && !s.pret ? s.pct + '%' : s.reste > 0.05 && id !== 'attaque' ? Math.ceil(s.reste) + '' : '';
    const p = s.verrou ? 100 : Math.round(clamp(s.frac || 0, 0, 1) * 100);
    const cle = txt + '|' + p + '|' + !!s.pret + '|' + !!s.verrou;
    if (!force && cacheBarre.get(b) === cle) continue; cacheBarre.set(b, cle);
    b.querySelector('.capa-cd').textContent = txt; b.style.setProperty('--p', p + '%');
    b.classList.toggle('pret', !!s.pret && id !== 'attaque'); b.classList.toggle('verrou', !!s.verrou); b.classList.toggle('attend', p > 0 && !s.pret);
  }
}
construireBarre();
// téléphone : la manette à gauche, glisser à droite pour tourner la caméra, le bouton ⚔
{
  const manette = $('manette'), bouton = manette.firstElementChild, vue = { id: null, x: 0, y: 0 };
  const centre = () => { const r = manette.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
  const bougerJoy = t => { const [cx, cy, r] = centre(); let dx = (t.clientX - cx) / r, dy = (t.clientY - cy) / r; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joy.x = dx; joy.y = dy; bouton.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; };
  manette.addEventListener('touchstart', e => { const t = e.changedTouches[0]; joy.id = t.identifier; bougerJoy(t); e.preventDefault(); }, { passive: false });
  addEventListener('touchstart', e => { if (!partie) return; for (const t of e.changedTouches) if (t.identifier !== joy.id && vue.id === null && t.clientX > innerWidth * 0.4 && !t.target.closest('button,#manette,#salon,.hud')) { vue.id = t.identifier; vue.x = t.clientX; vue.y = t.clientY; } }, { passive: true });
  addEventListener('touchmove', e => {
    if (!partie) return;
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) bougerJoy(t);
      else if (t.identifier === vue.id) { tourner(t.clientX - vue.x, t.clientY - vue.y, 0.007); vue.x = t.clientX; vue.y = t.clientY; }
    }
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  const fin = e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; bouton.style.transform = ''; } if (t.identifier === vue.id) vue.id = null; } };
  addEventListener('touchend', fin); addEventListener('touchcancel', fin);
}

function bouger(dx, dz, dt, vitesse) {
  const L = moi.lieu === 'lobby', V = vitesse || (C.role === 'boss' && C.enCours ? ONI.vitesse * (C.defi === 'enrage' ? 1.3 : 1) * (C.p2 ? 1.2 : 1) : VITESSE * (C.enCours && C.bonus ? C.bonus.vitesse : 1)), taille = C.role === 'boss' && C.enCours ? 1.7 : 0.55;
  const cx = L ? LOBBY.x : 0, cz = L ? LOBBY.z : 0, hl = (L ? LOBBY.l : MONDE.l) / 2 - 0.8, hh = (L ? LOBBY.h : MONDE.h) / 2 - 0.8;
  moi.x = clamp(moi.x + dx * V * dt, cx - hl, cx + hl); moi.z = clamp(moi.z + dz * V * dt, cz - hh, cz + hh);
  for (const o of (L ? OBST_L : OBST)) { const ddx = moi.x - o.x, ddz = moi.z - o.z, d = Math.hypot(ddx, ddz), m = o.r + taille; if (d < m && d > 1e-4) { moi.x = o.x + ddx / d * m; moi.z = o.z + ddz / d * m; } }
}
function envoyer() {
  if (!partie) return;
  const hote = partie.estHote();
  partie.monEtat({ x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: +moi.a.toFixed(2), pv: Math.max(0, Math.round(moi.pv)), pm: C.enCours ? C.pvMax : PV_MAX, l: moi.lieu, pr: pret ? 1 : 0, pe: moi.pe, sk: moi.sk,
    rg: rangDe(honneurDe(moi.pe)).icone, sr: profil.serie || 0,
    b: C.enCours && C.role === 'boss' ? 1 : 0, p2: C.enCours && C.role === 'boss' && C.p2 ? 1 : 0, h: moi.h ? +moi.h.toFixed(2) : 0, ko: moi.ko ? 1 : 0, rv: moi.ko && C.releve ? +C.releve.toFixed(2) : 0, vb: C.veutBoss ? 1 : 0, iv: horloge < C.invisA ? 1 : 0,
    ph: hote ? phase : undefined, bs: hote && C.enCours ? C.boss : undefined, fa: hote && C.enCours ? Math.max(1, Math.round(C.finA - horloge)) : undefined });
}

// la caméra (Post Aurum) : derrière le héros, revient doucement derrière quand il court sur le côté, passe devant les murs
const camPos = new THREE.Vector3(), cible = new THREE.Vector3(), voulu = new THREE.Vector3(), dirCam = new THREE.Vector3();
const rayCam = new THREE.Raycaster();
let camSauter = true, ancX = 0, ancZ = 0;
function majCamera(dt) {
  cible.set(moi.x, C.role === 'boss' && C.enCours ? 4.6 : 1.5, moi.z);
  const mdx = moi.x - ancX, mdz = moi.z - ancZ; ancX = moi.x; ancZ = moi.z;
  const mv = Math.hypot(mdx, mdz) / Math.max(dt, 1e-3);
  if (mv > 1.2 && mv < 40 && horloge - cam.dernierTour > 1.2) {
    let d = Math.atan2(mdx, mdz) + Math.PI - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) < 2.2) cam.yaw += d * Math.min(1, dt * 0.5 * Math.min(1, mv / VITESSE));
  }
  voulu.set(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist).add(cible);
  if (voulu.y < 0.6) voulu.y = 0.6;
  // un mur entre le héros et la caméra : elle passe devant
  dirCam.copy(voulu).sub(cible); const L = dirCam.length(); dirCam.divideScalar(L);
  rayCam.set(cible, dirCam); rayCam.near = 0.25; rayCam.far = L;
  const h = rayCam.intersectObjects(SOLIDES, true)[0];
  let coince = false; if (h) { voulu.copy(cible).addScaledVector(dirCam, Math.max(0.7, h.distance - 0.35)); coince = true; }
  if (camSauter || coince && camPos.distanceTo(cible) > voulu.distanceTo(cible)) { camPos.copy(voulu); camSauter = false; } else camPos.lerp(voulu, Math.min(1, dt * 10));
  camera.position.copy(camPos); camera.lookAt(cible);
  if (PRESS.secousse > 0) { const k = PRESS.secousse * PRESS.secousse * 0.35; camera.position.x += (Math.random() - .5) * k; camera.position.y += (Math.random() - .5) * k; camera.rotation.z += (Math.random() - .5) * k * 0.15; PRESS.secousse = Math.max(0, PRESS.secousse - dt * 1.6); }
}

// =====================================================================
// LA BOUCLE
// =====================================================================
function redim() { renderer.setSize(innerWidth, innerHeight, false); horreur.redim(); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 70 : 60; camera.updateProjectionMatrix(); }
addEventListener('resize', redim); redim();
const proj = new THREE.Vector3();
function placerEtiquette(div, x, z, pct, haut) {
  if (!R.noms) { div.style.display = 'none'; return; }
  proj.set(x, haut || 2.9, z).project(camera);
  if (proj.z > 1 || proj.z < -1) { div.style.display = 'none'; return; }
  div.style.display = ''; div.style.left = ((proj.x + 1) / 2 * innerWidth) + 'px'; div.style.top = ((1 - proj.y) / 2 * innerHeight) + 'px';
  div.lastChild.firstChild.style.width = clamp(pct, 0, 100) + '%';
}

let avant = performance.now(), envoiT = 0, tLente = 0, tSuivre = 0, nbImages = 0, tFps = 0;
function boucle(t) {
  requestAnimationFrame(boucle);
  const dt = Math.min(0.05, (t - avant) / 1000); avant = t; horloge += dt;
  nbImages++; if (t - tFps > 1000) { if (R.fps) $('fps').textContent = nbImages + ' FPS'; nbImages = 0; tFps = t; }
  if (partie && moi && monSam) {
    let ix = 0, iz = 0;
    if (touches.has(T.avancer)) iz += 1;
    if (touches.has(T.reculer)) iz -= 1;
    if (touches.has(T.gauche)) ix -= 1;
    if (touches.has(T.droite)) ix += 1;
    // tourner la caméra avec le clavier (par défaut : les flèches)
    const tx = (touches.has(T.camDroite) ? 1 : 0) - (touches.has(T.camGauche) ? 1 : 0), ty = (touches.has(T.camBas) ? 1 : 0) - (touches.has(T.camHaut) ? 1 : 0);
    if (tx || ty) tourner(tx * 2.6 * dt, ty * 1.3 * dt, 1);
    if (joy.x || joy.y) { ix = joy.x; iz = -joy.y; }
    let l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; l = 1; }
    // la direction est donnée par la caméra (comme dans Post Aurum)
    const avX = -Math.sin(cam.yaw), avZ = -Math.cos(cam.yaw), drX = -avZ, drZ = avX;
    const dx = avX * iz + drX * ix, dz = avZ * iz + drZ * ix;
    const bloque = moi.ko || C.fini || C.chargeT > 0 || !!C.bond || !!C.dash || (C.role === 'boss' && C.enCours && horloge < C.occupeA), Vmax = C.role === 'boss' && C.enCours ? ONI.vitesse : VITESSE;
    const vit = l > 0.12 && !bloque ? Vmax * l : 0;
    dirMarche = l > 0.12 ? { x: dx, z: dz } : { x: 0, z: 0 };
    if (C.dash) { C.dash.t -= dt; bouger(C.dash.dx, C.dash.dz, dt, 28); if (C.dash.t <= 0) C.dash = null; } // la ruée de l'esquive
    if (tenus.has('attaque') || touches.has(T.attaque)) utiliser('attaque'); // maintenir = enchaîner les coups
    majBarre(); majAlertes(dt);
    if (vit) { bouger(dx, dz, dt); const a = Math.atan2(dx, dz); let d = a - moi.a; d = Math.atan2(Math.sin(d), Math.cos(d)); moi.a += d * Math.min(1, dt * 14); }
    monSam.g.position.set(moi.x, (moi.lieu === 'lobby' ? 0.15 : 0) + (moi.h || 0), moi.z); monSam.g.rotation.y = moi.a; animer(monSam, vit, dt);
    if (rougir > 0) { rougir -= dt; monSam.corps.material.emissive.set(rougir > 0 ? '#ff2020' : '#000000'); }
    if (t - envoiT > 45) { envoiT = t; envoyer(); }
    majCombat(dt);
    placerEtiquette(monSam.div, moi.x, moi.z, moi.pv / (C.enCours ? C.pvMax : PV_MAX) * 100, monSam.oni ? 7.6 : 2.9);
    for (const [id, o] of autres) {
      const e = partie.etatLisse(id);
      if (!e || typeof e.x !== 'number' || typeof e.z !== 'number' || e.l !== moi.lieu) { if (o.sam) o.sam.g.visible = false; o.div.style.display = 'none'; o.px = null; continue; }
      const pe = e.b ? 'oni' : TOUS_PERSOS.some(p => p.id === e.pe) ? e.pe : 'ronin', sk = 'base'; // (pas de skins pour l'instant)
      if (!o.sam || o.pe !== pe || o.sk !== sk) { if (o.sam) scene.remove(o.sam.g); o.sam = pe === 'oni' ? construireOni() : construire(pe, sk); o.pe = pe; o.sk = sk; scene.add(o.sam.g); } // il a changé de personnage (ou c'est l'Oni)
      o.sam.ko = e.ko ? Math.min(1, (o.sam.ko || 0) + dt * 3) : 0;
      const invisible = !!e.iv; o.sam.g.traverse(m => { if (m.material && !m.material.isMeshBasicMaterial) { m.material.transparent = invisible; m.material.opacity = invisible ? (C.role === 'boss' ? 0.08 : 0.4) : 1; } });
      const x = clamp(e.x, -MONDE.l, MONDE.l), z = clamp(e.z, -MONDE.h, LOBBY.z + LOBBY.h);
      const v = o.px == null ? 0 : Math.hypot(x - o.px, z - o.pz) / Math.max(dt, 0.001);
      o.px = x; o.pz = z; o.sam.g.visible = true; o.sam.g.position.set(x, (e.l === 'lobby' ? 0.15 : 0) + clamp(+e.h || 0, 0, 10), z); o.sam.g.rotation.y = +e.a || 0;
      animer(o.sam, Math.min(v, VITESSE), dt);
      if (e.iv && C.role === 'boss') o.div.style.display = 'none'; else placerEtiquette(o.div, x, z, (+e.pv || 0) / (+e.pm || PV_MAX) * 100, e.b ? 7.6 : 2.9);
    }
    if (!partie.estHote() && t - tSuivre > 400) { // on suit l'hôte (si on a raté son message)
      tSuivre = t; const h = partie.joueurs().find(j => j.estHote); const e = h && partie.etatLisse(h.id);
      if (e && e.ph === 'arene' && !C.enCours && typeof e.bs === 'string') commencer({ boss: e.bs, duree: +e.fa || DUREE_PARTIE, n: partie.joueurs().length });
      else if (e && e.ph === 'lobby' && moi.lieu !== 'lobby') { quitterCombat(); aller('lobby'); }
    }
    if (t - tLente > 500) { tLente = t; verifierFin(); majJoueurs(partie.joueurs()); $('ping').textContent = partie.estHote() ? 'hôte' : (partie.ping == null ? '…' : partie.ping + ' ms'); }
    majCamera(dt);
    soleil.position.set(moi.x - 14, 28, moi.z + 10); soleil.target.position.set(moi.x, 0, moi.z);
  } else {
    // l'accueil : la caméra regarde ton personnage sur l'estrade, il tourne doucement
    if (vitrine) {
      if (vitrine.arrivee > 0) { vitrine.arrivee = Math.max(0, vitrine.arrivee - dt * 2.2); const k = vitrine.arrivee; vitrine.g.position.y = 0.35 + k * k * 3; const ec = k < 0.15 ? 1 - Math.sin(k / 0.15 * Math.PI) * 0.12 : 1; vitrine.g.scale.set(1.25 / Math.sqrt(ec), 1.25 * ec, 1.25 / Math.sqrt(ec)); }
      vitrine.g.rotation.y = Math.sin(horloge * 0.4) * 0.35;
      if (horloge > prochainGeste) { geste(vitrine); prochainGeste = horloge + 7 + Math.random() * 5; } // de temps en temps, il fait son geste tout seul
      animer(vitrine, 0, dt);
    }
    const large = camera.aspect < 1;
    const resp = Math.sin(horloge * 0.6) * 0.08; // la caméra « respire » doucement
    camera.position.set(VITRINE.x + (large ? 0 : -1.2) + resp, (large ? 2.6 : 2.4) + resp * 0.5, VITRINE.z + (large ? 9.5 : 6.5)); camera.lookAt(VITRINE.x + (large ? 0 : -1.2), large ? 1.7 : 1.5, VITRINE.z);
    soleil.position.set(VITRINE.x - 10, 20, VITRINE.z + 10); soleil.target.position.set(VITRINE.x, 0, VITRINE.z);
  }
  majAmbiance(dt, horloge); majPression(dt, horloge); majEffets(dt); majConfettis(dt);
  if (GONG.t > 0 && GONG.m) { GONG.t = Math.max(0, GONG.t - dt * 0.6); GONG.m.rotation.z = Math.sin(GONG.t * 20) * 0.3 * GONG.t; GONG.m.material.emissiveIntensity = 0.5 + GONG.t * 1.5; }
  if (MANNEQUIN.t > 0 && MANNEQUIN.g) { MANNEQUIN.t = Math.max(0, MANNEQUIN.t - dt * 2); MANNEQUIN.g.rotation.x = Math.sin(MANNEQUIN.t * 18) * 0.15 * MANNEQUIN.t; }
  ciel3d.position.copy(camera.position); ciel3d.rotation.y = horloge * 0.004; // les nuages avancent doucement
  // le filtre d'horreur : fort dans l'arène, léger dans le lobby, rien à l'accueil
  const cl = document.body.classList, voulu = !R.horreur ? 0 : cl.contains('arene') ? 1 : cl.contains('en-jeu') ? 0.45 : 0;
  horreur.force += (voulu - horreur.force) * Math.min(1, dt * 1.5);
  horreur.danger += ((R.horreur && cl.contains('danger') ? 1 : 0) - horreur.danger) * Math.min(1, dt * 3);
  horreur.touche = R.horreur ? Math.max(0, Math.min(1, rougir / 0.25)) : 0;
  horreur.rendre(scene, camera, horloge);
}
// (29/11) la musique faite par le code est retirée : on cherchera de vraies musiques
ambiance(heureAmbiance()); appliquerQualite();
setInterval(() => { if (!partie && ambianceActuelle !== heureAmbiance()) ambiance(heureAmbiance()); }, 60000); dessinerReglages(); majVitrine(); majProfil(); requestAnimationFrame(boucle);
// (pour tester et régler le jeu depuis la console du navigateur)
window.samourais = { C, KITS, ONI, ONI_ATT, T, get cam() { return cam; }, get moi() { return moi; } };

majAides();

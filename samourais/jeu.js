// SAMOURAÏS — le test du mode multijoueur en 3D
// Le monde : un petit village japonais vu de dessus (comme Brawl Stars). Chaque joueur est un petit samouraï.
import * as THREE from 'three';
import * as Multi from '../commun/multijoueur.js';

const $ = id => document.getElementById(id);
const TACTILE = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (TACTILE) document.body.classList.add('tactile');
const COULEURS = ['#d9413a', '#f2c45a', '#4aa3ff', '#5fcf7a', '#a774ff', '#ff8a2a', '#ff6fb5', '#f2f2f2'];
const MONDE = { l: 60, h: 40 };      // la taille du terrain
const VITESSE = 7.5;                 // pas par seconde
const PV_MAX = 100;

// ---------------- le menu ----------------
let couleur = COULEURS[Math.floor(Math.random() * COULEURS.length)];
try { $('nom').value = localStorage.getItem('sam_nom') || ''; couleur = localStorage.getItem('sam_couleur') || couleur; } catch (e) {}
for (const c of COULEURS) {
  const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', 'Couleur'); b.setAttribute('aria-pressed', c === couleur);
  b.onclick = () => { couleur = c; for (const x of $('couleurs').children) x.setAttribute('aria-pressed', x === b); };
  $('couleurs').appendChild(b);
}
const dire = t => { $('statut').textContent = t; };
const ERREURS = { hote_introuvable: 'Aucune partie avec ce code. Vérifie le code (et que ton ami est bien dans la partie).', partie_pleine: 'Cette partie est pleine (10 joueurs).', peerjs_absent: 'Pas d’internet ? Le jeu n’a pas pu se charger.', delai: 'La connexion met trop de temps. Vérifie internet et réessaie.', 'network': 'Problème de réseau. Réessaie dans un instant.', 'server-error': 'Le serveur de contact ne répond pas. Réessaie dans un instant.' };
const texteErreur = e => ERREURS[e && (e.message || e.type)] || ERREURS[e && e.type] || ('Erreur : ' + (e && (e.type || e.message) || 'inconnue'));

function infos() {
  const nom = ($('nom').value || '').trim().slice(0, 14) || 'Samouraï';
  try { localStorage.setItem('sam_nom', nom); localStorage.setItem('sam_couleur', couleur); } catch (e) {}
  return { nom, couleur };
}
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

// ---------------- la scène 3D ----------------
const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: !TACTILE, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TACTILE ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3c9a0'); scene.fog = new THREE.Fog('#f3c9a0', 38, 75);
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 200);
scene.add(new THREE.HemisphereLight('#fff1e0', '#5a6b3a', 1.1));
const soleil = new THREE.DirectionalLight('#fff0d8', 2.2);
soleil.position.set(-14, 28, 10); soleil.castShadow = true;
soleil.shadow.mapSize.set(TACTILE ? 1024 : 2048, TACTILE ? 1024 : 2048);
Object.assign(soleil.shadow.camera, { left: -38, right: 38, top: 30, bottom: -30, near: 1, far: 80 });
scene.add(soleil, soleil.target);

const mat = c => new THREE.MeshLambertMaterial({ color: c });
const OBST = [];  // les cercles qui bloquent : { x, z, r }
function poser(objet, x, z, r) { objet.position.set(x, 0, z); scene.add(objet); if (r) OBST.push({ x, z, r }); return objet; }
function ombre(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

// le sol
const sol = new THREE.Mesh(new THREE.PlaneGeometry(MONDE.l + 40, MONDE.h + 40), mat('#7da352'));
sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
const terrain = new THREE.Mesh(new THREE.PlaneGeometry(MONDE.l, MONDE.h), mat('#8db65c'));
terrain.rotation.x = -Math.PI / 2; terrain.position.y = 0.01; terrain.receiveShadow = true; scene.add(terrain);
const chemin = new THREE.Mesh(new THREE.PlaneGeometry(6, MONDE.h), mat('#d8c39a'));
chemin.rotation.x = -Math.PI / 2; chemin.position.y = 0.02; chemin.receiveShadow = true; scene.add(chemin);
const chemin2 = new THREE.Mesh(new THREE.PlaneGeometry(MONDE.l, 4), mat('#d8c39a'));
chemin2.rotation.x = -Math.PI / 2; chemin2.position.set(0, 0.02, 4); chemin2.receiveShadow = true; scene.add(chemin2);
// l'étang
const etang = new THREE.Mesh(new THREE.CircleGeometry(5, 24), new THREE.MeshLambertMaterial({ color: '#4f9fc4' }));
etang.rotation.x = -Math.PI / 2; etang.position.set(19, 0.03, -10); scene.add(etang); OBST.push({ x: 19, z: -10, r: 4.6 });

// les modèles du décor (formes simples : ils seront remplacés par tes assets)
const geoTronc = new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), geoFeuilles = new THREE.IcosahedronGeometry(1.7, 0);
const mTronc = mat('#6b4630'), mRose = mat('#f4a6c4'), mRose2 = mat('#ffc2d8');
function cerisier(x, z) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(geoTronc, mTronc); t.position.y = 1.2; g.add(t);
  for (const [dx, dy, dz, s, m] of [[0, 3, 0, 1, mRose], [0.9, 2.6, 0.5, .7, mRose2], [-0.8, 2.7, -0.4, .75, mRose2]]) { const f = new THREE.Mesh(geoFeuilles, m); f.position.set(dx, dy, dz); f.scale.setScalar(s); g.add(f); }
  g.rotation.y = Math.random() * 6; return poser(ombre(g), x, z, 0.8);
}
const mRouge = mat('#c8332b'), mNoir = mat('#2a2026');
function torii(x, z, rot) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.4, 8), mRouge); p.position.set(s * 2.2, 2.2, 0); g.add(p); }
  const h = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 0.6), mNoir); h.position.y = 4.5; g.add(h);
  const b = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 0.4), mRouge); b.position.y = 3.7; g.add(b);
  g.rotation.y = rot || 0; poser(ombre(g), x, z);
  OBST.push({ x: x - Math.cos(rot || 0) * 2.2, z: z + Math.sin(rot || 0) * 2.2, r: 0.5 }, { x: x + Math.cos(rot || 0) * 2.2, z: z - Math.sin(rot || 0) * 2.2, r: 0.5 });
}
function temple(x, z) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 6), mat('#9a8f86')); base.position.y = 0.3; g.add(base);
  const murs = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.6, 4.4), mat('#efe3cf')); murs.position.y = 1.9; g.add(murs);
  for (const sx of [-3, 3]) for (const sz of [-2, 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.7, 0.35), mRouge); p.position.set(sx * 1.05, 1.95, sz * 1.05); g.add(p); }
  const toit = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 4), mNoir); toit.position.y = 4.4; toit.rotation.y = Math.PI / 4; toit.scale.set(1.25, 1, 0.95); g.add(toit);
  poser(ombre(g), x, z); for (const dx of [-2.2, 0, 2.2]) OBST.push({ x: x + dx, z, r: 2.8 });
}
function lanterne(x, z) {
  const g = new THREE.Group(), pierre = mat('#a8a39b');
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 6), pierre); p.position.y = 0.6; g.add(p);
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), new THREE.MeshLambertMaterial({ color: '#ffe3a1', emissive: '#ffb84d', emissiveIntensity: 0.6 })); l.position.y = 1.5; g.add(l);
  const t = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.5, 4), pierre); t.position.y = 2.05; t.rotation.y = Math.PI / 4; g.add(t);
  return poser(ombre(g), x, z, 0.5);
}
function rocher(x, z, s) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat('#8c8a85')); r.position.y = s * 0.5; r.rotation.set(Math.random(), Math.random(), 0); const g = new THREE.Group(); g.add(r); return poser(ombre(g), x, z, s * 0.9); }
const mBambou = mat('#79b04a');
function bambous(x, z) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) { const h = 4 + Math.random() * 3; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, h, 5), mBambou); b.position.set((Math.random() - .5) * 2.2, h / 2, (Math.random() - .5) * 2.2); b.rotation.z = (Math.random() - .5) * .1; g.add(b); }
  return poser(ombre(g), x, z, 1.4);
}
// la palissade autour du terrain
const mBois = mat('#8a5a3a');
for (let i = -MONDE.l / 2; i <= MONDE.l / 2; i += 2) for (const z of [-MONDE.h / 2, MONDE.h / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), mBois); p.position.set(i, 0.7, z); p.castShadow = true; scene.add(p); }
for (let i = -MONDE.h / 2; i <= MONDE.h / 2; i += 2) for (const x of [-MONDE.l / 2, MONDE.l / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), mBois); p.position.set(x, 0.7, i); p.castShadow = true; scene.add(p); }

temple(0, -12); torii(0, -4.5, 0); torii(0, 13, 0);
for (const [x, z] of [[-8, -14], [8, -14], [-20, -12], [-24, 6], [-14, 14], [12, 15], [24, 8], [26, -16], [-26, -4], [14, -4], [-10, 6]]) cerisier(x, z);
for (const [x, z] of [[-3.5, -6], [3.5, -6], [-3.5, 9], [3.5, 9]]) lanterne(x, z);
for (const [x, z, s] of [[-17, -2, 1.3], [16, 2, 1.1], [7, 11, 0.9], [-22, 16, 1.2], [24, -2, 0.9]]) rocher(x, z, s);
for (const [x, z] of [[-26, -16], [-27, 12], [27, 15], [10, -17]]) bambous(x, z);

// ---------------- le petit lobby : la cour d'un dojo, le soir ----------------
const LOBBY = { x: 0, z: 80, l: 18, h: 12 };
const OBST_L = [];
{
  const g = new THREE.Group(); g.position.set(LOBBY.x, 0, LOBBY.z); scene.add(g);
  const herbe = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), mat('#2f3a2a')); herbe.rotation.x = -Math.PI / 2; herbe.position.y = 0.005; herbe.receiveShadow = true; g.add(herbe);
  const plancher = new THREE.Mesh(new THREE.BoxGeometry(LOBBY.l + 1, 0.3, LOBBY.h + 1), mat('#7a5236')); plancher.position.y = 0.0; plancher.receiveShadow = true; g.add(plancher);
  for (let i = -LOBBY.l / 2; i < LOBBY.l / 2; i += 1.5) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, LOBBY.h + 1), mat('#5c3d28')); l.position.set(i, 0.16, 0); g.add(l); }
  const mur = mat('#efe3cf');
  const fond = new THREE.Mesh(new THREE.BoxGeometry(LOBBY.l + 1, 3.2, 0.4), mur); fond.position.set(0, 1.6, -LOBBY.h / 2 - 0.5); g.add(fond);
  const toitF = new THREE.Mesh(new THREE.BoxGeometry(LOBBY.l + 3, 0.4, 2.4), mNoir); toitF.position.set(0, 3.4, -LOBBY.h / 2 - 0.2); toitF.rotation.x = 0.35; g.add(toitF);
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, LOBBY.h + 1), mur); c.position.set(sx * (LOBBY.l / 2 + 0.5), 0.6, 0); g.add(c); }
  for (let i = -3; i <= 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.3), mRouge); p.position.set(i * 2.8, 1.6, -LOBBY.h / 2 - 0.25); g.add(p); }
  // le gong
  const gong = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.15, 20), new THREE.MeshLambertMaterial({ color: '#c99a2e', emissive: '#4a3208', emissiveIntensity: .5 })); gong.rotation.x = Math.PI / 2; gong.position.set(0, 2.2, -LOBBY.h / 2 + 0.6); g.add(gong);
  for (const sx of [-1.4, 1.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 0.2), mNoir); p.position.set(sx, 1.7, -LOBBY.h / 2 + 0.6); g.add(p); }
  const barre = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.2), mNoir); barre.position.set(0, 3.4, -LOBBY.h / 2 + 0.6); g.add(barre);
  OBST_L.push({ x: LOBBY.x, z: LOBBY.z - LOBBY.h / 2 + 0.6, r: 1.3 });
  // les lanternes qui éclairent la cour
  for (const [x, z] of [[-7.5, -4], [7.5, -4], [-7.5, 4.5], [7.5, 4.5]]) {
    const l = lanterne(LOBBY.x + x, LOBBY.z + z); OBST.pop(); OBST_L.push({ x: LOBBY.x + x, z: LOBBY.z + z, r: 0.5 });
    const lum = new THREE.PointLight('#ffb050', 18, 9, 1.6); lum.position.set(LOBBY.x + x, 1.8, LOBBY.z + z); scene.add(lum);
  }
  // un cerisier dans un coin, et le torii de l'entrée
  cerisier(LOBBY.x - 5.5, LOBBY.z + 1); OBST.pop(); OBST_L.push({ x: LOBBY.x - 5.5, z: LOBBY.z + 1, r: 0.8 });
  const nOb = OBST.length; torii(LOBBY.x, LOBBY.z + LOBBY.h / 2 + 3, 0); OBST.splice(nOb);
  ombre(g);
}

// ---------------- les samouraïs ----------------
const geoCorps = new THREE.CylinderGeometry(0.42, 0.62, 1.1, 8), geoTete = new THREE.SphereGeometry(0.36, 12, 10), geoChapeau = new THREE.ConeGeometry(0.75, 0.38, 12);
const geoLame = new THREE.BoxGeometry(0.06, 0.1, 1.5), geoManche = new THREE.BoxGeometry(0.08, 0.08, 0.4), geoJambe = new THREE.CylinderGeometry(0.13, 0.15, 0.5, 6);
const mPeau = mat('#f0c9a0'), mPaille = mat('#d8b46a'), mLame = new THREE.MeshLambertMaterial({ color: '#e8eef5', emissive: '#556070', emissiveIntensity: .3 });
function samourai(coul) {
  const g = new THREE.Group(), mC = mat(coul);
  const jambes = []; for (const s of [-1, 1]) { const j = new THREE.Mesh(geoJambe, mNoir); j.position.set(s * 0.2, 0.25, 0); g.add(j); jambes.push(j); }
  const corps = new THREE.Mesh(geoCorps, mC); corps.position.y = 1.0; g.add(corps);
  const ceinture = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 8), mNoir); ceinture.position.y = 0.72; g.add(ceinture);
  const tete = new THREE.Mesh(geoTete, mPeau); tete.position.y = 1.85; g.add(tete);
  const chapeau = new THREE.Mesh(geoChapeau, mPaille); chapeau.position.y = 2.2; g.add(chapeau);
  const bras = new THREE.Group(); bras.position.set(0.45, 1.2, 0.1); g.add(bras);  // le sabre tourne autour de l'épaule
  const manche = new THREE.Mesh(geoManche, mNoir); manche.position.z = 0.25; bras.add(manche);
  const lame = new THREE.Mesh(geoLame, mLame); lame.position.z = 1.2; bras.add(lame);
  ombre(g); scene.add(g);
  return { g, bras, jambes, corps, pas: 0, coup: 0 };
}
function animer(s, vitesse, dt) {
  s.pas += vitesse * dt * 2.4;
  const b = Math.sin(s.pas) * Math.min(1, vitesse / 4);
  s.jambes[0].position.z = b * 0.25; s.jambes[1].position.z = -b * 0.25;
  s.corps.position.y = 1.0 + Math.abs(b) * 0.06;
  if (s.coup > 0) { s.coup = Math.max(0, s.coup - dt * 3.4); const k = 1 - s.coup; s.bras.rotation.y = 1.3 - k * 2.8; s.bras.rotation.x = -0.15; }
  else { s.bras.rotation.y += (0.45 - s.bras.rotation.y) * Math.min(1, dt * 10); s.bras.rotation.x = 0.35; }
}

// ---------------- la partie ----------------
let partie = null, moi = null, monSam = null;
const autres = new Map(); // id -> { sam, div, dernierePos }
const touches = new Set();
const joy = { actif: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
let viseur = null, dernierCoup = 0;
let phase = 'lobby';             // pour l'hôte : 'lobby' ou 'arene' (les autres suivent l'hôte)
let pret = false;

function placeDepart(lieu) {
  if (lieu === 'lobby') return { x: LOBBY.x + (Math.random() - .5) * (LOBBY.l - 4), z: LOBBY.z + 1 + Math.random() * 3.5 };
  for (let i = 0; i < 40; i++) { const x = (Math.random() - .5) * (MONDE.l - 8), z = 6 + Math.random() * 10; if (!OBST.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1)) return { x, z }; } return { x: 0, z: 6 }; }

function lancer(p) {
  partie = p; phase = 'lobby'; pret = false; const d = placeDepart('lobby');
  moi = { x: d.x, z: d.z, a: Math.PI, pv: PV_MAX, lieu: 'lobby' };
  majSalon();
  monSam = samourai(p.moi.couleur); monSam.div = etiquette(p.moi.nom + ' (toi)');
  $('ecran-menu').hidden = true; $('hud').hidden = false; $('aide').hidden = false; document.body.classList.add('en-jeu');
  $('code-affiche').textContent = p.code.toUpperCase();
  p.quandJoueurs(majJoueurs);
  p.quand('coup', recevoirCoup);
  p.quand('phase', (d, j) => { if (j.estHote && (d === 'lobby' || d === 'arene')) aller(d); });
  p.quandFin(raison => finir(raison === 'hote_parti' ? 'Celui qui a créé la partie est parti : la partie est finie.' : raison === 'partie_pleine' ? 'La partie est pleine (10 joueurs).' : 'La connexion a été coupée.'));
  boutons(true); dire('');
  if (p.estHote()) montrer('Partie créée ! Donne le code <b>' + p.code.toUpperCase() + '</b> à tes amis.<br>Quand tout le monde est là : ▶ Lancer la partie.', 4500);
  else montrer('Bienvenue dans le lobby ! La partie commence quand l’hôte la lance.', 3000);
  envoyer();
}
function finir(texte) {
  partie = null;
  for (const o of autres.values()) { scene.remove(o.sam.g); o.div.remove(); } autres.clear();
  if (monSam) { scene.remove(monSam.g); monSam.div.remove(); monSam = null; }
  $('ecran-menu').hidden = false; $('hud').hidden = true; $('aide').hidden = true; $('salon').hidden = true; document.body.classList.remove('en-jeu');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  dire(texte || '');
}
$('quitter').onclick = async () => { const p = partie; finir('Tu as quitté la partie.'); if (p) await p.quitter(); };
$('plein').onclick = () => { const r = document.documentElement.requestFullscreen; if (r) document.documentElement.requestFullscreen().catch(() => {}); };

// ---------------- le lobby : prêt, lancer, revenir ----------------
function estPret(j) { const e = partie && partie.etatLisse(j.id); return !!(e && e.pr); }
function majSalon() {
  if (!partie) return;
  const hote = partie.estHote(), js = partie.joueurs();
  $('salon').hidden = false;
  const enLobby = moi.lieu === 'lobby';
  $('pret').hidden = !enLobby; $('pret').setAttribute('aria-pressed', pret); $('pret').textContent = pret ? '✅ Prêt' : '✋ Prêt';
  $('lancer').hidden = !(hote && enLobby); $('retour').hidden = !(hote && !enLobby);
  const nPrets = js.filter(j => j.estMoi ? pret : estPret(j)).length;
  $('salon-txt').textContent = enLobby ? `🏯 Lobby · ${nPrets}/${js.length} prêt(s)` + (hote ? '' : ' · l’hôte lance') : '⚔ Dans l’arène';
}
$('pret').onclick = () => { pret = !pret; majSalon(); envoyer(); };
$('lancer').onclick = () => { if (!partie || !partie.estHote()) return; phase = 'arene'; partie.envoyer('phase', 'arene'); aller('arene'); };
$('retour').onclick = () => { if (!partie || !partie.estHote()) return; phase = 'lobby'; partie.envoyer('phase', 'lobby'); aller('lobby'); };
function aller(lieu) {
  if (!moi || moi.lieu === lieu) return;
  const d = placeDepart(lieu); moi.x = d.x; moi.z = d.z; moi.lieu = lieu; moi.pv = PV_MAX; pret = false;
  camX = moi.x; camZ = moi.z;
  montrer(lieu === 'arene' ? '⚔ La partie commence !' : '🏯 Retour au lobby', 1600);
  envoyer(); majSalon();
}

let tMsg = null;
function montrer(html, ms) { const m = $('message'); m.innerHTML = html; m.hidden = false; clearTimeout(tMsg); tMsg = setTimeout(() => m.hidden = true, ms || 2500); }
function etiquette(nom) { const d = document.createElement('div'); d.className = 'nom'; const t = document.createElement('span'); t.textContent = nom; const i = document.createElement('i'); const s = document.createElement('s'); i.appendChild(s); d.append(t, i); $('noms').appendChild(d); return d; }

function majJoueurs(js) {
  const ul = $('liste'); ul.textContent = '';
  for (const j of js) { const li = document.createElement('li'); li.textContent = (j.estHote ? '👑 ' : '') + j.nom + (j.estMoi ? ' (toi)' : '') + ((j.estMoi ? pret : estPret(j)) ? ' ✅' : ''); li.style.color = j.couleur; ul.appendChild(li); }
  $('nb').textContent = js.length; majSalon();
  const ids = new Set();
  for (const j of js) {
    if (j.estMoi) continue; ids.add(j.id);
    if (!autres.has(j.id)) { autres.set(j.id, { sam: samourai(j.couleur), div: etiquette(j.nom), px: null, pz: null }); if (partie) montrer(j.nom + ' est arrivé !', 1800); }
  }
  for (const [id, o] of autres) if (!ids.has(id)) { scene.remove(o.sam.g); o.div.remove(); autres.delete(id); }
}

// les coups : je frappe devant moi ; chacun vérifie s'il est touché
function frapper() {
  if (!partie) return; const t = performance.now(); if (t - dernierCoup < 420) return; dernierCoup = t;
  if (TACTILE && !joy.actif) { // au téléphone, sans viser : on se tourne vers l'ennemi le plus proche
    let best = null, bd = 6; for (const [id, o] of autres) { if (o.px == null) continue; const d = Math.hypot(o.px - moi.x, o.pz - moi.z); if (d < bd) { bd = d; best = o; } }
    if (best) moi.a = Math.atan2(best.px - moi.x, best.pz - moi.z);
  }
  monSam.coup = 1;
  partie.envoyer('coup', { x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: +moi.a.toFixed(2), l: moi.lieu });
}
function recevoirCoup(d, j) {
  if (!d || j.estMoi) { return; }
  const o = autres.get(j.id); if (o) o.sam.coup = 1;
  if (d.l !== moi.lieu) return;
  const x = +d.x, z = +d.z, a = +d.a; if (![x, z, a].every(isFinite)) return;
  const dx = moi.x - x, dz = moi.z - z, dist = Math.hypot(dx, dz);
  if (dist > 2.6) return;
  let ecart = Math.atan2(dx, dz) - a; while (ecart > Math.PI) ecart -= 2 * Math.PI; while (ecart < -Math.PI) ecart += 2 * Math.PI;
  if (Math.abs(ecart) > 1.1 && dist > 0.8) return; // le coup part devant lui, en arc
  moi.pv -= 12; const ang = Math.atan2(dx, dz); moi.x += Math.sin(ang) * 1.6; moi.z += Math.cos(ang) * 1.6; bouger(0, 0, 0);
  rougir = 0.25; if (navigator.vibrate) try { navigator.vibrate(50); } catch (e) {}
  if (moi.pv <= 0) { const p = placeDepart(moi.lieu); moi.x = p.x; moi.z = p.z; moi.pv = PV_MAX; montrer('Tu es tombé ! Tu reviens au départ.', 1800); }
}
let rougir = 0;

// ---------------- les commandes ----------------
addEventListener('keydown', e => { if (!partie || e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); touches.add(k); if (k === ' ') { frapper(); e.preventDefault(); } if (k.startsWith('arrow')) e.preventDefault(); });
addEventListener('keyup', e => touches.delete(e.key.toLowerCase()));
addEventListener('blur', () => touches.clear());
const raycaster = new THREE.Raycaster(), plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
function pointSol(e) { v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); raycaster.setFromCamera(v2, camera); return raycaster.ray.intersectPlane(plan, v3) ? { x: v3.x, z: v3.z } : null; }
const can = $('scene');
can.addEventListener('pointerdown', e => {
  if (!partie) return;
  if (e.pointerType === 'mouse') { if (e.button === 0) { const p = pointSol(e); if (p) moi.a = Math.atan2(p.x - moi.x, p.z - moi.z); frapper(); } return; }
  if (e.clientX < innerWidth * 0.55 && !joy.actif) { joy.actif = true; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.dx = joy.dy = 0; const j = $('joy'); j.style.display = 'block'; j.style.left = (e.clientX - 60) + 'px'; j.style.top = (e.clientY - 60) + 'px'; j.firstChild.style.transform = ''; }
});
addEventListener('pointermove', e => {
  if (joy.actif && e.pointerId === joy.id) { let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx *= m / d; dy *= m / d; } joy.dx = dx / m; joy.dy = dy / m; $('joy').firstChild.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (e.pointerType === 'mouse' && partie) viseur = pointSol(e);
});
const finJoy = e => { if (e.pointerId === joy.id) { joy.actif = false; joy.dx = joy.dy = 0; $('joy').style.display = 'none'; } };
addEventListener('pointerup', finJoy); addEventListener('pointercancel', finJoy);
$('frappe').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); frapper(); });
addEventListener('contextmenu', e => e.preventDefault());

// ---------------- la boucle ----------------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function bouger(dx, dz, dt) {
  const L = moi.lieu === 'lobby';
  const cx = L ? LOBBY.x : 0, cz = L ? LOBBY.z : 0, hl = (L ? LOBBY.l : MONDE.l) / 2 - 0.8, hh = (L ? LOBBY.h : MONDE.h) / 2 - 0.8;
  moi.x = clamp(moi.x + dx * VITESSE * dt, cx - hl, cx + hl);
  moi.z = clamp(moi.z + dz * VITESSE * dt, cz - hh, cz + hh);
  for (const o of (L ? OBST_L : OBST)) { const ddx = moi.x - o.x, ddz = moi.z - o.z, d = Math.hypot(ddx, ddz), m = o.r + 0.55; if (d < m && d > 0.0001) { moi.x = o.x + ddx / d * m; moi.z = o.z + ddz / d * m; } }
}
let envoiT = 0;
function envoyer() { if (partie) partie.monEtat({ x: +moi.x.toFixed(2), z: +moi.z.toFixed(2), a: +moi.a.toFixed(2), pv: Math.max(0, moi.pv), l: moi.lieu, pr: pret ? 1 : 0, ph: partie.estHote() ? phase : undefined }); }

function redim() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', redim); redim();
const proj = new THREE.Vector3();
function placerEtiquette(div, x, z, pv) {
  proj.set(x, 2.8, z).project(camera);
  if (proj.z > 1) { div.style.display = 'none'; return; }
  div.style.display = ''; div.style.left = ((proj.x + 1) / 2 * innerWidth) + 'px'; div.style.top = ((1 - proj.y) / 2 * innerHeight) + 'px';
  div.lastChild.firstChild.style.width = clamp(pv, 0, PV_MAX) + '%';
}

let avant = performance.now(), camX = 0, camZ = 8, tPing = 0, tSuivre = 0;
function boucle(t) {
  requestAnimationFrame(boucle);
  const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
  if (partie && moi) {
    let dx = 0, dz = 0;
    if (touches.has('z') || touches.has('w') || touches.has('arrowup')) dz -= 1;
    if (touches.has('s') || touches.has('arrowdown')) dz += 1;
    if (touches.has('q') || touches.has('a') || touches.has('arrowleft')) dx -= 1;
    if (touches.has('d') || touches.has('arrowright')) dx += 1;
    if (joy.actif) { dx = joy.dx; dz = joy.dy; }
    const n = Math.hypot(dx, dz); if (n > 1) { dx /= n; dz /= n; }
    const vit = n > 0.12 ? VITESSE * Math.min(1, n) : 0;
    if (vit) bouger(dx, dz, dt);
    if (viseur && !TACTILE) moi.a = Math.atan2(viseur.x - moi.x, viseur.z - moi.z);
    else if (vit) moi.a = Math.atan2(dx, dz);
    monSam.g.position.set(moi.x, 0, moi.z); monSam.g.rotation.y = moi.a; animer(monSam, vit, dt);
    if (rougir > 0) { rougir -= dt; monSam.corps.material.emissive?.set(rougir > 0 ? '#ff2020' : '#000000'); }
    if (t - envoiT > 45) { envoiT = t; envoyer(); }
    placerEtiquette(monSam.div, moi.x, moi.z, moi.pv);
    for (const [id, o] of autres) {
      const e = partie.etatLisse(id);
      if (!e || typeof e.x !== 'number' || typeof e.z !== 'number' || e.l !== moi.lieu) { o.sam.g.visible = false; o.div.style.display = 'none'; o.px = null; continue; }
      const x = clamp(e.x, -MONDE.l, MONDE.l), z = clamp(e.z, -MONDE.h, LOBBY.z + LOBBY.h);
      const v = o.px == null ? 0 : Math.hypot(x - o.px, z - o.pz) / Math.max(dt, 0.001);
      o.px = x; o.pz = z; o.sam.g.visible = true; o.sam.g.position.set(x, 0, z); o.sam.g.rotation.y = +e.a || 0;
      animer(o.sam, Math.min(v, VITESSE), dt); placerEtiquette(o.div, x, z, +e.pv || 0);
    }
    if (!partie.estHote() && t - tSuivre > 400) { tSuivre = t; const h = partie.joueurs().find(j => j.estHote); const e = h && partie.etatLisse(h.id); if (e && (e.ph === 'lobby' || e.ph === 'arene') && e.ph !== moi.lieu) aller(e.ph); } // on suit l'hôte (si on a raté son message)
    camX += (moi.x - camX) * Math.min(1, dt * 6); camZ += (moi.z - camZ) * Math.min(1, dt * 6);
    if (t - tPing > 500) { tPing = t; majJoueurs(partie.joueurs()); $('ping').textContent = partie.estHote() ? 'hôte' : (partie.ping == null ? '…' : partie.ping + ' ms'); }
  } else { camX = Math.sin(t / 6000) * 10; camZ = 4 + Math.cos(t / 6000) * 6; } // le menu : la caméra se promène
  const recul = camera.aspect < 1 ? 1.45 : 1.15; // sur un téléphone en hauteur, on voit de plus loin
  camera.position.set(camX, 19 * recul, camZ + 13 * recul); camera.lookAt(camX, 0, camZ);
  soleil.position.set(camX - 14, 28, camZ + 10); soleil.target.position.set(camX, 0, camZ);
  renderer.render(scene, camera);
}
requestAnimationFrame(boucle);

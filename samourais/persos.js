// LES 5 PERSONNAGES (proposition à valider) et leurs SKINS
// Tous aussi forts, mais chacun se joue différemment.
// (29/11) Tous ont EXACTEMENT le même corps (même squelette, même taille) : une animation marche pour les 5.
// Ils ne se distinguent que par leurs vêtements, leur chapeau, leurs couleurs et leur arme. Les modèles sont faits de formes simples :
// ils seront remplacés par tes vrais modèles 3D (Meshy) plus tard.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ---------- les VRAIES armes 3D (reprises de nos anciens projets, rangées dans la Boîte à outils) ----------
// katana : celui de Poly Haven ; kanabō de l'Oni : la massue cloutée de Meshy (« aztec war club »).
// longueur = longueur finale ; prise = où est la main, le long du modèle (de -1 à 1) ; sens = de quel côté part la lame.
const ARMES3D = {
  katana: { url: 'modeles/katana.glb', longueur: 2.0, prise: 0.62, sens: -1, eclat: '#4a5560' }, // eclat : la lame brille un peu dans la nuit
  kanabo: { url: 'modeles/kanabo.glb', longueur: 1.95, prise: -0.8, sens: 1 },
};
const chargees = {};
function chargerArme(nom) {
  if (!chargees[nom]) chargees[nom] = new GLTFLoader().loadAsync(ARMES3D[nom].url).then(g => {
    const A = ARMES3D[nom], modele = g.scene, boite = new THREE.Box3().setFromObject(modele), L = boite.max.z - boite.min.z;
    const milieu = (boite.max.z + boite.min.z) / 2;
    const dedans = new THREE.Group(); dedans.add(modele); modele.position.z = -(milieu + A.prise * L / 2);
    const arme = new THREE.Group(); arme.add(dedans); dedans.scale.setScalar(A.longueur / L); if (A.sens < 0) dedans.rotation.y = Math.PI;
    arme.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.material.metalness !== undefined) { o.material.metalness = Math.min(o.material.metalness, 0.35); o.material.roughness = Math.max(o.material.roughness, 0.45); } if (A.eclat && o.material.emissive) o.material.emissive.set(A.eclat); } });
    return arme;
  }).catch(e => { console.warn('arme 3D non chargée, on garde l’arme simple', nom, e); return null; });
  return chargees[nom];
}
// remplace l'arme simple par la vraie dès qu'elle est chargée (si ça rate, l'arme simple reste)
function equiper(s, nom) {
  chargerArme(nom).then(arme => { if (!arme || !s.armeProc) return; s.armeProc.visible = false; s.arme3d = arme.clone(); s.bras.add(s.arme3d); });
}

export const PERSOS = [
  { id: 'ronin', nom: 'Ronin', role: 'Corps à corps équilibré', couleur: '#d9413a',
    texte: 'Un samouraï sans maître, rapide au katana. Il fonce au contact et enchaîne les coups.',
    attaque: 'Coup de katana en arc devant lui', superp: 'Iaido : un éclair de lame qui traverse la ligne devant lui',
    stats: { vie: 3, degats: 3, vitesse: 3, portee: 2 } },
  { id: 'kunoichi', nom: 'Kunoichi', role: 'Rapide, à distance', couleur: '#7a5cff',
    texte: 'Une ninja insaisissable. Elle harcèle de loin avec ses shurikens et disparaît quand ça tourne mal.',
    attaque: '3 shurikens en éventail', superp: 'Bombe de fumée : invisible quelques secondes',
    stats: { vie: 2, degats: 3, vitesse: 4, portee: 3 } },
  { id: 'sohei', nom: 'Sōhei', role: 'Costaud, protège les autres', couleur: '#e7e0d0',
    texte: 'Un moine guerrier avec sa naginata. Lent, mais il encaisse et repousse tout le monde.',
    attaque: 'Grand coup circulaire de naginata', superp: 'Cri de guerre : repousse et protège les alliés autour',
    stats: { vie: 4, degats: 3, vitesse: 2, portee: 3 } },
  { id: 'archere', nom: 'Archère', role: 'Très longue portée', couleur: '#3fae6a',
    texte: 'Une maîtresse du kyūdō. Elle tire de très loin, et fait mal si on la laisse viser.',
    attaque: 'Une flèche qui va très loin', superp: 'Pluie de flèches sur une zone',
    stats: { vie: 2, degats: 4, vitesse: 3, portee: 4 } },
  { id: 'onmyoji', nom: 'Onmyōji', role: 'Mage, soigne les alliés', couleur: '#f2c45a',
    texte: 'Un mage des talismans. Il soigne ses amis et pose des barrières de papier sacré.',
    attaque: 'Talisman qui rebondit sur les ennemis', superp: 'Cercle sacré : soigne les alliés à l’intérieur',
    stats: { vie: 3, degats: 2, vitesse: 3, portee: 3 } },
];
// le RONIN est le personnage de base : tout le monde l'a dès le début ; les autres se débloquent à la boutique
export const PRIX_PERSO = { ronin: 0, kunoichi: 800, sohei: 800, archere: 800, onmyoji: 800 };
// (29/11) pour l'instant : UN SEUL samouraï de base, qu'on améliore avec l'arbre de stats.
// Les 4 autres sont gardés ici pour plus tard (il suffira de les remettre dans cette liste).
export const ACTIFS = ['ronin'];
export const parId = id => PERSOS.find(p => p.id === id) || PERSOS[0];

// les skins (des couleurs de tenue, pour commencer) : achetés à la boutique avec des pièces
export const SKINS = [
  { id: 'base', nom: 'Classique', prix: 0 },
  { id: 'nuit', nom: 'Nuit', prix: 300, tenue: '#22263a', accent: '#8fa7ff' },
  { id: 'sakura', nom: 'Sakura', prix: 400, tenue: '#f4a6c4', accent: '#ffffff' },
  { id: 'braise', nom: 'Braise', prix: 600, tenue: '#3a1410', accent: '#ff6a2a' },
  { id: 'or', nom: 'Or impérial', prix: 1000, tenue: '#d8a52c', accent: '#fff2b0' },
];
export const skinParId = id => SKINS.find(s => s.id === id) || SKINS[0];

// ---------- les modèles provisoires ----------
const M = {};
const mat = c => M[c] || (M[c] = new THREE.MeshLambertMaterial({ color: c }));
const mLame = new THREE.MeshLambertMaterial({ color: '#e8eef5', emissive: '#556070', emissiveIntensity: .35 });
const G = {
  corps: new THREE.CylinderGeometry(0.42, 0.62, 1.1, 10), tete: new THREE.SphereGeometry(0.36, 14, 12),
  jambe: new THREE.CylinderGeometry(0.13, 0.15, 0.5, 6), ceinture: new THREE.CylinderGeometry(0.6, 0.6, 0.14, 10),
  kasa: new THREE.ConeGeometry(0.78, 0.38, 14), lame: new THREE.BoxGeometry(0.06, 0.1, 1.5), manche: new THREE.BoxGeometry(0.08, 0.08, 0.4),
};

// renvoie { g, bras, jambes, corps, tenue } ; « bras » est ce qui bouge quand il frappe
export function construire(persoId, skinId) {
  const P = parId(persoId), S = skinParId(skinId);
  const tenue = mat(S.tenue || P.couleur), accent = mat(S.accent || '#2a2026'), peau = mat('#f0c9a0'), noir = mat('#2a2026');
  const racine = new THREE.Group(), g = new THREE.Group(), jambes = []; racine.add(g); // g = le corps qui bouge pendant les gestes
  for (const s of [-1, 1]) { const j = new THREE.Mesh(G.jambe, noir); j.position.set(s * 0.2, 0.25, 0); g.add(j); jambes.push(j); }
  const corps = new THREE.Mesh(G.corps, tenue); corps.position.y = 1.0; g.add(corps);
  const ceinture = new THREE.Mesh(G.ceinture, accent); ceinture.position.y = 0.72; g.add(ceinture);
  const haut = new THREE.Group(); haut.position.y = 1.85; g.add(haut); // la tête et le chapeau (elle regarde autour d'elle)
  const tete = new THREE.Mesh(G.tete, peau); haut.add(tete);
  const bras = new THREE.Group(); bras.position.set(0.45, 1.2, 0.1); g.add(bras);
  const ajout = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); if (parent === g && y > 1.6) { o.position.set(x, y - 1.85, z); haut.add(o); return o; } o.position.set(x, y, z); parent.add(o); return o; };

  if (P.id === 'ronin') {
    ajout(G.kasa, mat('#d8b46a'), 0, 2.2, 0);
    var armeProc = new THREE.Group(); bras.add(armeProc);
    ajout(G.manche, noir, 0, 0, 0.25, armeProc); ajout(G.lame, mLame, 0, 0, 1.2, armeProc);
  } else if (P.id === 'kunoichi') {
    ajout(new THREE.CylinderGeometry(0.37, 0.37, 0.2, 14, 1, true), noir, 0, 1.76, 0); // le masque sur le bas du visage
    const foulard = ajout(new THREE.BoxGeometry(0.16, 0.06, 0.9), accent, 0, 1.9, -0.55); foulard.rotation.x = -0.5;
    const shuriken = ajout(new THREE.OctahedronGeometry(0.2, 0), mLame, 0, 0, 0.4, bras); shuriken.scale.set(1, 0.2, 1);
  } else if (P.id === 'sohei') {
    ajout(new THREE.SphereGeometry(0.44, 14, 10, Math.PI * 0.85, Math.PI * 1.3, 0, Math.PI * 0.7), mat('#efe9dc'), 0, 1.88, -0.02).material.side = THREE.DoubleSide; // la capuche blanche (ouverte devant : on voit son visage)
    ajout(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), mat('#6b4630'), 0, 0, 0.9, bras).rotation.x = Math.PI / 2;
    const lame = ajout(new THREE.BoxGeometry(0.06, 0.18, 0.7), mLame, 0, 0.05, 2.35, bras); lame.rotation.x = 0.15;
  } else if (P.id === 'archere') {
    const cheveux = ajout(new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), noir, 0, 1.9, -0.03);
    ajout(new THREE.CylinderGeometry(0.09, 0.05, 0.7, 6), noir, 0, 1.6, -0.38).rotation.x = 0.4; // la queue de cheval
    const arc = ajout(new THREE.TorusGeometry(0.75, 0.035, 6, 20, Math.PI), mat('#6b4630'), 0, 0, 0.35, bras); arc.rotation.set(0, Math.PI / 2, Math.PI / 2);
  } else if (P.id === 'onmyoji') {
    ajout(new THREE.CylinderGeometry(0.16, 0.28, 0.75, 10), noir, 0, 2.45, -0.05); // le grand chapeau eboshi
    ajout(new THREE.CylinderGeometry(0.66, 0.8, 0.3, 10), tenue, 0, 0.55, 0); // la grande robe
    for (let i = 0; i < 3; i++) { const t = ajout(new THREE.BoxGeometry(0.22, 0.34, 0.02), mat('#fff8e6'), 0, 0.1 + i * 0.05, 0.3 + i * 0.12, bras); t.rotation.z = (i - 1) * 0.35; }
  }
  racine.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const s = { g: racine, c: g, haut, bras, jambes, corps, pas: 0, coup: 0, t: Math.random() * 10, geste: 0, persoId: P.id, skinId: S.id, base: g.scale.x, armeProc };
  if (P.id === 'ronin') equiper(s, 'katana');
  return s;
}

// ---------- LE BOSS : l'Oni géant (modèle provisoire, remplacé plus tard par ton modèle Meshy) ----------
export const TAILLE_ONI = 3.2;
export function construireOni() {
  const peau = mat('#a3261f'), peauC = mat('#c4473a'), noir = mat('#1c1416'), corne = mat('#efe2c4'), fer = mat('#3a3a40'), tigre = mat('#d89a2a');
  const racine = new THREE.Group(), g = new THREE.Group(), jambes = []; racine.add(g);
  for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.55, 8), peau); j.position.set(s * 0.24, 0.27, 0); g.add(j); jambes.push(j); }
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.52, 1.15, 10), peau); corps.position.y = 1.0; g.add(corps);
  const ventre = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), peauC); ventre.position.set(0, 0.92, 0.22); ventre.scale.set(1, 0.9, 0.7); g.add(ventre);
  const pagne = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.28, 10), tigre); pagne.position.y = 0.58; g.add(pagne);
  for (const s of [-1, 1]) { const ep = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), peau); ep.position.set(s * 0.62, 1.45, 0); g.add(ep); const bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12), fer); bracelet.position.set(s * 0.72, 1.0, 0.1); bracelet.rotation.x = Math.PI / 2; g.add(bracelet); }
  const haut = new THREE.Group(); haut.position.y = 1.85; g.add(haut);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), peau); haut.add(tete);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 8), corne); c.position.set(s * 0.2, 0.4, 0.05); c.rotation.z = -s * 0.35; haut.add(c); const o = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd23a' })); o.position.set(s * 0.14, 0.06, 0.34); haut.add(o); }
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 5), noir); const a = -1.3 + i * 0.33; m.position.set(Math.sin(a) * 0.36, 0.22, -0.18 + Math.cos(a) * -0.1); m.rotation.set(-0.6, 0, -a * 0.6); haut.add(m); } // la crinière
  const crocs = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.05), corne); crocs.position.set(0, -0.16, 0.37); haut.add(crocs);
  const bras = new THREE.Group(); bras.position.set(0.62, 1.3, 0.1); g.add(bras); // la massue (kanabō)
  const armeProc = new THREE.Group(); bras.add(armeProc);
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), mat('#5a3a22')); manche.rotation.x = Math.PI / 2; manche.position.z = 0.2; armeProc.add(manche);
  const masse = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 1.3, 8), fer); masse.rotation.x = Math.PI / 2; masse.position.z = 1.05; armeProc.add(masse);
  for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), mat('#8a8a92')); const a = i * 2.4; p.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.6 + (i % 5) * 0.2); p.rotation.set(Math.PI / 2, 0, a - Math.PI / 2); p.lookAt(p.position.x * 4, p.position.y * 4, p.position.z); armeProc.add(p); }
  g.scale.setScalar(TAILLE_ONI);
  racine.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const s = { g: racine, c: g, haut, bras, jambes, corps, pas: 0, coup: 0, t: Math.random() * 10, geste: 0, persoId: 'oni', skinId: 'base', base: TAILLE_ONI, oni: true, armeProc };
  equiper(s, 'kanabo');
  return s;
}

// ---------- les animations (provisoires, avant tes vraies animations) ----------
// au repos : il respire et regarde autour de lui ; en marchant : les jambes ; un coup : le bras ;
// un GESTE : la petite animation propre à chaque personnage (à l'accueil, quand on le touche, dans le lobby…)
export function geste(s) { if (s.geste <= 0) s.geste = 1; }
// les EMOTES : les mêmes pour tous les samouraïs (même squelette)
const DUREE_EMOTE = { salut: 1.4, tournoie: 1.1, joie: 1.6, defi: 1.4, meditation: 3 };
export function emote(s, id) { if (!DUREE_EMOTE[id] || s.oni) return; s.emoteId = id; s.emoteT = 1; }
const DUREE_GESTE = { ronin: 1.1, kunoichi: 0.9, sohei: 1.3, archere: 1.4, onmyoji: 1.6, oni: 1.2 };
export function animer(s, vitesse, dt) {
  s.t += dt; s.pas += vitesse * dt * 2.4;
  const marche = Math.min(1, vitesse / 4), b = Math.sin(s.pas) * marche;
  s.jambes[0].position.z = b * 0.25; s.jambes[1].position.z = -b * 0.25;
  const souffle = Math.sin(s.t * 2.2) * 0.025 * (1 - marche); // il respire
  s.corps.position.y = 1.0 + Math.abs(b) * 0.06; s.corps.scale.set(1 + souffle * 0.5, 1 + souffle, 1 + souffle * 0.5);
  s.haut.rotation.y = (1 - marche) * Math.sin(s.t * 0.7) * 0.35 * (Math.sin(s.t * 0.23) > 0.3 ? 1 : 0.2); // il regarde autour
  s.haut.position.y = 1.85 + souffle * 1.2;
  const c = s.c; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0);
  if (s.ko) { c.rotation.x = -Math.PI / 2 * Math.min(1, s.ko); c.position.y = 0.3; return; } // à terre
  if (s.charge) { c.rotation.x = 0.35; s.pas += dt * 6; s.jambes[0].position.z = Math.sin(s.pas) * 0.3; s.jambes[1].position.z = -Math.sin(s.pas) * 0.3; s.bras.rotation.set(0.6, 0.3, 0); return; } // l'Oni fonce
  if (s.emoteT > 0) {
    s.emoteT = Math.max(0, s.emoteT - dt / DUREE_EMOTE[s.emoteId]);
    const k = 1 - s.emoteT, bosse = Math.sin(k * Math.PI), id = s.emoteId;
    if (id === 'salut') { c.rotation.x = 0.55 * bosse; s.haut.rotation.x = 0.3 * bosse; s.bras.rotation.set(0.2, 0.2, 0); }
    else if (id === 'tournoie') { s.bras.rotation.set(-0.3, k * Math.PI * 6, 0); c.rotation.y = Math.sin(k * Math.PI * 2) * 0.2; }
    else if (id === 'joie') { const saut = Math.abs(Math.sin(k * Math.PI * 3)); c.position.y = saut * 0.7; s.bras.rotation.set(-2.6 * bosse, 0.3, 0); s.haut.rotation.x = -0.25 * bosse; }
    else if (id === 'defi') { s.bras.rotation.set(-1.9 * bosse, -0.3, 0); c.rotation.x = -0.12 * bosse; if (k > 0.7) c.position.y = -0.05; s.haut.rotation.x = -0.2 * bosse; }
    else if (id === 'meditation') { const a = Math.min(1, k * 5, (1 - k) * 5); c.position.y = -0.35 * a + Math.sin(s.t * 2) * 0.03 * a; s.jambes[0].rotation.x = s.jambes[1].rotation.x = -1.3 * a; s.bras.rotation.set(0.9 * a, 0.9 * a, 0); s.haut.rotation.x = 0.15 * a; }
    if (s.emoteT === 0) { s.haut.rotation.x = 0; s.jambes[0].rotation.x = s.jambes[1].rotation.x = 0; }
    return;
  }
  if (s.geste > 0) {
    s.geste = Math.max(0, s.geste - dt / (DUREE_GESTE[s.persoId] || 1.2));
    const k = 1 - s.geste, bosse = Math.sin(k * Math.PI);
    if (s.persoId === 'ronin') { // il fait tournoyer son katana sur lui-même
      c.rotation.y = k * Math.PI * 2; s.bras.rotation.set(-0.2, 1.4 - bosse * 2.6, 0);
    } else if (s.persoId === 'kunoichi') { // un salto arrière
      c.position.y = bosse * 1.6; c.rotation.x = -k * Math.PI * 2; s.bras.rotation.set(-1.2 * bosse, 0.4, 0);
    } else if (s.persoId === 'sohei') { // il fait tourner sa naginata au-dessus de sa tête, puis frappe le sol
      s.bras.rotation.set(-1.2 * Math.min(1, k * 3), k * Math.PI * 4, 0); if (k > 0.85) c.position.y = -0.08; c.scale.setScalar(s.base);
    } else if (s.persoId === 'archere') { // elle bande son arc vers le ciel
      s.bras.rotation.set(-0.9 * bosse, 0, 0); c.rotation.x = 0.12 * bosse; s.haut.rotation.x = -0.4 * bosse;
    } else if (s.persoId === 'oni') { // l'Oni rugit, la massue levée
      s.bras.rotation.set(-1.6 * bosse, 0.2, 0); s.haut.rotation.x = -0.5 * bosse; c.position.y = -0.03 * bosse;
    } else if (s.persoId === 'onmyoji') { // il s'élève et ses talismans tournent autour de lui
      c.position.y = bosse * 0.7; s.bras.rotation.set(-0.3, k * Math.PI * 6, 0); c.rotation.y = Math.sin(k * Math.PI * 2) * 0.3;
    }
    if (s.geste === 0) { s.haut.rotation.x = 0; }
    return;
  }
  if (s.coup > 0 && s.oni) { s.coup = Math.max(0, s.coup - dt * (s.coupN === 3 ? 1.6 : 2.2)); if (s.coupN === 2) s.bras.rotation.y = -0.6; const k = 1 - s.coup; s.bras.rotation.set(k < 0.4 ? -1.8 * (k / 0.4) : -1.8 + (k - 0.4) / 0.6 * 2.6, 0.15, 0); c.rotation.x = k > 0.4 ? 0.25 * Math.sin((k - 0.4) / 0.6 * Math.PI) : 0; return; }
  if (s.esq > 0) { s.esq = Math.max(0, s.esq - dt * 4); c.rotation.x = 0.45 * Math.sin((1 - s.esq) * Math.PI); } // la ruée : penché en avant
  if (s.coup > 0) { // les 3 coups de l'enchaînement : coup, revers, estoc
    s.coup = Math.max(0, s.coup - dt * 3.4); const k = 1 - s.coup;
    if (s.coupN === 2) { s.bras.rotation.y = -1.5 + k * 2.8; s.bras.rotation.x = -0.15; c.rotation.y = -0.25 * Math.sin(k * Math.PI); }
    else if (s.coupN === 3) { s.bras.rotation.y = 0.05; s.bras.rotation.x = -0.1 - 0.5 * Math.sin(k * Math.PI); c.position.z = 0.45 * Math.sin(k * Math.PI); c.rotation.x = 0.2 * Math.sin(k * Math.PI); }
    else { s.bras.rotation.y = 1.3 - k * 2.8; s.bras.rotation.x = -0.15; c.rotation.y = 0.2 * Math.sin(k * Math.PI); }
  }
  else { s.bras.rotation.y += (0.45 - s.bras.rotation.y) * Math.min(1, dt * 10); s.bras.rotation.x = 0.35 + souffle * 2; s.bras.rotation.z = 0; }
}

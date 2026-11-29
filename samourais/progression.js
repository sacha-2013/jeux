// LA PROGRESSION : ce qui donne envie de revenir
// - les RANGS de samouraï : des points d'honneur par personnage (on en gagne en gagnant, on en perd un peu en perdant)
// - la SÉRIE de victoires 🔥
// - la RÉCOMPENSE DE CONNEXION (7 jours d'affilée)
// - les 3 QUÊTES DU JOUR
// Tout rapporte des yens (¥) : ils servent à débloquer les samouraïs.
import { profil, sauver } from './profil.js';
import { PERSOS, parId } from './persos.js';

export const RANGS = [
  { nom: 'Ashigaru', min: 0, icone: '🪖', prime: 0 },
  { nom: 'Samouraï', min: 100, icone: '⚔️', prime: 100 },
  { nom: 'Hatamoto', min: 300, icone: '🏮', prime: 250 },
  { nom: 'Daimyō', min: 700, icone: '🏯', prime: 500 },
  { nom: 'Shōgun', min: 1500, icone: '👑', prime: 1000 },
];
export const rangDe = honneur => { let r = RANGS[0]; for (const x of RANGS) if (honneur >= x.min) r = x; return r; };
export const rangSuivant = honneur => RANGS.find(x => x.min > honneur) || null;
export const honneurDe = pe => (profil.honneur && profil.honneur[pe]) || 0;

const JOUR = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const HIER = () => { const d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// ---------- la récompense de connexion ----------
export const CADEAUX = [50, 75, 100, 125, 150, 200, 400]; // jour 1 à 7 (le 7e : le gros cadeau)
// renvoie le jour à réclamer aujourd'hui (1 à 7), ou 0 si c'est déjà fait
export function connexionDuJour() {
  const c = profil.connexion || (profil.connexion = { dernier: '', jour: 0 });
  if (c.dernier === JOUR()) return 0;
  return c.dernier === HIER() ? (c.jour % 7) + 1 : 1; // un jour raté : on repart au jour 1
}
export function reclamerConnexion() {
  const j = connexionDuJour(); if (!j) return 0;
  const gain = CADEAUX[j - 1]; profil.pieces += gain; if (j === 7) profil.gemmes += 5;
  profil.connexion = { dernier: JOUR(), jour: j }; sauver(); return gain;
}

// ---------- les quêtes du jour ----------
const MODELES = [
  { id: 'jouer3', texte: 'Joue 3 parties', but: 3, prime: 60, compte: r => 1 },
  { id: 'gagner2', texte: 'Gagne 2 parties', but: 2, prime: 100, compte: r => r.gagne ? 1 : 0 },
  { id: 'degats', texte: 'Inflige 1500 dégâts à l’Oni', but: 1500, prime: 90, compte: r => r.role === 'combattant' ? r.degats : 0 },
  { id: 'oni', texte: 'Sois l’Oni 1 fois', but: 1, prime: 60, compte: r => r.role === 'boss' ? 1 : 0 },
  { id: 'oni_gagne', texte: 'Gagne une partie en étant l’Oni', but: 1, prime: 120, compte: r => r.role === 'boss' && r.gagne ? 1 : 0 },
  { id: 'debout', texte: 'Finis une partie sans tomber', but: 1, prime: 90, compte: r => r.role === 'combattant' && r.kos === 0 ? 1 : 0 },
  ...PERSOS.map(P => ({ id: 'perso_' + P.id, texte: 'Joue une partie avec ' + (P.id === 'archere' || P.id === 'kunoichi' ? 'l’' : 'le ') + P.nom, but: 1, prime: 50, perso: P.id, compte: r => r.role === 'combattant' && r.pe === P.id ? 1 : 0 })),
];
export function quetesDuJour() {
  if (!profil.quetes || profil.quetes.jour !== JOUR()) {
    // 3 quêtes au hasard (celles « avec un samouraï » seulement pour ceux qu'on a)
    const possibles = MODELES.filter(m => !m.perso || profil.debloques[m.perso]);
    const tirees = []; while (tirees.length < 3 && possibles.length) tirees.push(possibles.splice(Math.floor(Math.random() * possibles.length), 1)[0].id);
    profil.quetes = { jour: JOUR(), liste: tirees.map(id => ({ id, fait: 0, reclamee: false })) }; sauver();
  }
  return profil.quetes.liste.map(q => ({ ...q, ...MODELES.find(m => m.id === q.id) })).filter(q => q.texte);
}
export function reclamerQuete(id) {
  const q = profil.quetes.liste.find(x => x.id === id), m = MODELES.find(x => x.id === id);
  if (!q || !m || q.reclamee || q.fait < m.but) return 0;
  q.reclamee = true; profil.pieces += m.prime; sauver(); return m.prime;
}

// ---------- la fin d'une partie : on compte tout ----------
// r = { gagne, role, pe, degats, kos }
export function finDePartie(r) {
  const res = { honneur: 0, yens: 0, serie: 0, nouveauRang: null, quetesFinies: [] };
  profil.parties = (profil.parties || 0) + 1;
  // la série
  profil.serie = r.gagne ? (profil.serie || 0) + 1 : 0; res.serie = profil.serie;
  // l'honneur (pour le samouraï joué)
  profil.honneur = profil.honneur || {};
  const avant = honneurDe(r.pe);
  res.honneur = r.gagne ? 20 + Math.min(15, (profil.serie - 1) * 5) : -8;
  profil.honneur[r.pe] = Math.max(0, avant + res.honneur);
  const rA = rangDe(avant), rB = rangDe(profil.honneur[r.pe]);
  if (rB.min > rA.min) { res.nouveauRang = rB; profil.pieces += rB.prime; res.yens += rB.prime; }
  // les yens de la partie
  const gain = 20 + (r.gagne ? 30 : 0) + Math.min(30, (profil.serie > 1 ? (profil.serie - 1) * 10 : 0));
  profil.pieces += gain; res.yens += gain;
  // les quêtes
  quetesDuJour();
  for (const q of profil.quetes.liste) {
    const m = MODELES.find(x => x.id === q.id); if (!m || q.reclamee) continue;
    const avantQ = q.fait; q.fait = Math.min(m.but, q.fait + m.compte(r));
    if (avantQ < m.but && q.fait >= m.but) res.quetesFinies.push(m.texte);
  }
  sauver(); return res;
}
export const nbQuetesAReclamer = () => quetesDuJour().filter(q => q.fait >= q.but && !q.reclamee).length;

// ---------- L'ARBRE DE STATS du samouraï (on l'améliore avec les yens) ----------
// 3 branches, 5 niveaux chacune. (Provisoire : on le complètera ensemble.)
export const ARBRE = [
  { id: 'attaque', nom: 'Attaque', icone: '🗡', texte: '+6 % de dégâts par niveau', par: 0.06 },
  { id: 'defense', nom: 'Défense', icone: '🛡', texte: '+8 % de vie par niveau', par: 0.08 },
  { id: 'agilite', nom: 'Agilité', icone: '💨', texte: '+4 % de vitesse et attaques 5 % plus rapides par niveau', par: 0.04 },
];
export const PRIX_NIVEAU = [100, 200, 350, 550, 800]; // le prix pour passer au niveau 1, 2, 3, 4, 5
export const niveauArbre = (pe, branche) => ((profil.arbre || {})[pe] || {})[branche] || 0;
export function ameliorer(pe, branche) {
  const n = niveauArbre(pe, branche); if (n >= PRIX_NIVEAU.length) return 'max';
  const prix = PRIX_NIVEAU[n]; if (profil.pieces < prix) return 'pas_assez';
  profil.pieces -= prix; profil.arbre = profil.arbre || {}; profil.arbre[pe] = profil.arbre[pe] || {}; profil.arbre[pe][branche] = n + 1; sauver(); return 'ok';
}
// les bonus que donne l'arbre (utilisés pendant le combat)
export function bonusArbre(pe) {
  return {
    degats: 1 + niveauArbre(pe, 'attaque') * 0.06,
    vie: 1 + niveauArbre(pe, 'defense') * 0.08,
    vitesse: 1 + niveauArbre(pe, 'agilite') * 0.04,
    recharge: 1 - niveauArbre(pe, 'agilite') * 0.05,
  };
}

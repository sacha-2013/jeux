// LA PROGRESSION : ce qui donne envie de revenir
// - les RANGS de samouraï : des points d'honneur par personnage (on en gagne en gagnant, on en perd un peu en perdant)
// - la SÉRIE de victoires 🔥
// - la RÉCOMPENSE DE CONNEXION (7 jours d'affilée)
// - les 3 QUÊTES DU JOUR
// Tout rapporte des yens (¥) : ils servent à débloquer les samouraïs.
import { profil, sauver } from './profil.js?v=20261129c';
import { PERSOS, parId } from './persos.js?v=20261129c';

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
export const OMAMORI_JOURS = [4, 7]; // ces jours-là : un 🧧 Omamori en plus
// renvoie le jour à réclamer aujourd'hui (1 à 7), ou 0 si c'est déjà fait
export function connexionDuJour() {
  const c = profil.connexion || (profil.connexion = { dernier: '', jour: 0 });
  if (c.dernier === JOUR()) return 0;
  return c.dernier === HIER() ? (c.jour % 7) + 1 : 1; // un jour raté : on repart au jour 1
}
export function reclamerConnexion() {
  const j = connexionDuJour(); if (!j) return 0;
  const gain = CADEAUX[j - 1]; profil.pieces += gain; if (j === 7) profil.gemmes += 5;
  if (OMAMORI_JOURS.includes(j)) donnerOmamori(1); // (29/11) les Omamori sont aussi des récompenses, comme les yens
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
// r = { gagne, role, pe, degats, kos, defi }
// (29/11) gagner ne donne PAS de yens : seulement de l'honneur. Les yens viennent des quêtes, de la connexion et des rangs.
export function finDePartie(r) {
  const res = { honneur: 0, yens: 0, serie: 0, nouveauRang: null, quetesFinies: [], omamori: 0, succes: [] };
  const S = stats();
  S.parties++; if (r.gagne) S.victoires++; else S.defaites++;
  if (r.role === 'boss') { S.oniParties++; if (r.gagne) S.oniVictoires++; } else { S.degats += r.degats || 0; S.kos += r.kos || 0; if (r.gagne && !r.kos) S.sansTomber++; if (r.gagne) S.victoiresSamourai++; }
  profil.parties = S.parties;
  // la série
  profil.serie = r.gagne ? (profil.serie || 0) + 1 : 0; res.serie = profil.serie; S.meilleureSerie = Math.max(S.meilleureSerie, profil.serie);
  // l'honneur (pour le samouraï joué)
  profil.honneur = profil.honneur || {};
  const avant = honneurDe(r.pe);
  res.honneur = r.gagne ? 20 + Math.min(15, (profil.serie - 1) * 5) : -8;
  profil.honneur[r.pe] = Math.max(0, avant + res.honneur);
  const rA = rangDe(avant), rB = rangDe(profil.honneur[r.pe]);
  if (rB.min > rA.min) { res.nouveauRang = rB; profil.pieces += rB.prime; res.yens += rB.prime; donnerOmamori(1); res.omamori++; } // un nouveau rang : des yens et un 🧧
  // les quêtes du jour et de la semaine
  quetesDuJour(); quetesDeLaSemaine();
  for (const [liste, modeles] of [[profil.quetes.liste, MODELES], [profil.semaine.liste, MODELES_SEMAINE]]) for (const q of liste) {
    const m = modeles.find(x => x.id === q.id); if (!m || q.reclamee) continue;
    const avantQ = q.fait; q.fait = Math.min(m.but, q.fait + m.compte(r));
    if (avantQ < m.but && q.fait >= m.but) res.quetesFinies.push(m.texte);
  }
  // le défi du week-end : la 1re victoire pendant le défi donne un Omamori
  const D = defiDuWeekEnd();
  if (D && r.gagne && r.defi === D.id && profil.defiGagne !== D.cle) { profil.defiGagne = D.cle; donnerOmamori(1); res.omamori++; }
  // les succès
  for (const A of SUCCES) if (!profil.succes[A.id] && A.test(S, r)) { profil.succes[A.id] = Date.now(); res.succes.push(A); if (A.omamori) { donnerOmamori(A.omamori); res.omamori += A.omamori; } if (A.yens) { profil.pieces += A.yens; res.yens += A.yens; } }
  sauver(); return res;
}
export function stats() {
  profil.stats = Object.assign({ parties: 0, victoires: 0, defaites: 0, oniParties: 0, oniVictoires: 0, victoiresSamourai: 0, degats: 0, kos: 0, sansTomber: 0, meilleureSerie: 0 }, profil.stats);
  profil.succes = profil.succes || {};
  return profil.stats;
}
export const nbQuetesAReclamer = () => quetesDuJour().filter(q => q.fait >= q.but && !q.reclamee).length + quetesDeLaSemaine().filter(q => q.fait >= q.but && !q.reclamee).length;

// ---------- les quêtes de la semaine (plus longues, elles donnent un Omamori) ----------
const SEMAINE = () => { const d = new Date(); const j = (d.getDay() + 6) % 7; const lundi = new Date(d.getFullYear(), d.getMonth(), d.getDate() - j); return 'S' + lundi.getFullYear() + '-' + (lundi.getMonth() + 1) + '-' + lundi.getDate(); };
const MODELES_SEMAINE = [
  { id: 's_gagner', texte: 'Gagne 8 parties', but: 8, prime: 150, omamori: 1, compte: r => r.gagne ? 1 : 0 },
  { id: 's_jouer', texte: 'Joue 15 parties', but: 15, prime: 120, omamori: 1, compte: r => 1 },
  { id: 's_degats', texte: 'Inflige 10 000 dégâts à l’Oni', but: 10000, prime: 150, omamori: 1, compte: r => r.role === 'combattant' ? r.degats : 0 },
  { id: 's_oni', texte: 'Sois l’Oni 3 fois', but: 3, prime: 120, omamori: 1, compte: r => r.role === 'boss' ? 1 : 0 },
  { id: 's_debout', texte: 'Gagne 3 parties sans tomber', but: 3, prime: 150, omamori: 1, compte: r => r.role === 'combattant' && r.gagne && !r.kos ? 1 : 0 },
];
export function quetesDeLaSemaine() {
  if (!profil.semaine || profil.semaine.cle !== SEMAINE()) {
    const p = [...MODELES_SEMAINE], t = []; while (t.length < 3) t.push(p.splice(Math.floor(Math.random() * p.length), 1)[0].id);
    profil.semaine = { cle: SEMAINE(), liste: t.map(id => ({ id, fait: 0, reclamee: false })) }; sauver();
  }
  return profil.semaine.liste.map(q => ({ ...q, ...MODELES_SEMAINE.find(m => m.id === q.id) })).filter(q => q.texte);
}
export function reclamerSemaine(id) {
  const q = profil.semaine.liste.find(x => x.id === id), m = MODELES_SEMAINE.find(x => x.id === id);
  if (!q || !m || q.reclamee || q.fait < m.but) return null;
  q.reclamee = true; profil.pieces += m.prime; donnerOmamori(m.omamori); sauver(); return m;
}

// ---------- le défi du week-end (samedi et dimanche) ----------
export const DEFIS = [
  { id: 'brouillard', nom: 'Nuit de brouillard', icone: '🌫', texte: 'Une brume épaisse : on voit à peine à quelques pas. L’Oni peut surgir de nulle part.' },
  { id: 'enrage', nom: 'Oni enragé', icone: '😡', texte: 'L’Oni est 30 % plus rapide, mais il a 25 % de vie en moins.' },
  { id: 'esprit', nom: 'Esprit combatif', icone: '✨', texte: 'Le super des samouraïs se charge 2 fois plus vite.' },
];
export function defiDuWeekEnd(date = new Date()) {
  const j = date.getDay(); if (j !== 0 && j !== 6) return null;
  const samedi = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (j === 0 ? 1 : 0));
  const n = Math.floor(samedi.getTime() / (7 * 864e5));
  return { ...DEFIS[n % DEFIS.length], cle: 'W' + samedi.toDateString() };
}

// ---------- les succès ----------
export const SUCCES = [
  { id: 'premiere', nom: 'Première victoire', texte: 'Gagne ta première partie', omamori: 1, test: S => S.victoires >= 1 },
  { id: 'terreur', nom: 'Terreur de la nuit', texte: 'Gagne une partie en étant l’Oni', omamori: 1, test: S => S.oniVictoires >= 1 },
  { id: 'intouchable', nom: 'Intouchable', texte: 'Gagne une partie sans tomber une seule fois', yens: 150, test: S => S.sansTomber >= 1 },
  { id: 'chasseur', nom: 'Chasseur d’Oni', texte: 'Abats l’Oni 10 fois', omamori: 1, test: S => S.victoiresSamourai >= 10 },
  { id: 'serie5', nom: 'Flamme éternelle', texte: 'Fais une série de 5 victoires 🔥', omamori: 2, test: S => S.meilleureSerie >= 5 },
  { id: 'degats', nom: 'Lame implacable', texte: 'Inflige 25 000 dégâts à l’Oni au total', yens: 300, test: S => S.degats >= 25000 },
  { id: 'veteran', nom: 'Vétéran', texte: 'Joue 50 parties', omamori: 2, test: S => S.parties >= 50 },
  { id: 'shogun', nom: 'Shōgun', texte: 'Atteins le rang de Shōgun', omamori: 3, test: () => Object.values(profil.honneur || {}).some(h => h >= 1500) },
];

// ---------- les OMAMORI : des porte-bonheur qu'on gagne (jamais achetables) ----------
// En l'ouvrant, on le secoue 3 fois : à chaque fois, sa cordelette peut changer de couleur (blanche → rouge → dorée).
export const RARETES = [
  { id: 'blanc', nom: 'Cordelette blanche', couleur: '#f2efe6', monte: 0.35 },
  { id: 'rouge', nom: 'Cordelette rouge', couleur: '#e0402a', monte: 0.2 },
  { id: 'or', nom: 'Cordelette dorée', couleur: '#f2c45a', monte: 0 },
];
export const EMOTES = [
  { id: 'salut', nom: 'Salut', icone: '🙇', base: true },
  { id: 'tournoie', nom: 'Faire tournoyer son sabre', icone: '⚔', base: true },
  { id: 'joie', nom: 'Joie', icone: '🎉' },
  { id: 'defi', nom: 'Défi', icone: '😤' },
  { id: 'meditation', nom: 'Méditation', icone: '🧘' },
];
export const emotesPossedees = () => EMOTES.filter(e => e.base || (profil.emotes || {})[e.id]);
// ce qu'il peut y avoir dedans, et les chances (affichées AVANT l'ouverture)
export const CONTENU = {
  blanc: [{ sorte: 'yens', n: 50, p: 0.75 }, { sorte: 'yens', n: 100, p: 0.2 }, { sorte: 'parchemin', n: 1, p: 0.05 }],
  rouge: [{ sorte: 'yens', n: 150, p: 0.5 }, { sorte: 'parchemin', n: 1, p: 0.3 }, { sorte: 'gemmes', n: 3, p: 0.2 }],
  or: [{ sorte: 'parchemin', n: 2, p: 0.4 }, { sorte: 'gemmes', n: 10, p: 0.3 }, { sorte: 'emote', n: 1, p: 0.3 }],
};
export const texteGain = g => g.sorte === 'yens' ? g.n + ' ¥' : g.sorte === 'gemmes' ? g.n + ' 💎' : g.sorte === 'parchemin' ? g.n + ' Parchemin' + (g.n > 1 ? 's' : '') + ' du Maître 📜' : g.sorte === 'emote' ? (g.emote ? 'L’emote « ' + g.emote.nom + ' » ' + g.emote.icone : 'Une emote nouvelle') : '';
export function donnerOmamori(n) { profil.omamori = (profil.omamori || 0) + n; sauver(); }
export const nbOmamori = () => profil.omamori || 0;
// secouer : renvoie la nouvelle rareté (0, 1 ou 2)
export function secouer(r) { return Math.random() < RARETES[r].monte ? r + 1 : r; }
export function ouvrirOmamori(r) {
  if (!nbOmamori()) return null;
  profil.omamori--;
  const table = CONTENU[RARETES[r].id]; let x = Math.random(), g = table[table.length - 1];
  for (const t of table) { if (x < t.p) { g = t; break; } x -= t.p; }
  g = { ...g };
  if (g.sorte === 'emote') { const libres = EMOTES.filter(e => !e.base && !(profil.emotes || {})[e.id]); if (libres.length) { g.emote = libres[Math.floor(Math.random() * libres.length)]; profil.emotes = profil.emotes || {}; profil.emotes[g.emote.id] = true; } else g = { sorte: 'yens', n: 300 }; }
  if (g.sorte === 'yens') profil.pieces += g.n;
  if (g.sorte === 'gemmes') profil.gemmes += g.n;
  if (g.sorte === 'parchemin') profil.parchemins = (profil.parchemins || 0) + g.n;
  sauver(); return g;
}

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
export function utiliserParchemin(pe, branche) {
  if (!(profil.parchemins > 0)) return 'aucun';
  const n = niveauArbre(pe, branche); if (n >= PRIX_NIVEAU.length) return 'max';
  profil.parchemins--; profil.arbre = profil.arbre || {}; profil.arbre[pe] = profil.arbre[pe] || {}; profil.arbre[pe][branche] = n + 1; sauver(); return 'ok';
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

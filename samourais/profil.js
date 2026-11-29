// LE PROFIL DU JOUEUR : gardé dans son navigateur (pas de compte)
// nom, couleur, yens (dans « pieces »), gemmes, personnage choisi, skins achetés et portés
const CLE = 'samourais_profil_v1';
const DEFAUT = { nom: '', pieces: 1000, gemmes: 0, perso: 'ronin', debloques: { ronin: true }, possedes: { base: true }, skins: {}, parties: 0 };
// (1000 yens au départ : de quoi débloquer un 2e samouraï tout de suite ; ensuite on les gagne en jouant)

let P;
try { P = Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) { P = { ...DEFAUT }; }
if (!P.nom) try { P.nom = localStorage.getItem('sam_nom') || ''; } catch (e) {}
P.possedes = Object.assign({ base: true }, P.possedes);
P.debloques = Object.assign({ ronin: true }, P.debloques); // le Ronin : le personnage de base
if (!P.debloques[P.perso]) P.perso = 'ronin';

export const profil = P;
export function sauver() { try { localStorage.setItem(CLE, JSON.stringify(P)); } catch (e) {} }
export const skinDe = persoId => P.skins[persoId] || 'base';
export function debloquer(id, prix) {
  if (P.debloques[id]) return 'deja';
  if (P.pieces < prix) return 'pas_assez';
  P.pieces -= prix; P.debloques[id] = true; sauver(); return 'ok';
}
export function acheter(skin) {
  if (P.possedes[skin.id]) return 'deja';
  if (P.pieces < skin.prix) return 'pas_assez';
  P.pieces -= skin.prix; P.possedes[skin.id] = true; sauver(); return 'ok';
}

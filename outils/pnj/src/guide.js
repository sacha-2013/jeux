// BRICO, la brique qui explique (le même que dans le créateur de bâtiments) : des missions courtes, puis une aide par onglet.
const BRICO = `<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M20 92V80M76 92V80" stroke="#24304a" stroke-width="7" stroke-linecap="round"/><path d="M12 60 3 48M84 60l9-14" stroke="#24304a" stroke-width="6" stroke-linecap="round"/><rect x="10" y="38" width="76" height="46" rx="8" fill="#ef6a4c"/><path d="M10 76h76v0a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8z" fill="#c94f35"/><path d="M14 40c0-20 14-30 34-30s34 10 34 30z" fill="#ffc83d"/><path d="M42 11h12v22H42z" fill="#ffdf83"/><rect x="6" y="36" width="84" height="8" rx="4" fill="#f2ac12"/><circle cx="34" cy="58" r="7" fill="#fff"/><circle cx="62" cy="58" r="7" fill="#fff"/><circle class="oeil" cx="35" cy="59" r="3.400" fill="#24304a"/><circle class="oeil" cx="61" cy="59" r="3.400" fill="#24304a"/><path d="M38 70q10 8 20 0" fill="none" stroke="#24304a" stroke-width="3.500" stroke-linecap="round"/></svg>`;
export const AIDES = {
  corps: ['Corps', 'Choisis homme ou femme, puis une corpulence.', '« Body fat » règle la graisse, « Masse musculaire » les muscles. Son poids en kilos suit.', 'Plus bas, tu peux changer une seule zone : bras, dos, ventre…', 'Tourne autour avec le doigt ou la souris.'],
  visage: ['Visage', 'Pas d\'idée ? « Un visage au hasard ».', 'Sinon choisis une partie (nez, bouche…) et bouge les curseurs.'],
  cheveux: ['Cheveux', 'Choisis une coupe et une couleur.', 'Tu peux ajouter tes cheveux, un chapeau ou des lunettes en .glb.', 'La barbe et les sourcils se règlent ici aussi.'],
  peau: ['Couleurs', 'Touche une couleur de peau, puis des yeux.', '« Ajouter ma peau » met ta propre image de peau.'],
  vie: ['Vie', 'Touche une animation : il la joue.', 'Choisis une émotion, écris une phrase, et il la dit.'],
  fichier: ['Fichier', 'Tout s\'enregistre tout seul.', '« Envoyer à un ami » fait un fichier que ton pote ouvre avec « Ouvrir un fichier ».', '« Exporter pour le jeu » fabrique la personne avec son squelette et ses animations.'],
};
export function creerGuide(K) {
  const { E, P, stock, son } = K, el = document.getElementById('guide'), $ = q => document.querySelector(q); let k = -1, t = null, dep = null;
  const photo = () => { const p = P(); return { nom: p.id, corps: [p.poids, p.muscle].join(), genre: p.genre, vis: JSON.stringify(p.r), chev: p.cheveux + p.coulCh, peau: p.peau + p.yeux }; };
  const O = o => `#onglets [data-o=${o}]`, bouton = t => () => [...document.querySelectorAll('#contenu button')].find(b => b.textContent.trim() === t);
  const M = [
    { t: 'On choisit sa corpulence. Touche « Musclé » ou « Gros » !', ou: () => K.onglet() === 'corps' ? bouton('Gros')() : $(O('corps')), ok: d => photo().corps !== d.corps },
    { t: 'Maintenant sa tête. Touche « Visage », puis « Un visage au hasard ».', ou: () => K.onglet() === 'visage' ? $('#b-visage') : $(O('visage')), ok: d => photo().vis !== d.vis },
    { t: 'Change sa coupe dans « Cheveux ».', ou: () => K.onglet() === 'cheveux' ? bouton('Afro')() : $(O('cheveux')), ok: d => photo().chev !== d.chev },
    { t: 'Choisis une couleur de peau ou d\'yeux dans « Couleurs ».', ou: () => K.onglet() === 'peau' ? $('#contenu .coul button:not(.on)') : $(O('peau')), ok: d => photo().peau !== d.peau },
    { t: 'Fais-le danser ! Touche « Vie », puis « Danser ».', ou: () => K.onglet() === 'vie' ? bouton('Danser')() : $(O('vie')), ok: () => K.perso().clipK === 'Dance_Loop' },
    { t: 'Le meilleur pour la fin : touche « Dire » et il te parle !', ou: () => K.onglet() === 'vie' ? $('#b-dire') : $(O('vie')), ok: () => !!K.perso().parole },
  ];
  const cible = n => { document.querySelectorAll('.montre').forEach(x => x !== n && x.classList.remove('montre')); if (n && !n.classList.contains('montre')) { n.classList.add('montre'); if (n.closest('#contenu')) n.scrollIntoView({ block: 'center', inline: 'center' }); } };
  const garder = v => stock.mettre('etat', 'guide', v).catch(() => { });
  function bulle(txt, ...b) { el.hidden = false; el.classList.remove('pose'); const c = E('div', { class: 'brico' }); c.innerHTML = BRICO; el.replaceChildren(c, E('div', { class: 'dit' }, E('div', { class: 'mots' }, txt), b.length ? E('div', { class: 'rang' }, b) : '')); }
  function fermer() { el.hidden = true; el.replaceChildren(); cible(null); clearInterval(t); t = null; k = -1; }
  function mission(n) {
    k = n; if (n >= M.length) { clearInterval(t); t = null; cible(null); garder('fini'); return; } dep = photo(); bulle([E('b', {}, `Mission ${n + 1} sur ${M.length}`), M[n].t], E('button', { onclick: () => mission(n + 1) }, 'Passer'), E('button', { class: 'leger', onclick: () => { fermer(); garder('fini'); } }, 'Fermer')); if (n === M.length - 1) el.querySelector('.rang button').remove(); clearInterval(t); t = setInterval(() => { el.classList.toggle('pose', false); const q = photo(); if (q.nom !== dep.nom) { dep = q; return; } if (M[k].ok(dep)) { son('gagne'); fete(k === M.length - 1 ? 150 : 45); if (k === M.length - 1) { fermer(); garder('fini'); setTimeout(finale, 900); } else mission(k + 1); return; } if (!document.getElementById('fond').hidden) return; cible(M[k].ou()); }, 260);
  }
  function finale() { const a = setInterval(() => { clearInterval(a); bulle([E('b', {}, 'Bravo, tu sais tout faire !'), 'Le bouton ? explique chaque onglet si tu oublies.'], E('button', { class: 'fort', onclick: fermer }, 'Super')); }, 400); }
  function accueil() { bulle([E('b', {}, 'Salut ! Moi, c\'est Brico.'), 'Je t\'apprends à créer des gens en 6 petites missions. Ça prend 2 minutes.'], E('button', { class: 'fort', onclick: () => { son('pop'); mission(0); } }, 'C\'est parti !'), E('button', { class: 'leger', onclick: () => { fermer(); garder('fini'); } }, 'Je me débrouille')); }
  function aide(o) { if (k >= 0) return fermer(); if (!el.hidden) return fermer(); const [n, ...L] = AIDES[o]; bulle([E('b', {}, n), E('ul', {}, L.map(x => E('li', {}, x)))], E('button', { class: 'fort', onclick: fermer }, 'Compris')); }
  function fete(n) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const c = document.getElementById('fete'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; c.style.display = 'block'; const C = ['#ff5fa2', '#ffc83d', '#3aa0ff', '#33c481', '#8a63f2', '#ff7a45'], P = Array.from({ length: n }, () => ({ x: innerWidth * (.3 + Math.random() * .5), y: innerHeight * .55, vx: (Math.random() - .5) * 13, vy: -7 - Math.random() * 11, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: C[Math.random() * 6 | 0], s: 6 + Math.random() * 7 })); let f = 0; (function pas() { g.clearRect(0, 0, c.width, c.height); for (const p of P) { p.vy += .38; p.x += p.vx; p.y += p.vy; p.vx *= .985; p.a += p.va; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); g.restore(); } if (++f < 95) requestAnimationFrame(pas); else c.style.display = 'none'; })(); }
  if (!K.sansGuide) stock.lire('etat', 'guide').then(v => { if (v !== 'fini') accueil(); }).catch(accueil);
  return { recommencer() { fermer(); accueil(); }, aide, fete, get mission() { return k; } };
}

// 🌐 LE SYSTÈME MULTIJOUEUR (réutilisable dans tous nos petits jeux)
// Sans serveur à nous, et SANS COMPTE : les appareils se parlent directement (WebRTC).
// PeerJS (gratuit) sert seulement à les mettre en contact au début, avec le code de la partie.
// Celui qui crée la partie est l'HÔTE : il reçoit l'état de chacun et le renvoie à tout le monde.
//
// Dans un jeu :
//   import * as Multi from './multijoueur.js';
//   const p = await Multi.creerPartie('samourai', { nom, couleur });      // ou Multi.rejoindrePartie('samourai', code, {…})
//   p.code                       le code à donner aux amis
//   p.monEtat({ x, y, a, pv })   MON état (envoyé ~20 fois par seconde tout seul)
//   p.joueurs()                  [{ id, nom, couleur, estMoi, estHote, etat }]
//   p.etatLisse(id)              l'état d'un autre joueur, adouci (mouvements fluides)
//   p.envoyer('coup', {…}) / p.quand('coup', (donnees, joueur) => …)    les « moments » (un coup, un sort…)
//   p.quandJoueurs(liste => …)   quelqu'un arrive ou part
//   p.quandFin(raison => …)      la partie s'arrête (l'hôte est parti, la connexion est coupée…)
//   p.estHote()                  c'est l'hôte qui décide (qui est le boss, le chrono…)
//   p.ping                       le temps d'un aller-retour avec l'hôte, en ms
//   await p.quitter()

const PREFIXE = 'ptitsjeux-emmanuel-';   // pour que nos codes ne croisent pas ceux d'autres jeux
const MAX_JOUEURS = 10;
const CADENCE = 33;                       // ms entre deux envois d'état (30 par seconde) — (01/12) moins de décalage entre les appareils
const DELAI = 70;                         // on montre les autres avec 0,07 s de retard : fluide, et moins de décalage (01/12)
const OPTIONS = { debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] } };

const nettoyer = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
export function nouveauCode() { const L = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 4; i++) s += L[Math.floor(Math.random() * L.length)]; return s; }
const okCouleur = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#cccccc';
const okNom = n => (String(n || '').trim().slice(0, 14) || 'Joueur');

function nouveauPeer(id) {
  return new Promise((ok, non) => {
    if (!window.Peer) return non(new Error('peerjs_absent'));
    const peer = id ? new Peer(id, OPTIONS) : new Peer(OPTIONS);
    const t = setTimeout(() => { try { peer.destroy(); } catch (e) {} non(new Error('delai')); }, 12000);
    peer.once('open', () => { clearTimeout(t); ok(peer); });
    peer.once('error', e => { clearTimeout(t); try { peer.destroy(); } catch (x) {} non(e); });
  });
}

export async function creerPartie(jeu, infos = {}, codeVoulu) {
  if (codeVoulu) { const code = nettoyer(codeVoulu); const peer = await nouveauPeer(PREFIXE + nettoyer(jeu) + '-' + code); return new Partie(peer, code, infos, true, null); } // (01/12) une partie au code connu (les parties ouvertes) ; si le code est pris : erreur 'unavailable-id'
  for (let essai = 0; essai < 4; essai++) {
    const code = nouveauCode();
    try { const peer = await nouveauPeer(PREFIXE + nettoyer(jeu) + '-' + code); return new Partie(peer, code, infos, true, null); }
    catch (e) { if (e && e.type === 'unavailable-id') continue; throw e; }   // code déjà pris : on en tire un autre
  }
  throw new Error('pas_de_code');
}

export async function rejoindrePartie(jeu, code, infos = {}) {
  code = nettoyer(code);
  if (code.length < 2) throw new Error('code_invalide');
  const peer = await nouveauPeer(null);
  const conn = await new Promise((ok, non) => {
    const c = peer.connect(PREFIXE + nettoyer(jeu) + '-' + code, { serialization: 'json', reliable: true });
    const t = setTimeout(() => non(new Error('hote_introuvable')), 12000);
    c.once('open', () => { clearTimeout(t); ok(c); });
    peer.once('error', e => { clearTimeout(t); non(e && e.type === 'peer-unavailable' ? new Error('hote_introuvable') : e); });
  }).catch(e => { try { peer.destroy(); } catch (x) {} throw e; });
  return new Partie(peer, code, infos, false, conn);
}

class Partie {
  constructor(peer, code, infos, hote, connHote) {
    this.peer = peer; this.code = code; this.hote = hote; this.connHote = connHote;
    this.id = peer.id; this.ping = hote ? 0 : null; this.fini = false;
    this.moi = { id: peer.id, nom: okNom(infos.nom), couleur: okCouleur(infos.couleur), depuis: Date.now() };
    this._etat = {}; this._infos = new Map(); this._hist = new Map(); this._joueurs = [];
    this._fJ = []; this._fM = new Map(); this._fFin = []; this._fR = []; this._conns = new Map(); this._vu = performance.now(); this._reco = false;
    this._infos.set(this.id, this.moi);
    if (hote) {
      peer.on('connection', c => this._nouveauVenu(c));
      this._tic = setInterval(() => this._diffuser(), CADENCE);
    } else {
      this._brancher(connHote);
      this._tic = setInterval(() => { const c = this.connHote; if (c && c.open && !this._sature(c)) c.send({ t: 'e', e: this._etat }); }, CADENCE);
      // (01/12) on surveille la connexion : plus rien de l'hôte depuis 7 s → on essaie de se reconnecter
      this._tPing = setInterval(() => { const c = this.connHote; if (c && c.open) c.send({ t: 'p', h: performance.now() }); if (!this._reco && performance.now() - this._vu > 7000) this._perdu(); }, 1000);
    }
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} }); // le serveur de contact a coupé : on se reconnecte (la partie continue)
    this._majJoueurs();
  }

  // ---------- côté HÔTE ----------
  _nouveauVenu(c) {
    c.on('open', () => {
      const ancien = this._conns.get(c.peer); if (ancien && ancien !== c) { this._conns.set(c.peer, c); try { ancien.close(); } catch (e) {} return; } // il revient après une coupure
      if (this._conns.size + 1 >= MAX_JOUEURS) { c.send({ t: 'plein' }); setTimeout(() => c.close(), 300); return; }
      this._conns.set(c.peer, c);
    });
    c.on('data', d => {
      if (!d || typeof d !== 'object') return;
      const id = c.peer;
      if (d.t === 'salut') { this._infos.set(id, { id, nom: okNom(d.nom), couleur: okCouleur(d.couleur), depuis: Date.now() }); this._envoyerListe(); this._majJoueurs(); }
      else if (d.t === 'e' && d.e && typeof d.e === 'object') this._noterEtat(id, d.e);
      else if (d.t === 'm' && typeof d.k === 'string') this._moment(d.k.slice(0, 24), d.d, id, true);
      else if (d.t === 'p' && typeof d.h === 'number') c.send({ t: 'pp', h: d.h });
    });
    const part = () => { if (this._conns.get(c.peer) !== c) return; this._conns.delete(c.peer); this._infos.delete(c.peer); this._hist.delete(c.peer); this._envoyerListe(); this._majJoueurs(); }; // (01/12) un joueur qui revient (même id) garde sa place
    c.on('close', part); c.on('error', part);
  }
  _envoyerListe() { const j = [...this._infos.values()]; for (const c of this._conns.values()) if (c.open) c.send({ t: 'liste', j }); }
  _diffuser() {
    const s = { [this.id]: this._etat };
    for (const id of this._conns.keys()) { const h = this._hist.get(id); if (h && h.length) s[id] = h[h.length - 1].e; }
    for (const c of this._conns.values()) if (c.open && !this._sature(c)) c.send({ t: 'tous', s });
  }

  // ---------- côté JOUEUR ----------
  _brancher(c) {
    this.connHote = c; this._vu = performance.now();
    c.on('data', d => { if (c === this.connHote) { this._vu = performance.now(); this._recuDeHote(d); } });
    c.on('close', () => { if (c === this.connHote) this._perdu(); });
    c.on('error', () => { if (c === this.connHote) this._perdu(); });
    c.send({ t: 'salut', nom: this.moi.nom, couleur: this.moi.couleur });
  }
  // (01/12) LA CONNEXION EST COUPÉE (téléphone en veille, wifi qui saute…) : on ne quitte pas tout de suite, on essaie de revenir pendant 25 s
  async _perdu() {
    if (this.fini || this._reco) return; this._reco = true;
    for (const f of this._fR) try { f(true); } catch (e) {}
    const hoteId = this.connHote && this.connHote.peer, fin = performance.now() + 25000;
    try { this.connHote && this.connHote.close(); } catch (e) {}
    while (!this.fini && performance.now() < fin) {
      try {
        if (this.peer.disconnected && !this.peer.destroyed) { try { this.peer.reconnect(); } catch (e) {} await new Promise(r => setTimeout(r, 1500)); }
        const c = await new Promise((ok, non) => {
          const c2 = this.peer.connect(hoteId, { serialization: 'json', reliable: true });
          const t = setTimeout(() => { try { c2.close(); } catch (e) {} non(new Error('delai')); }, 6000);
          c2.once('open', () => { clearTimeout(t); ok(c2); }); c2.once('error', e => { clearTimeout(t); non(e); });
        });
        this._brancher(c); this._reco = false;
        for (const f of this._fR) try { f(false); } catch (e) {}
        return;
      } catch (e) { await new Promise(r => setTimeout(r, 1500)); }
    }
    this._reco = false; this._finir('connexion_coupee');
  }
  _sature(c) { const dc = c && c.dataChannel; return !!(dc && dc.bufferedAmount > 64000); } // le réseau n'arrive plus à suivre : on saute un envoi d'état (le suivant le remplace)
  _recuDeHote(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'tous' && d.s && typeof d.s === 'object') { for (const id in d.s) if (id !== this.id && d.s[id] && typeof d.s[id] === 'object') this._noterEtat(id, d.s[id]); }
    else if (d.t === 'liste' && Array.isArray(d.j)) {
      this._infos = new Map(d.j.slice(0, MAX_JOUEURS).map(x => [String(x.id), { id: String(x.id), nom: okNom(x.nom), couleur: okCouleur(x.couleur), depuis: +x.depuis || 0 }]));
      if (!this._infos.has(this.id)) this._infos.set(this.id, this.moi);
      for (const k of [...this._hist.keys()]) if (!this._infos.has(k)) this._hist.delete(k);
      this._majJoueurs();
    }
    else if (d.t === 'm' && typeof d.k === 'string') this._moment(d.k, d.d, String(d.de), false);
    else if (d.t === 'pp' && typeof d.h === 'number') this.ping = Math.round(performance.now() - d.h);
    else if (d.t === 'plein') this._finir('partie_pleine');
    else if (d.t === 'fin') this._finir('hote_parti'); // l'hôte a vraiment quitté
  }

  // ---------- commun ----------
  _noterEtat(id, e) {
    let h = this._hist.get(id); if (!h) { h = []; this._hist.set(id, h); }
    h.push({ e, r: performance.now() }); if (h.length > 24) h.shift();
  }
  _moment(k, d, de, relayer) {
    if (this.hote && relayer) for (const c of this._conns.values()) if (c.open) c.send({ t: 'm', k, d, de });
    const fs = this._fM.get(k); if (!fs) return;
    const j = this._joueurs.find(x => x.id === de) || { id: de, nom: '?', couleur: '#cccccc', estMoi: de === this.id };
    for (const f of fs) try { f(d, j); } catch (e) { console.error(e); }
  }
  _majJoueurs() {
    const hoteId = this.hote ? this.id : this.connHote && this.connHote.peer;
    const js = [...this._infos.values()].map(i => ({ ...i, estMoi: i.id === this.id, estHote: i.id === hoteId, etat: i.id === this.id ? this._etat : ((this._hist.get(i.id) || []).slice(-1)[0] || {}).e || {} }));
    js.sort((a, b) => (b.estHote - a.estHote) || a.depuis - b.depuis);
    this._joueurs = js;
    for (const f of this._fJ) try { f(js); } catch (e) { console.error(e); }
  }
  _finir(raison) {
    if (this.fini) return; this.fini = true;
    clearInterval(this._tic); clearInterval(this._tPing);
    try { this.peer.destroy(); } catch (e) {}
    for (const f of this._fFin) try { f(raison); } catch (e) {}
  }

  monEtat(etat) { Object.assign(this._etat, etat); }
  joueurs() { return this._joueurs; }
  estHote() { return this.hote; }
  quandJoueurs(f) { this._fJ.push(f); f(this._joueurs); return () => { this._fJ = this._fJ.filter(x => x !== f); }; }
  quandReconnexion(f) { this._fR.push(f); } // (01/12) f(true) : la connexion est coupée, on essaie de revenir ; f(false) : c'est revenu
  quandFin(f) { this._fFin.push(f); return () => { this._fFin = this._fFin.filter(x => x !== f); }; }
  quand(k, f) { if (!this._fM.has(k)) this._fM.set(k, []); this._fM.get(k).push(f); return () => this._fM.set(k, (this._fM.get(k) || []).filter(x => x !== f)); }
  envoyer(k, d) {
    k = String(k).slice(0, 24);
    if (this.hote) this._moment(k, d, this.id, true);
    else if (this.connHote.open) this.connHote.send({ t: 'm', k, d });
  }
  etatLisse(id) {
    const h = this._hist.get(id); if (!h || !h.length) return null;
    const t = performance.now() - DELAI;
    if (h.length === 1 || t <= h[0].r) return h[0].e;
    for (let i = h.length - 1; i > 0; i--) {
      const a = h[i - 1], b = h[i];
      if (t >= a.r) {
        if (t >= b.r) return b.e;
        const k = (t - a.r) / Math.max(1, b.r - a.r), o = {};
        for (const c in b.e) { const va = a.e[c], vb = b.e[c]; o[c] = (typeof va === 'number' && typeof vb === 'number' && c !== 'a') ? va + (vb - va) * k : vb; }
        if (typeof a.e.a === 'number' && typeof b.e.a === 'number') { let d = b.e.a - a.e.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; o.a = a.e.a + d * k; }
        return o;
      }
    }
    return h[h.length - 1].e;
  }
  async quitter() {
    if (this.hote) for (const c of this._conns.values()) try { if (c.open) c.send({ t: 'fin' }); setTimeout(() => { try { c.close(); } catch (e) {} }, 150); } catch (e) {}
    else try { this.connHote.close(); } catch (e) {}
    this._fFin = []; this._finir('quitte');
  }
}

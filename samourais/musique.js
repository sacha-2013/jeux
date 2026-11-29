// LA MUSIQUE (faite par le navigateur, sans fichier) : provisoire, en attendant de vraies musiques choisies ensemble
// - à l'accueil et au lobby : un koto calme (gamme japonaise « in »), une flûte douce et un bourdon grave
// - au combat : des tambours taiko et un bourdon tendu
let ctx = null, sortie = null, echo = null, volume = 0.5, mode = 'calme', minuteur = null, prochain = 0, pas = 0;
const GAMME = [146.83, 155.56, 196.0, 220.0, 233.08]; // ré, mi bémol, sol, la, si bémol : la gamme « in », très japonaise

export function demarrer() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  sortie = ctx.createGain(); sortie.gain.value = volume * 0.5; sortie.connect(ctx.destination);
  // un petit écho, comme dans un temple
  echo = ctx.createDelay(1); echo.delayTime.value = 0.38; const retour = ctx.createGain(); retour.gain.value = 0.32;
  const filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 1800;
  echo.connect(filtre); filtre.connect(retour); retour.connect(echo); filtre.connect(sortie);
  prochain = ctx.currentTime + 0.2; minuteur = setInterval(planifier, 120);
  bourdon();
}
export function reglerVolume(v) { volume = v; if (sortie) sortie.gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.2); }
export function changerMode(m) { if (m === mode) return; mode = m; pas = 0; if (ctx) { prochain = ctx.currentTime + 0.3; bourdon(); } }

let bourdonNodes = null;
function bourdon() { // une note grave qui tient, très douce
  if (bourdonNodes) { const [o, g] = bourdonNodes; g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); setTimeout(() => o.stop(), 3000); }
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = mode === 'combat' ? 'sawtooth' : 'triangle'; o.frequency.value = mode === 'combat' ? 55 : 73.42;
  f.type = 'lowpass'; f.frequency.value = mode === 'combat' ? 220 : 300;
  g.gain.value = 0; g.gain.setTargetAtTime(mode === 'combat' ? 0.08 : 0.05, ctx.currentTime, 1.5);
  o.connect(f); f.connect(g); g.connect(sortie); o.start(); bourdonNodes = [o, g];
}
function koto(freq, t, force = 0.25) { // une corde pincée
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = freq; o2.frequency.value = freq * 2.01;
  f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 1.2);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(force, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
  o.connect(f); o2.connect(f); f.connect(g); g.connect(sortie); g.connect(echo);
  o.start(t); o2.start(t); o.stop(t + 2.3); o2.stop(t + 2.3);
}
function flute(freq, t, duree) { // un souffle de flûte (shakuhachi)
  const o = ctx.createOscillator(), g = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain();
  o.type = 'sine'; o.frequency.value = freq; vib.frequency.value = 5; vg.gain.value = freq * 0.012; vib.connect(vg); vg.connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.4); g.gain.setValueAtTime(0.09, t + duree - 0.5); g.gain.linearRampToValueAtTime(0, t + duree);
  o.connect(g); g.connect(sortie); g.connect(echo); o.start(t); vib.start(t); o.stop(t + duree); vib.stop(t + duree);
}
function taiko(t, force = 1) { // un coup de tambour
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
  g.gain.setValueAtTime(0.5 * force, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  o.connect(g); g.connect(sortie); o.start(t); o.stop(t + 0.65);
  const n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const gn = ctx.createGain(); gn.gain.value = 0.12 * force; n.buffer = b; n.connect(gn); gn.connect(sortie); n.start(t);
}
function planifier() {
  if (!ctx || volume <= 0) return;
  while (prochain < ctx.currentTime + 0.6) {
    if (mode === 'combat') { // le rythme des tambours : DON . don don . DON . . don
      const motif = [1, 0, 0.6, 0.6, 0, 1, 0, 0.5], tempo = 0.27;
      const f = motif[pas % motif.length]; if (f) taiko(prochain, f);
      if (pas % 32 === 0) koto(GAMME[0] / 2, prochain, 0.3);
      prochain += tempo; pas++;
    } else { // calme : quelques notes de koto, parfois un silence, parfois la flûte
      const r = Math.random();
      if (r < 0.62) koto(GAMME[Math.floor(Math.random() * GAMME.length)] * (Math.random() < 0.3 ? 2 : 1), prochain, 0.18 + Math.random() * 0.1);
      if (pas % 16 === 8 && Math.random() < 0.6) flute(GAMME[Math.floor(Math.random() * 3) + 2] * 2, prochain, 2.6);
      prochain += [0.6, 0.6, 1.2, 0.3][Math.floor(Math.random() * 4)]; pas++;
    }
  }
}

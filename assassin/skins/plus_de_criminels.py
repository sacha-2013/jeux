import json,re,sys
src=sys.argv[1]; out=sys.argv[2]
h=open(src,encoding='utf8').read(); m=list(re.finditer(r'sources\s*=\s*(?=\{")',h))[-1]; i=m.end(); mods,n=json.JSONDecoder().raw_decode(h[i:]); s=mods['jeu.js']
def r(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'introuvable ({s.count(a)}) : {a[:90]}')
    s=s.replace(a,b)
# 1. plus de groupes actifs en même temps
r("const QUARTIERS = { coins: [], grille: new Map(), actifs: new Map(), t: 0, max: TEL ? 5 : 9 };",
  "const QUARTIERS = { coins: [], grille: new Map(), actifs: new Map(), t: 0, max: TEL ? 10 : 20 }; // 24/12 (sa demande « plein de criminels partout ») : 5/9 → 10/20 groupes")
# 2. groupes plus gros + bataillons
r("  traine: [['poings', 'chill', 'moyen', 1], ['couteau', 'boire', 'frele', 1]],\n};",
  """  traine: [['poings', 'chill', 'moyen', 1], ['couteau', 'boire', 'frele', 1]],
  // 24/12 : les BATAILLONS (quartiers chauds) : une vraie bande armée
  bataillon: [['tireur', 'guet', 'moyen', 2], ['brute', 'discussion', 'costaud', 2], ['couteau', 'chill', 'frele', 1], ['tireur', 'verifier_arme', 'costaud', 2], ['couteau', 'fumer', 'moyen', 1], ['poings', 'scroller', 'moyen', 1], ['tireur', 'cent_pas', 'frele', 1]],
};
// 24/12 : chaque groupe a 0 à 3 membres en plus, pris dans cette liste
const RENFORTS = [['couteau', 'fumer', 'frele', 1], ['poings', 'boire', 'moyen', 1], ['tireur', 'scroller', 'moyen', 1], ['couteau', 'chill', 'moyen', 1], ['brute', 'cent_pas', 'costaud', 1], ['poings', 'telephone', 'frele', 1]];""")
# 3. presque tous les îlots, deux coins par îlot dans les quartiers chauds, plus de groupes le jour, bataillons
r("""    const q = quartierEn((x0 + x1) / 2, (z0 + z1) / 2), h = hasardRue(i, j);
    if (h() > 0.85) continue;
    const k = Math.floor(h() * 4), cx = k & 1 ? x1 - 1.2 : x0 + 1.2, cz = k & 2 ? z1 - 1.2 : z0 + 1.2;""",
  """    const q = quartierEn((x0 + x1) / 2, (z0 + z1) / 2), h = hasardRue(i, j);
    if (h() > 0.97) continue; // 24/12 : presque tous les îlots (avant : 85 %)
    const k0 = Math.floor(h() * 4), nk = (crime[q] ?? 0.5) >= 0.5 ? 2 : 1; // deux coins par îlot dans les quartiers chauds
    for (let kk = 0; kk < nk; kk++) { const k = kk ? 3 - k0 : k0, cx = k & 1 ? x1 - 1.2 : x0 + 1.2, cz = k & 2 ? z1 - 1.2 : z0 + 1.2;""")
r("""    const coin = { id: QUARTIERS.coins.length, x: cx, z: cz, sx, sz, q, genre, modele: GENRE_VERS_MODELE[genre] || 'traine', crime: crime[q] ?? 0.5, jour: h() < 0.45, vide: 0, rang: q === 'port' || q === 'centre' || q === 'nord' ? 1 : 0 };
    QUARTIERS.coins.push(coin);
    const kg = Math.floor(cx / 200) + ',' + Math.floor(cz / 200); if (!QUARTIERS.grille.has(kg)) QUARTIERS.grille.set(kg, []); QUARTIERS.grille.get(kg).push(coin);
  }""",
  """    const bat = (crime[q] ?? 0.5) >= 0.7 && h() < 0.3; // 24/12 : des BATAILLONS dans les quartiers chauds
    const coin = { id: QUARTIERS.coins.length, x: cx, z: cz, sx, sz, q, genre, modele: bat ? 'bataillon' : GENRE_VERS_MODELE[genre] || 'traine', crime: crime[q] ?? 0.5, jour: h() < 0.65, vide: 0, rang: q === 'port' || q === 'centre' || q === 'nord' ? 1 : 0 };
    QUARTIERS.coins.push(coin);
    const kg = Math.floor(cx / 200) + ',' + Math.floor(cz / 200); if (!QUARTIERS.grille.has(kg)) QUARTIERS.grille.set(kg, []); QUARTIERS.grille.get(kg).push(coin);
  } }""")
# 4. renforts + skins pour tous (plus de couleur forcée)
r("""  const M = MODELES_GROUPE[c.modele], h = hasardRue(c.id, Math.floor(sim.time / 1440)), ens = [];""",
  """  const h = hasardRue(c.id, Math.floor(sim.time / 1440)), ens = [], M = MODELES_GROUPE[c.modele].slice();
  { const nr = Math.floor(h() * (c.crime >= 0.7 ? 4 : c.crime >= 0.45 ? 3 : 2)); for (let r = 0; r < nr; r++) M.push(RENFORTS[Math.floor(h() * RENFORTS.length)]); } // 24/12 : 0 à 3 en plus""")
r("""    const [role, act, gab, rang0] = M[n], le = n % 2 ? 1 : -1, pas = Math.ceil(n / 2) * 1.6;""",
  """    const [role, act, gab, rang0] = M[n], le = n % 2 ? 1 : -1, pas = Math.ceil(n / 2) * 1.4;""")
r("""      style: ['pauvre', 'normal', 'violent'][Math.floor(h() * 3)], couleur: COULEURS_CRIMINELS[Math.floor(h() * COULEURS_CRIMINELS.length)],""",
  """      style: ['pauvre', 'normal', 'violent'][Math.floor(h() * 3)], skin: Math.floor(h() * 97), // 24/12 : les criminels de quartier portent les skins (avant : une couleur forcée = l'ancien mannequin)""")
# 5. pas plus de 2 groupes qui apparaissent d'un coup (pas d'à-coup)
r("""  for (const [, c] of proches) { if (QUARTIERS.actifs.size >= QUARTIERS.max) break; activerCoin(c); }""",
  """  let nv = 0; for (const [, c] of proches) { if (QUARTIERS.actifs.size >= QUARTIERS.max || nv >= 2) break; activerCoin(c); nv++; } // 24/12 : 2 groupes au plus par tour""")
# 6. fluidité : les criminels de quartier tranquilles et loin (> 45 m) ne sont calculés qu'une image sur 3
r("function majEnnemis(dt) {\n  horlogeJeu.n++;","function majEnnemis(dt0) {\n  const dt = dt0; horlogeJeu.n++;")
r("""  for (const e of ENNEMIS) {
    const dx = J.pos.x - e.pos.x, dz = J.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    const vers = new V3(dx / Math.max(d, 1e-3), 0, dz / Math.max(d, 1e-3));
    if (e.absent) {""",
  """  for (const e of ENNEMIS) {
    const dx = J.pos.x - e.pos.x, dz = J.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    // 24/12 (fluidité avec beaucoup de criminels) : loin et tranquille = calculé une image sur 3, avec le temps accumulé
    e.dtAcc = (e.dtAcc || 0) + dt0; if (e.pl.quartier && d > 45 && e.etat === 'garde' && !e.combo && e.hp > 0 && (horlogeJeu.n + ENNEMIS.indexOf(e)) % 3) continue;
    const dt = Math.min(0.12, e.dtAcc); e.dtAcc = 0;
    const vers = new V3(dx / Math.max(d, 1e-3), 0, dz / Math.max(d, 1e-3));
    if (e.absent) {""")
mods['jeu.js']=s; h=h[:i]+json.dumps(mods,ensure_ascii=False).replace('</','<\\/')+h[i+n:]
h=re.sub(r'(id="version">[^<]*)',lambda q:q[1]+' + criminels',h,count=1)
open(out,'w',encoding='utf8').write(h); print('ok',len(h)//1024,'Ko')

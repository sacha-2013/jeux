"""Ajoute les skins (PNJ faits avec l'outil) aux criminels d'Assassin. Marche sur n'importe quelle version : il ne touche qu'à quelques lignes de jeu.js.
python3 appliquer_skins.py ENTREE.html SORTIE.html   (les fichiers skin_*.glb doivent être à côté de ce script)"""
import base64,json,re,sys
from pathlib import Path
ici=Path(__file__).parent; src,out=map(Path,sys.argv[1:3])
if src.resolve()==out.resolve(): raise SystemExit('Choisis un autre nom pour la sortie.')
html=src.read_text(encoding='utf8'); m=list(re.finditer(r'sources\s*=\s*(?=\{")',html))[-1]; i=m.end(); mods,n=json.JSONDecoder().raw_decode(html[i:]); s=mods['jeu.js']
if 'function skinPour' in s: raise SystemExit('Les skins sont déjà dans cette version.')
def r(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'Ligne introuvable ou en double ({s.count(a)}) : {a[:90]}')
    s=s.replace(a,b)
noms=sorted(p.name for p in ici.glob('skin_*.glb'))
r("function creerEnnemi(pl, i) {", """// ---------- LES SKINS (21/12) : les PNJ de l'outil, sur le même squelette que le mannequin. 2 modèles : de près / de loin ----------
const FICHIERS_SKINS = """+json.dumps(['modeles/'+x for x in noms])+""", SKINS = [];
function chargerSkins(L) { for (const g of L) { if (!g) continue; const o = g.scene.getObjectByName('PNJ'); if (o) SKINS.push({ o, k: o.userData.bassinK, d: o.userData.bassinD, nom: o.userData.nom, clips: {} }); } }
// qui porte un skin : tous les criminels, sauf ceux qui ont leur propre couleur (le Représentant, le Corbeau…)
function skinPour(pl, i) { return !SKINS.length || pl.couleur ? null : SKINS[(pl.skin ?? i) % SKINS.length]; }
// les animations du jeu, avec la longueur des jambes et des bras de CE corps : on garde les rotations, et la hauteur du bassin est adaptée
function clipDe(e, nom) {
  const c = clipsCrim[nom], S = e.skin; if (!c || !S) return c; if (S.clips[nom]) return S.clips[nom];
  const L = []; for (const t of c.tracks) { if (t.name.endsWith('.quaternion')) L.push(t); else if (t.name === 'DEF-hips.position') { const p = t.clone(); p.values = Float32Array.from(t.values, (v, j) => (j % 3 === 2 ? v + S.d : v) * S.k); L.push(p); } }
  return S.clips[nom] = new c.constructor(c.name, c.duration, L);
}
function creerCorpsSkin(S, echelle = 1) {
  const o = SkeletonUtils.clone(S.o), b = {}, mats = []; let pres = null, loin = null, mat = null;
  o.traverse(m => { if (m.isBone) b[m.name] = m; if (!m.isMesh) return; if (!mat) { mat = m.material.clone(); mats.push(mat); } m.material = mat; m.castShadow = true; m.frustumCulled = true; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere.clone(); m.boundingSphere.radius *= 1.6; if (m.name === 'skin_0') pres = m; else loin = m; });
  if (pres) pres.visible = false; if (echelle !== 1) o.scale.multiplyScalar(echelle); scene.add(o);
  return { o, mats, b, mx: new THREE.AnimationMixer(o), A: {}, skin: S, pres, loin };
}
function detailSkin(e) { const d = e.pos.distanceTo(cam.position) * (cam.fov / 60), p = d < (e.pres.visible ? 1.15 : 1) * (TEL ? 7 : 13); if (e.pres.visible !== p) { e.pres.visible = p; e.loin.visible = !p; } }
function creerEnnemi(pl, i) {""")
r("  const corps = creerCorps(pl.couleur || COULEURS_CRIMINELS[i % COULEURS_CRIMINELS.length], R0.echelle || 1);",
  "  const S0 = skinPour(pl, i), corps = S0 ? creerCorpsSkin(S0, R0.echelle || 1) : creerCorps(pl.couleur || COULEURS_CRIMINELS[i % COULEURS_CRIMINELS.length], R0.echelle || 1);")
r("e.A[nom] = e.mx.clipAction(clipsCrim[nom]);","e.A[nom] = e.mx.clipAction(clipDe(e, nom));")
r("  const c = clipsCrim[nom]; if (!c) return;\n  if (e.geste)","  const c = clipDe(e, nom); if (!c) return;\n  if (e.geste)")
r("function animerCriminel(e, dt, cibles2, vLoco) {","function animerCriminel(e, dt, cibles2, vLoco) {\n  if (e.skin) detailSkin(e);")
r("cible.o.traverse(m => { if (m.isSkinnedMesh) meshes.push(m); });","cible.o.traverse(m => { if (m.isSkinnedMesh && m.name !== 'skin_0') meshes.push(m); });")
r("charge('modeles/criminel.glb', 'c')]).then(([gp, gh, gc]) => {","charge('modeles/criminel.glb', 'c'), Promise.all(FICHIERS_SKINS.map(f => charge(f, 'd').catch(() => null)))]).then(([gp, gh, gc, gs]) => {")
r("    chargerCriminel(gc);","    chargerSkins(gs); chargerCriminel(gc);")
mods['jeu.js']=s; html=html[:i]+json.dumps(mods,ensure_ascii=False).replace('</','<\\/')+html[i+n:]
a='"modeles/criminel.glb":['; assert html.count(a)==1
html=html.replace(a,''.join(f'"modeles/{x}":["model/gltf-binary","{base64.b64encode((ici/x).read_bytes()).decode()}"],\n' for x in noms)+a)
html=re.sub(r'(id="version">[^<]*)',lambda q:q[1]+' + skins',html,count=1); out.write_text(html,encoding='utf8'); print(out,len(html)//1024,'Ko, skins :',noms)

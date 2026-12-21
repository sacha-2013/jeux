"""Construit la V12.27 depuis le HTML V12.26 exact. Ne modifie jamais l'entrée."""
import hashlib,json,sys
from pathlib import Path
src=Path(sys.argv[1] if len(sys.argv)>1 else 'ASSASSIN_V12_26_Panier.html')
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_27_Livraisons.html')
if src.resolve()==out.resolve():raise SystemExit('Choisir un nouveau fichier de sortie.')
original=src.read_bytes()
if hashlib.sha256(original).hexdigest()!='f4fc8e888846754040e40214114a704ff50e38a6ba544029f18084a1aa6b4abf':raise SystemExit('Version inattendue : ne pas écraser le travail de Claude.')
html=original.decode();i=html.index('const sources=')+len('const sources=');mods,end=json.JSONDecoder().raw_decode(html[i:]);s=mods['jeu.js']
def r(a,b):
 global s
 if s.count(a)!=1:raise ValueError((a[:100],s.count(a)))
 s=s.replace(a,b)
r("function finTravail(){",""+Path(__file__).with_name('livraisons.js').read_text()+"\nfunction finTravail(){\n if(MAG.mode==='livraison_client')return terminerDistributionMag(false);")
# A completed standard service becomes a delivery round when packages are waiting.
r("EMPLOI.bilans.unshift(bilan);EMPLOI.bilans.length=Math.min(20,EMPLOI.bilans.length);EMPLOI.experience+=fait;","if(mode==='service'&&fait>=total&&net>=objNet&&MAG.cartonsRecus>=MAG.cartonsARecevoir&&!controleRestantMag()&&!MAG.rebuts&&reste>0&&PRETES_MAG.files.length){if(commencerDistributionMag(bilan))return;}EMPLOI.bilans.unshift(bilan);EMPLOI.bilans.length=Math.min(20,EMPLOI.bilans.length);EMPLOI.experience+=fait;")
r("  const vo=actionVoiture();if(vo)return vo;","  if(DISTRIB_MAG.actif){const d=actionDistributionMag();if(d)return d;}\n  const vo=actionVoiture();if(vo)return vo;")
r("  if (mag > 0.01) dirMonde.normalize();","  if (mag > 0.01) dirMonde.normalize();\n  if(DISTRIB_MAG.monte)return mouvementVeloLivMag(dt,dirMonde,mag);")
r("function actionMagasin(){","function actionMagasin(){\n if(MAG.mode==='livraison_client')return null;")
r(" if(MAG.mode==='preparation')return ciblePrepaMag();"," if(MAG.mode==='livraison_client')return cibleDistributionMag();\n if(MAG.mode==='preparation')return ciblePrepaMag();")
r(" if(MAG.mode==='preparation')return textePrepaMag();"," if(MAG.mode==='livraison_client')return texteDistributionMag();\n if(MAG.mode==='preparation')return textePrepaMag();")
r("majPrepaMag(dt);\n  if(MAG.mode","majPrepaMag(dt);majDistributionMag();\n  if(MAG.mode")
# Prevent action conflicts while riding; use existing idle visual until dedicated cycling animation is added.
r("      Armes.logique(dtJ); pm('armes');","      if(!DISTRIB_MAG.monte)Armes.logique(dtJ); pm('armes');")
mods['jeu.js']=s
new=html[:i]+json.dumps(mods,ensure_ascii=False).replace('</','<\\/')+html[i+end:]
# Display version label only.
new=new.replace('12.26','12.27',1)
out.write_text(new)
Path(out.with_suffix('.js')).write_text(s)
print(out)

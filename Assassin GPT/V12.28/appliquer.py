"""Construit V12.28 depuis le HTML V12.27 validé."""
import hashlib,json,sys
from pathlib import Path
src=Path(sys.argv[1] if len(sys.argv)>1 else 'ASSASSIN_V12_27_Livraisons.html')
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_28_Suivi.html')
if src.resolve()==out.resolve():raise SystemExit('Choisir un nouveau fichier.')
original=src.read_bytes()
if hashlib.sha256(original).hexdigest()!='829ae8f185f8de36ef7dc34a6393fdc11aa8478b17a2a494a47138bd22f413a1':raise SystemExit('Version de départ inattendue.')
html=original.decode();i=html.index('const sources=')+len('const sources=');mods,end=json.JSONDecoder().raw_decode(html[i:]);s=mods['jeu.js']
def r(a,b):
 global s
 if s.count(a)!=1:raise ValueError((a[:100],s.count(a)))
 s=s.replace(a,b)
r("function finTravail(){",Path(__file__).with_name('suivi_magasin.js').read_text()+"\nfunction finTravail(){\n if(MAG.mode==='suivi')return terminerSuiviMag();")
r("const stockEcran=panneauTexte('STOCKS  ·  COMMANDES','#214b46',.70,.33);stockEcran.position.set(69.4,y+1.02,-57.292);stockEcran.userData.garde=true;scene.add(stockEcran);","const cSuivi=document.createElement('canvas');cSuivi.width=800;cSuivi.height=400;const tSuivi=new THREE.CanvasTexture(cSuivi);const stockEcran=new THREE.Mesh(new THREE.PlaneGeometry(.70,.33),new THREE.MeshBasicMaterial({map:tSuivi}));stockEcran.position.set(69.4,y+1.02,-57.292);stockEcran.userData.garde=true;scene.add(stockEcran);SUPM.ecranSuivi={canvas:cSuivi,texture:tSuivi};")
# Initialization after the world and module state exist.
r("const SUIVI_MAG={actif:false,exercice:false,valides:[],erreurs:0,rapports:[],cat:null,refresh:0};","const SUIVI_MAG={actif:false,exercice:false,valides:[],erreurs:0,rapports:[],cat:null,refresh:0};\ndessinerSuiviMag();")
r(" if(MAG.mode==='caisse')return actionCaisseMag();"," if(MAG.mode==='suivi')return presPosteMag(POSTE_COMMANDE_MAG,1.3)?{texte:'Suivi des rayons',bouton:'Terminal',action:dialogueSuiviMag}:null;\n if(MAG.mode==='caisse')return actionCaisseMag();")
r("texte:'Consulter les stocks et les commandes',bouton:'Terminal',action:ouvrirCommandesMag","texte:'Ordinateur du magasin',bouton:'Terminal',action:ouvrirTerminalMag")
r(" if(MAG.mode==='preparation')return ciblePrepaMag();"," if(MAG.mode==='suivi')return new V3(POSTE_COMMANDE_MAG.x,TROTTOIR+1.1,POSTE_COMMANDE_MAG.z);\n if(MAG.mode==='preparation')return ciblePrepaMag();")
r(" if(MAG.mode==='preparation')return textePrepaMag();"," if(MAG.mode==='suivi')return 'Contrôle les rayons au bureau · '+SUIVI_MAG.valides.length+'/4 · '+chrono(MAG.t);\n if(MAG.mode==='preparation')return textePrepaMag();")
r("majPrepaMag(dt);majDistributionMag();","majPrepaMag(dt);majDistributionMag();majSuiviMag(dt);")
r("MAG.mode==='caisse'||MAG.mode==='preparation'))","MAG.mode==='caisse'||MAG.mode==='preparation'||MAG.mode==='suivi'))")
r("['Prendre la caisse 02',()=>{fermerDialogue();commencerCaisseMag(false);}]","['Prendre la caisse 02',()=>{fermerDialogue();commencerCaisseMag(false);}],['Assurer le suivi des rayons',()=>{fermerDialogue();commencerSuiviMag(false);}]")
mods['jeu.js']=s
new=html[:i]+json.dumps(mods,ensure_ascii=False).replace('</','<\\/')+html[i+end:]
new=new.replace('12.27','12.28',1)
out.write_text(new);out.with_suffix('.js').write_text(s);print(out)

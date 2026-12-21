"""python3 appliquer.py ASSASSIN_V12_34_Demarrage.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.34' in head
def section(a,b,new):
 j=mods['jeu.js']
 patch(j[j.index(a):j.index(b,j.index(a))],new)
patch('v.manuel??=false;v.vitesse??=0;','')
section(" if(k==='parc'){","function physiqueVoiture(", """
 if(k==='phares')v.feux=(v.feux+1)%4;
 if(k==='vue')v.vue=(v.vue+1)%3;
 return '';
}
function pilotageAuto(v,gaz,frein,volant,main,dt){
 const actif=v.place===0&&v.moteur;
 v.parc=!actif;
 physiqueVoiture(v,{gaz:actif?gaz:0,frein:actif?frein:0,volant:actif?volant:0,frein_main:actif&&main,stationnement:v.parc},dt);
 // Écarter les petites corrections de trajectoire et les oscillations du stick.
 if(!actif||v.vel.dot(avantV(v))<-.08){
  v.signal=0;v.sensVirage=0;v.dureeVirage=0;v.finVirage=0;return;
 }
 const sens=Math.abs(volant)>=.38?Math.sign(volant):0;
 if(sens!==v.sensVirage){v.sensVirage=sens;v.dureeVirage=0}
 if(sens){
  v.dureeVirage+=dt;
  if(v.dureeVirage>=.16){
   if(v.signal!==sens)v.debutSignal=performance.now();
   v.signal=sens;v.finVirage=.38;
  }
 }
 if(v.signal&&sens!==v.signal){
  v.finVirage-=dt;
  if(v.finVirage<=0)v.signal=0;
 }
}
""")
patch("v.vitesse=0;v.signal=0;", "v.sensVirage=0;v.dureeVirage=0;v.finVirage=0;v.signal=0;")
section(" if(v.manuel)n=", " const tr=clamp(inverse", " const inverse=s<-.08;\n")
section(" if(v.parc||!v.moteur||v.manuel)", " return {k,rapport:inverse", " if(v.parc||!v.moteur)return {k,rapport:'P',rpm:0};\n")
patch("(v.manuel?v.vitesse===-1:vF<-.08)","vF<-.08")
patch("(v.signal===2||v.signal===cote)&&performance.now()%800<400","v.signal===cote&&(performance.now()-v.debutSignal)%800<400")
section('const touchesAuto=', 'function fermeAuto()',"""const touchesAuto={KeyL:'phares',KeyC:'place',KeyH:'klaxon',KeyV:'vue'};
function optionsAuto(v){
 const postes=[['place','C',placesAuto(v)[v.place]],['sortir',nomTouche(touches.interagir),'Sortir']];
 if(v.place!==0)return postes;
 const etat=['Auto','Éteints','Croisement','Route'][v.feux];
 return [['phares','L','Feux · '+etat],['vue','V','Caméra'],...(TEL?[]:[['klaxon','H','Klaxon']]),
 ...(v.T.special?[['special','Y',v.T.special.nom]]:[]),...postes];
}
""")
patch(" if(k==='options')return ouvrirAuto(v,k);","")
section(" const liste=optionsAuto(v).filter", " const texte=alerte", """ const liste=optionsAuto(v);
 const sig=v.signal===1?'←':v.signal===-1?'→':'';
""")
patch("(v.manuel?'Manuelle':'Auto')","'Auto'")
patch("e.key.toLowerCase()==='m'?'boite':touchesAuto[e.code]","e.code==='KeyY'&&CONDUITE.voiture.T.special?'special':touchesAuto[e.code]")
patch("[[12,'phares'],[13,'options'],[14,'gauche'],[15,'droite'],[4,'moins'],[5,'plus'],[1,'place']]","[[12,'phares'],[13,'vue'],[1,'place']]")
patch("  else if(CONDUITE.choix.mode==='options'&&touchesAuto[e.code]){fermeAuto();agirAuto(touchesAuto[e.code])}","")
patch("function ouvrirAuto(v,mode='place'){","function ouvrirAuto(v){")
patch("v.vel.length()>=.6&&mode==='place'","v.vel.length()>=.6")
patch("CONDUITE.choix={v,mode};","CONDUITE.choix={v,mode:'place'};")
section(" const place=mode==='place',liste=", " menuAuto.lastElementChild", """ const liste=placesAuto(v).map((nom,i)=>[i,String(i+1),nom]);
 menuAuto.innerHTML='<small>'+v.T.nom+' · HABITACLE</small><h2>Choisis ta place</h2><section></section><p>Avant du véhicule en haut · Entrée pour valider</p><button>Retour</button>';
""")
patch("if(place&&CONDUITE.voiture&&v.place===a)","if(v.place===a)")
patch("   if(!place){agirAuto(a);return}","")
head=head.replace('V12.34','V12.35')
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_35_Commandes.html')
assert out.resolve()!=Path(sys.argv[1]).resolve()
out.write_text(head+'const sources='+json.dumps(mods,ensure_ascii=False).replace('</script','<\\/script')+';\nfor(const n'+tail,encoding='utf8')
import shutil
if shutil.which('node'):
    from pathlib import Path
    import sys,json,subprocess
    html=out.read_text()
    j=json.loads(html.rsplit('const sources=',1)[1].split(';\nfor(const n')[0])['jeu.js']
    def part(a,b):return j[j.index(a):j.index(b,j.index(a))]
    lib=html[html.index('const lib=(()=>'):html.index('const mods={};')]
    code=lib+"""
    const THREE=lib,V3=lib.Vector3,scene=new THREE.Scene(),HEURE={min:0},VOITURES=[],hauteurSol=()=>0,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),lerp=(a,b,t)=>a+(b-a)*t,amorti=(a,b,v,t)=>lerp(a,b,1-Math.exp(-v*t));
    """+part('const TYPES_VOITURE =','function deplacerVoiture')+part('function animerVoiture','// --- les voitures garées')+"""
    import assert from 'node:assert/strict'
    const CONDUITE={},hud={},$=()=>hud;
    """+part('const touchesAuto=', 'function fermeAuto()').replace('TEL?', 'mobile?')+"""
    const nomTouche=()=> 'E',touches={interagir:'KeyE'};
    let mobile=false;
    assert.deepEqual(Object.keys(touchesAuto).sort(),['KeyC','KeyH','KeyL','KeyV']);
    """+part('function pointPorteAuto','function volerVoiture')+part('function occuperSiegeAuto','function demarrerMoteur')+"""
    const J={pos:new V3(),vel:new V3(),sol:true},MAG={},PREPA_MAG={},DISTRIB_MAG={},enCombat=()=>false,
    rayonBoites=(a,b,d)=>mur?0:d,Son={coup(){}},document={body:{classList:{add(){},remove(){}}}},TEL=false,modele=null,barreAuto=()=>{};
    let MA_VOITURE_ETAT={},son=false;
    const demarrerMoteur=()=>{son=true},arreterMoteur=()=>{son=false},occupe=()=>mur,dansRiviere=()=>false,
    sauverMaVoiture=()=>{},presse=new Set(),appuye=new Set(),tact={};
    let camYaw,camPitch,mur=false,tests=0;
    for(const type of Object.keys(TYPES_VOITURE)){
     VOITURES.length=0;
     const v=creerVoiture({x:4,z:5,type,heros:true});
     for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,.83,-2.62]){
      v.yaw=yaw;
      function position(x,z){J.pos.set(4+x*Math.cos(yaw)+z*Math.sin(yaw),0,5-x*Math.sin(yaw)+z*Math.cos(yaw))}
      for(const [x,z,n] of [[1.55,.65,0],[-1.55,.65,1],[1.55,-.77,2],[-1.55,-.77,3]]){
       position(x,z);
       if(n>1&&type==='utilitaire'){assert.equal(actionVoiture(),null);continue}
       const action=actionVoiture();assert.ok(action.texte.includes(placesAuto(v)[n]));
       mur=true;assert.equal(actionVoiture(),null);action.action();assert.ok(!CONDUITE.voiture);mur=false;
       action.action();assert.equal(CONDUITE.voiture,v);assert.equal(v.place,n);tests++;
       assert.equal(v.moteur,n===0);assert.equal(v.parc,n!==0);assert.equal(son,n===0);
       if(n===0){
        pilotageAuto(v,1,0,0,false,.05);assert.ok(v.vel.length()>0);
        v.vel.set(0,0,0);mur=true;sortirVoiture();assert.ok(v.moteur&&son);mur=false;
        occuperSiegeAuto(v,1);assert.ok(!v.moteur&&v.parc&&!son);
        occuperSiegeAuto(v,0);assert.ok(v.moteur&&!v.parc&&son);
       }
       sortirVoiture();assert.equal(CONDUITE.voiture,null);assert.ok(!son&&!v.moteur&&v.parc);
      }
      for(const [x,z] of [[0,2.4],[0,-2.4],[4,0],[1.4,1.9]]){position(x,z);assert.equal(actionVoiture(),null)}
      position(1.45,.5);v.vel.z=1;assert.equal(actionVoiture(),null);v.vel.z=0;
     }
    }
    console.log(tests,'entrées vérifiées')
    VOITURES.length=0;
    for(const type in TYPES_VOITURE){
     const result=[]
     for(const hz of [20,30,60,120]){
     const v=creerVoiture({x:0,z:0,type})
     initAuto(v);v.place=1;v.conducteur='heros'
     assert.equal(placesAuto(v).length,type==='utilitaire'?2:4)
     assert.ok(siegeAuto(v,0).x>siegeAuto(v,1).x)
     occuperSiegeAuto(v,1);pilotageAuto(v,1,0,0,false,.05);assert.equal(v.vel.length(),0)
     v.place=0;assert.equal(boiteAuto(v).rapport,'P')
     pilotageAuto(v,1,0,0,false,.05);assert.equal(v.vel.length(),0)
     occuperSiegeAuto(v,0);assert.ok(v.moteur&&!v.parc)
     HEURE.min=720;assert.equal(pharesAuto(v),false);commandeAuto(v,'phares');HEURE.min=10;assert.equal(pharesAuto(v),false)
     commandeAuto(v,'phares');assert.ok(pharesAuto(v));commandeAuto(v,'phares');animerVoiture(v,0)
     assert.equal(v.g.userData.phares[0].material.emissiveIntensity,4)
     for(mobile of [true,false]){
      assert.deepEqual(optionsAuto(v).map(a=>a[0]),mobile?['phares','vue','place','sortir']:['phares','vue','klaxon','place','sortir'])
     }
     const roule=(g,b,t,d=0)=>{for(let i=0;i<Math.round(t*hz);i++)pilotageAuto(v,g,b,d,false,1/hz)}
     roule(1,0,1,.15);assert.equal(v.signal,0)
     roule(1,0,.1,1);assert.equal(v.signal,0)
     roule(1,0,.3,1);assert.equal(v.signal,1)
     animerVoiture(v,0)
     for(const {m,cote} of v.g.userData.indicateurs)assert.equal(m.material.emissiveIntensity,cote===1?4:0)
     roule(1,0,.3,-1);assert.equal(v.signal,-1)
     roule(0,0,.5);assert.equal(v.signal,0)
     roule(0,1,2);assert.equal(boiteAuto(v).rapport,'R')
     animerVoiture(v,0);assert.equal(v.g.userData.recul.material.emissiveIntensity,2)
     occuperSiegeAuto(v,1);assert.ok(v.parc);roule(1,0,.5,1);assert.equal(v.vel.length(),0)
     occuperSiegeAuto(v,0);assert.ok(!v.parc);v.yaw=0
     const run=(e,n)=>{for(let i=0;i<Math.round(n*hz);i++){physiqueVoiture(v,e,1/hz);animerVoiture(v,1/hz);compteurAuto(v,e.frein_main)}}
     run({gaz:1},5);result.push(v.vel.length()*3.6)
     assert.equal(v.g.userData.roues.length,4)
     assert.ok(boiteAuto(v).rapport.startsWith('D'))
     assert.match(hud.innerHTML,/km.h/)
     for(let i=0;i<2*hz&&v.vel.length()>.04;i++)run({frein:1},1/hz)
     assert.ok(v.vel.length()<=.04)
     run({frein:1},.2);assert.equal(boiteAuto(v).rapport,'N')
     run({frein:1},1);assert.equal(boiteAuto(v).rapport,'R')
     run({stationnement:true},2);assert.equal(v.vel.length(),0)
     run({gaz:1,volant:1},2);assert.ok(v.yaw>0)
     run({frein_main:true},4);assert.ok(v.vel.length()<.05)
     run({stationnement:true},2);assert.ok(v.vel.length()<.001)
     }
     assert.ok(Math.max(...result)-Math.min(...result)<1)
     console.log(type,result.map(n=>n.toFixed(2)))
    }
    """
    subprocess.run(['node','--input-type=module','--check'],input=j,text=True,check=True)
    subprocess.run(['node','--input-type=module'],input=code,text=True,check=True)

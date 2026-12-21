"""python3 appliquer.py ASSASSIN_V12_32_Voitures.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.32' in head
j=mods['jeu.js']
entree="""
function pointPorteAuto(v,n){
 return siegeAuto(v,n).addScaledVector(droiteV(v),(n%2?-1:1)*v.T.l*.255).setY(v.y+1);
}
function porteAutoProche(){
 let best=null,limite=1.38**2;
 for(const v of VOITURES){
  const dx=J.pos.x-v.pos.x,dz=J.pos.z-v.pos.z;
  if(dx*dx+dz*dz>12||v.conducteur||v.vel.lengthSq()>=.36||Math.abs(J.pos.y-v.y)>.75)continue;
  // Le modèle avance vers +Z. Vu depuis le siège, +X local est à gauche.
  const x=dx*Math.cos(v.yaw)-dz*Math.sin(v.yaw),z=dx*Math.sin(v.yaw)+dz*Math.cos(v.yaw);
  if(Math.abs(x)<v.T.l/2-.12)continue;
  const cabine=v.type==='utilitaire';
  if(cabine?(z<.05||z>1.68):(z < -1.42||z>1.12))continue;
  const n=(x>0?0:1)+(!cabine&&z<-.20?2:0);
  const delta=pointPorteAuto(v,n).sub(J.pos.clone().add(new V3(0,1,0)));
  const d2=delta.lengthSq();if(d2>=limite)continue;
  const d=Math.sqrt(d2);
  if(d>.05&&rayonBoites(J.pos.clone().add(new V3(0,1,0)),delta.normalize(),d)<d-.04)continue;
  best={v,n};limite=d2;
 }
 return best;
}
function voitureProche(){return porteAutoProche()?.v||null}
function entrerParPorte(v,n){
 const proche=porteAutoProche();
 if(CONDUITE.voiture||!J.sol||J.prise||enCombat()||DISTRIB_MAG.actif||MAG.portage||PREPA_MAG?.porte||proche?.v!==v||proche.n!==n)return;
 if(v.heros||v.volee)monterVoiture(v,n);
 else volerVoiture(v,n);
}
"""
patch(j[j.index('function voitureProche()'):j.index('function actionVoiture()')],entree)
patch(j[j.index('  const v = voitureProche(); if (!v)'):j.index('  CONDUITE.volT = 1.4;')],"""
  const porte=porteAutoProche();if(!porte)return null;
  const {v,n}=porte,nom=placesAuto(v)[n],libre=v.heros||v.volee;
  return {texte:(libre?'Monter · ':'Voler la voiture (alarme) · ')+nom,bouton:(libre?'Monter · ':'Voler · ')+nom,action:()=>entrerParPorte(v,n)};
}
function volerVoiture(v,n) {
  CONDUITE.volPlace=n;
""")
patch("setTimeout(() => { // la vitre côté conducteur","setTimeout(() => { // vitre de la portière choisie")
patch("gerbe(v.pos.clone().add(new V3(0, 1.1, 0)).addScaledVector(droiteV(v), -v.T.l / 2),","gerbe(pointPorteAuto(v,n),")
patch("if (v && VOITURES.includes(v) && voitureProche() === v) { v.volee = true; ouvrirAuto(v); }","""const n=CONDUITE.volPlace;CONDUITE.volPlace=null;
    if(v&&VOITURES.includes(v)&&voitureProche()===v){v.volee=true;entrerParPorte(v,n)}""")
patch("if(!CONDUITE.voiture)monterVoiture(v,a);","if(CONDUITE.voiture!==v)return;")
patch("if(!v||v.vel.length()>=.6&&mode==='place')return;","if(!v||CONDUITE.voiture!==v||v.vel.length()>=.6&&mode==='place')return;")
patch("function monterVoiture(v,place=0) {","function monterVoiture(v,place) {\n  if(CONDUITE.voiture||!Number.isInteger(place)||!placesAuto(v)[place])return;")
patch("if(next[3]&&!pads[3]&&(CONDUITE.voiture||voitureProche()?.heros||voitureProche()?.volee))","if(next[3]&&!pads[3]&&(CONDUITE.voiture||voitureProche()))")
head=head.replace('V12.32','V12.33')
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_33_Portieres.html')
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
    """+part('function pointPorteAuto','function volerVoiture')+part('function monterVoiture','function sortirVoiture')+"""
    const J={pos:new V3(),vel:new V3(),sol:true},MAG={},PREPA_MAG={},DISTRIB_MAG={},enCombat=()=>false,
    rayonBoites=(a,b,d)=>mur?0:d,Son={coup(){}},document={body:{classList:{add(){}}}},TEL=false,modele=null,barreAuto=()=>{};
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
       CONDUITE.voiture=null;v.conducteur=null;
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
     assert.ok(commandeAuto(v,'contact'));pilotageAuto(v,1,0,0,false,.05);assert.equal(v.vel.length(),0)
     v.place=0;assert.equal(boiteAuto(v).rapport,'P')
     pilotageAuto(v,1,0,0,false,.05);assert.equal(v.vel.length(),0)
     commandeAuto(v,'contact');assert.ok(v.moteur&&!v.parc)
     HEURE.min=720;assert.equal(pharesAuto(v),false);commandeAuto(v,'phares');HEURE.min=10;assert.equal(pharesAuto(v),false)
     commandeAuto(v,'phares');assert.ok(pharesAuto(v));commandeAuto(v,'phares');animerVoiture(v,0)
     assert.equal(v.g.userData.phares[0].material.emissiveIntensity,4)
     commandeAuto(v,'warning');assert.equal(v.signal,2);commandeAuto(v,'warning');assert.equal(v.signal,0)
     const roule=(g,b,t,d=0)=>{for(let i=0;i<Math.round(t*hz);i++)pilotageAuto(v,g,b,d,false,1/hz)}
     commandeAuto(v,'boite');roule(1,0,1);assert.equal(v.vel.length(),0)
     commandeAuto(v,'moins');roule(1,0,1);assert.ok(v.vel.z<0)
     assert.ok(commandeAuto(v,'sortir')!=='sortir')
     roule(0,1,1);assert.equal(v.vel.length(),0);commandeAuto(v,'plus');commandeAuto(v,'plus')
     roule(1,0,2);assert.equal(boiteAuto(v).rapport,'M1')
     commandeAuto(v,'plus');roule(1,0,2);assert.ok(commandeAuto(v,'moins'));assert.equal(v.vitesse,2)
     commandeAuto(v,'gauche');roule(1,0,.4,1);roule(0,0,.6);assert.equal(v.signal,0)
     roule(0,1,3);v.vel.set(0,0,0);v.yaw=0;v.braquage=0
     commandeAuto(v,'boite');assert.ok(!v.manuel)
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

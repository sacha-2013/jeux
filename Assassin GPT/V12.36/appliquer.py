"""python3 appliquer.py ASSASSIN_V12_35_Commandes.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.35' in head
j=mods['jeu.js']
def section(a,b,new):
 patch(j[j.index(a):j.index(b,j.index(a))],new)
section('  if (util) { B(l - 0.04','  for (const s of [-1, 1]) { // phares',"""
  // Les panneaux latéraux se rétractent dans chaque portière.
  const front=util?L*.27:L*.215,back=util?.13:-L*.285,div=-.20;
  const haut=H-.865,milieu=(front+back)/2;
  g.userData.vitres=[];
  if(util)B(l-.04,H-.8,L/2+back,caisse,0,(H+.8)/2,(back-L/2)/2);
  B(l-.08,.065,front-back+.07,caisse,0,H-.03,milieu);
  B(l-.13,haut,.04,MAT_VC.vitre,0,.8+haut/2,front);
  if(!util)B(l-.13,haut,.04,MAT_VC.vitre,0,.8+haut/2,back);
  B(l-.04,.12,L/2-front,caisse,0,.84,(front+L/2)/2);
  for(const cote of [-1,1]){
   const x=cote*(l/2-.055);
   for(const z of util?[front,back]:[front,div,back])B(.065,haut,.068,caisse,x,.8+haut/2,z);
   for(const [a,b,n] of util?[[back,front,0]]:[[div,front,0],[back,div,2]]){
    const place=n+(cote<0?1:0);
    const m=B(.026,haut,b-a-.065,MAT_VC.vitre,x,.8+haut/2,(a+b)/2);
    g.userData.vitres[place]={m,haut,u:0,ouverte:false};
   }
  }
""")
patch('function initAuto(v){',"""
function vitrePassager(v){
 return v&&v.place>0?v.g.userData.vitres[v.place]:null;
}
function basculerVitreAuto(v){
 const f=vitrePassager(v);if(!f)return false;
 f.ouverte=!f.ouverte;return true;
}
function avanceVitreAuto(v,dt,vise,libre){
 const f=vitrePassager(v);
 const sortir=!!(f&&f.ouverte&&f.u>=.999&&vise&&libre);
 v.buste=clamp((v.buste||0)+(sortir?1:-1)*dt*3.6,0,1);
 for(const p of v.g.userData.vitres){
  if(p===f&&v.buste>0&&!p.ouverte)continue;
  p.u=clamp(p.u+(p.ouverte?1:-1)*dt*2,0,1);
  p.m.scale.y=1-p.u;p.m.position.y=.80+p.haut*(1-p.u)/2;p.m.visible=p.u<1;
 }
 return sortir&&v.buste>=.98;
}
function initAuto(v){""")

patch('if(v.place!==0)return postes;',"""if(v.place!==0){
  const f=vitrePassager(v);
  return f?[['vitre','F',f.ouverte?'Fermer la vitre':'Ouvrir la vitre'],...postes]:postes;
 }""")
patch(" if(k==='klaxon'&&v.place===0)", " if(k==='vitre'){basculerVitreAuto(v);return}\n if(k==='klaxon'&&v.place===0)")
patch("const a=e.code===touches.interagir?'sortir':", "const a=e.code==='KeyF'&&vitrePassager(CONDUITE.voiture)?'vitre':e.code===touches.interagir?'sortir':")
patch("!actif?'Passager':", "!actif?(vitrePassager(v)?.ouverte?(v.buste>0?'Relâche la visée pour rentrer':'Vise pour te pencher'):'Passager'):")
patch("  if (prend('attaquer') || tact.attaque) { tact.attaque", "  if (v.place===0&&(prend('attaquer') || tact.attaque)) { tact.attaque")
patch("  if(CONDUITE.voiture&&next[10]", """  if(vitrePassager(CONDUITE.voiture)){
   if(next[2]&&!pads[2])agirAuto('vitre');
   if(next[7]&&!pads[7])presse.add('attaquer');
   CONDUITE.pad.lancer=next[4];CONDUITE.pad.rx=p.axes[2]||0;CONDUITE.pad.ry=p.axes[3]||0;
  }
  if(CONDUITE.voiture?.place===0&&next[10]""")
patch('function occuperSiegeAuto(v,place){','function occuperSiegeAuto(v,place){\n if(modele)finPassager(v);')
patch('  v.signal=0;v.parc=true;v.moteur=false;presse.clear();','  if(modele)finPassager(v,true);\n  v.signal=0;v.parc=true;v.moteur=false;presse.clear();')
patch("  if (enJeu && modele && J.vue > 0.6 && !FP_CORPS)", "  if (enJeu && modele && !CONDUITE.voiture && J.vue > 0.6 && !FP_CORPS)")
patch("  if (J.vue > 0.6 && VM.prise) return VM.bouche();", "  if (!CONDUITE.voiture&&J.vue > 0.6 && VM.prise) return VM.bouche();")
patch("  const cible = pointVise(120);\n  setTimeout", """  const cible = pointVise(120);
  const origineVitre=vitrePassager(CONDUITE.voiture)?(deuxMains?bouche():mainGauche()).clone():null;
  setTimeout""")
patch("    const o = deuxMains ? bouche() : mainGauche();","    const o = origineVitre||(deuxMains ? bouche() : mainGauche());")
recharge=next(l for l in j.splitlines() if 'if (A.recharge) { A.recharge.t += dt;' in l)
patch(recharge,'    avancerRechargeAuto(dt);')
patch('function majConduite(dt) {',"""
function avancerRechargeAuto(dt){
"""+recharge+"""
}
function finPassager(v,sortie=false){
 if(v.angleVitre!=null){camYaw=v.angleVitre;camPitch=v.pitchAvant}
 v.buste=0;v.pretVitre=false;v.angleVitre=null;
 if(v.poseVitre){for(const [b,q] of v.poseVitre)b.quaternion.copy(q);v.poseVitre=null}
 if(os.Head)os.Head.scale.setScalar(1);
 modele.visible=sortie;
 for(const m of [modeleTenu,modeleDroit])if(m)m.visible=sortie;
 A.vise=A.lunette=A.lanceVise=false;A.lanceT=0;A.charge=0;
 A.souris.g=A.souris.d=false;tact.attaque=tact.viser=tact.lancer=tact.lancerSoin=false;
 for(const k of ['attaquer','lancer','poser','recharger','viser'])presse.delete(k);
 document.body.classList.remove('passagerAuto','viseAuto');
 $('viseur').classList.add('cache');$('lunette').classList.add('cache');
 if(TEL){$('t-viser').classList.remove('on');$('t-attaque').textContent=sortie?'Attaque':'Klaxon'}
}
function fenetreAuto(v,dt,libre,pad){
 const f=vitrePassager(v),vise=!!(A.souris.d||tient('viser')||tact.viser||pad.frein>.45);
 const cote=v.place%2?-1:1,normal=v.yaw+cote*Math.PI/2;
 const origine=f?pointPorteAuto(v,v.place):null;
 const degage=f&&libre&&vise&&f.ouverte&&J.mortT<=0&&rayonBoites(origine,droiteV(v).multiplyScalar(cote),.85)>=.84;
 v.pretVitre=avanceVitreAuto(v,dt,vise,!!degage);
 document.body.classList.toggle('passagerAuto',!!f);
 document.body.classList.toggle('viseAuto',!!v.pretVitre);
 if(!f)return;
 if(TEL){
  $('t-attaque').textContent='Attaque';
  $('t-lancer').classList.toggle('cache',ARMES[objetMain()?.id]?.type!=='lance');
  $('t-recharge').classList.toggle('cache',!defTenue()?.chargeur);
 }
 if(v.buste>0){
  if(v.angleVitre==null){v.angleVitre=camYaw;v.pitchAvant=camPitch;camYaw=normal;camPitch=-.08}
  if(Math.abs(pad.rx)>.15)camYaw-=pad.rx*dt*2;
  if(Math.abs(pad.ry)>.15)camPitch-=pad.ry*dt*1.6;
  camYaw=normal+clamp(angleDiff(normal,camYaw),-1.29,1.29);camPitch=clamp(camPitch,-.68,.74);
 }else if(v.angleVitre!=null){camYaw=v.angleVitre;camPitch=v.pitchAvant;v.angleVitre=null}
}
function posePassager(v){
 const k=v.buste,flanc=droiteV(v).multiplyScalar(v.place%2?-1:1),avant=avantV(v);
 if(!v.poseVitre)v.poseVitre=Object.keys(NOMS_OS).map(n=>os[n]).filter(Boolean).map(b=>[b,b.quaternion.clone()]);
 for(const [b,q] of v.poseVitre)b.quaternion.copy(q);
 modele.visible=true;modele.rotation.set(0,v.yaw,0);
 modele.position.copy(J.pos);modele.updateMatrixWorld(true);
 const bassin=siegeAuto(v,v.place).setY(v.y+.52+.17*k).addScaledVector(flanc,.33*k);
 if(os.Hips)modele.position.add(bassin.sub(os.Hips.getWorldPosition(new V3())));
 for(const m of corpsMeshes)m.layers.mask=3;
 if(os.Head)os.Head.scale.setScalar(k>.88?.001:1);
 modele.updateMatrixWorld(true);
 const axe=new V3().crossVectors(HAUT,flanc).normalize();
 for(const n of ['Spine','Spine1','Spine2'])tourner(os[n],axe,.28*k);
 tournerBuste(angleDiff(v.yaw,camYaw)*.68,k);
 tourner(os.Neck,axe,-.42*k);
 const dir=dirCamera(),bas=new V3(0,-1,0);
 for(const side of ['Left','Right']){
  const gauche=side==='Left';
  orienterOs(os[side+'UpLeg'],os[side+'Leg'],avant.clone().addScaledVector(bas,.23).normalize(),1);
  orienterOs(os[side+'Leg'],os[side+'Foot'],bas,1);
  const lance=gauche&&A.coup?.type==='lancer'?Math.sin(Math.PI*clamp(A.coup.t/A.coup.dur,0,1)):0;
  const main=gauche&&!defTenue().deuxMains?flanc.clone().addScaledVector(bas,.85).lerp(dir,lance).normalize():dir;
  orienterOs(os[side+'Arm'],os[side+'ForeArm'],main.clone().addScaledVector(bas,.42).normalize(),1);
  orienterOs(os[side+'ForeArm'],os[side+'Hand'],main,1);
 }
 J.yaw=camYaw;modele.updateMatrixWorld(true);Armes.placerArme();
 if(modeleTenu)modeleTenu.visible=true;
 if(modeleDroit&&objetMain())modeleDroit.visible=true;
}
function actionsPassager(v,dt){
 const pad=CONDUITE.pad||{},it=tenu(),def=defTenue(),obj=objetMain(),d=ARMES[obj?.id];
 const clic=prend('attaquer'),recharge=prend('recharger');
 prend('lancer');tact.lancerSoin=false;
 A.pret=Math.max(0,A.pret-dt);A.kickBras=Math.max(0,A.kickBras-dt*8);
 A.tirRecent=Math.max(0,A.tirRecent-dt);eclair.intensity=Math.max(0,eclair.intensity-1600*dt);
 A.secousse=Math.max(0,A.secousse-.6*dt);
 if(A.coup?.type==='lancer')majCoup(dt);
 avancerRechargeAuto(dt);
 A.vise=v.pretVitre;A.lunette=false;
 $('viseur').classList.toggle('cache',!A.vise);
 $('recharge-barre').classList.toggle('cache',!A.recharge);
 if(A.recharge)$('recharge-barre').firstElementChild.style.width=100*A.recharge.t/A.recharge.dur+'%';
 if(v.buste>0)posePassager(v);
 else{
  modele.visible=false;
  for(const m of [modeleTenu,modeleDroit])if(m)m.visible=false;
 }
 if(!A.vise||J.subitCombo||J.encaisse>0){A.lanceT=0;A.lanceVise=false;return}
 if(recharge&&it&&def.chargeur&&!A.recharge)lancerRecharge(def,it);
 const veut=clic||def.auto&&(tient('attaquer')||A.souris.g||tact.attaque||pad.gaz>.45);
 const lance=(tient('lancer')||tact.lancer||pad.lancer)&&d?.type==='lance';
 if(lance)A.lanceT=(A.lanceT||0)+dt;
 else{
  const t=A.lanceT||0;A.lanceT=0;
  if(t>=.22&&d?.type==='lance'&&!A.recharge&&A.pret<=0&&niveauZ('brasG')<3)
   lancerObjet(d,obj,clamp(.6+(t-.22)*.85,.6,1.3)*(niveauZ('brasG')>=2?.6:1));
 }
 A.lanceVise=!!lance&&A.lanceT>=.22;
 if(veut&&!lance&&it&&!A.recharge&&A.pret<=0&&niveauZ('brasD')<3){
  if(def.type==='tir'){tirer(def,it);rafraichirInv()}
  else if(def.type==='lance'&&def.deuxMains)lancerObjet(def,it);
 }
}
function majConduite(dt) {""")
patch("  const gaz=libre?Math.max", "  fenetreAuto(v,dt,libre,pad);\n  const gaz=libre?Math.max")
patch("  if (v.place===0&&(prend('attaquer')", "  if(v.place===0)avancerRechargeAuto(dt);\n  if (v.place===0&&(prend('attaquer')")
patch("  cam.position.copy(p); cam.lookAt(cible.clone().addScaledVector(regard, 3));", """
  const k=v.buste||0;
  if(k){
   const oeil=pointPorteAuto(v,v.place).addScaledVector(droiteV(v),v.place%2?-.46:.46).setY(v.y+1.53);
   p.lerp(oeil,k);
  }
  cam.position.copy(p);cam.lookAt(cible.clone().addScaledVector(regard,3).lerp(p.clone().addScaledVector(regard,5),k));
  if(vitrePassager(v))actionsPassager(v,dt);""")
patch("  const fov = 62 + Math.min(10, vit * 0.3);","  const fov = 62 + Math.min(10, vit * 0.3)-k*10;")
patch("if(v.vue===2)regard.y=-.48;","if(v.vue===2&&!v.buste)regard.y=-.48;")
head=head.replace('V12.35','V12.36').replace('body.conduit:not(.piloteAuto) #btns{display:none}',"""
body.conduit:not(.piloteAuto):not(.passagerAuto) #btns{display:none}
body.passagerAuto #btns>button#t-saut,body.passagerAuto:not(.viseAuto) #btns>button#t-attaque,body.passagerAuto #vitesse,body.passagerAuto #joy{display:none!important}
body.passagerAuto #btns>button#t-viser,body.passagerAuto.viseAuto #btns>button#t-lancer:not(.cache),body.passagerAuto.viseAuto #btns>button#t-recharge:not(.cache){display:block!important}
""")
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_36_Passagers.html')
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
    {
     const fns=()=>{};
     let tirs=0,jets=0,maintien=false,appui=false;
     const os={},A={souris:{},pret:0,kickBras:0,tirRecent:0,secousse:0},eclair={intensity:0},
      modele={visible:false},modeleTenu=null,modeleDroit=null,posePassager=fns,
      tenu=()=>({id:'tir'}),defTenue=()=>({type:'tir'}),objetMain=()=>({id:'objet'}),
      ARMES={objet:{type:'lance'}},niveauZ=()=>0,rafraichirInv=fns,tirer=()=>tirs++,lancerObjet=()=>jets++,
      tient=k=>k==='lancer'&&maintien,prend=k=>k==='attaquer'&&appui,
      angleDiff=(a,b)=>b-a,$=()=>({classList:{toggle:fns,add:fns,remove:fns}}),
      document={body:{classList:{toggle:fns,remove:fns}}};
     """+part('function avancerRechargeAuto','function posePassager')+part('function actionsPassager','function majConduite')+"""
     J.mortT=0;
     for(const type of Object.keys(TYPES_VOITURE)){
      const v=creerVoiture({x:2,z:5,type});v.place=0;
      assert.equal(basculerVitreAuto(v),false);assert.equal(avanceVitreAuto(v,1,true,true),false);
      for(let n=1;n<placesAuto(v).length;n++){
       v.place=n;A.souris.d=true;appui=false;maintien=false;
       const frame=(count)=>{for(let i=0;i<count;i++){fenetreAuto(v,1/60,true,{});actionsPassager(v,1/60)}};
       const start=tirs,avant=jets;
       appui=true;frame(60);assert.equal(tirs,start);appui=false;
       assert.ok(basculerVitreAuto(v));frame(15);assert.equal(v.buste,0);
       mur=true;frame(45);assert.equal(v.buste,0);mur=false;
       frame(25);assert.equal(v.pretVitre,true);assert.equal(vitrePassager(v).m.visible,false);
       appui=true;frame(1);appui=false;assert.equal(tirs,start+1);
       maintien=true;frame(25);maintien=false;frame(2);assert.equal(jets,avant+1);
       A.souris.d=false;frame(22);assert.equal(v.buste,0);assert.ok(vitrePassager(v).ouverte);
       A.souris.d=true;frame(23);basculerVitreAuto(v);appui=true;frame(5);
       assert.equal(vitrePassager(v).u,1);assert.equal(tirs,start+1);frame(60);
       assert.ok(v.g.userData.vitres.every(p=>p.u===0));
       finPassager(v);assert.equal(A.souris.d,false);assert.equal(A.vise,false);
      }
     }
     assert.equal(tirs,10);assert.equal(jets,10);console.log('10 places passagers et 4 conducteurs OK');
    }
    VOITURES.length=0;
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

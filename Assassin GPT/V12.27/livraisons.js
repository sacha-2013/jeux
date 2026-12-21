// V12.27 — livraison du Marché des Tilleuls. État de travail isolé.
const VELO_MAG={x:61.1,z:-41.8};
const DEST_MAG={x:44.4,z:0}; // entrée extérieure réelle de la Résidence des Tilleuls
const DISTRIB_MAG={actif:false,monte:false,velo:null,position:null,yaw:0,roues:[],charge:[],main:null,mainMesh:null,faits:0,objectif:0,usure:0,derniereCollision:0,base:null,phase:'ferme'};
const distanceLivMag=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function veloLivMag(){
 const g=new THREE.Group(),fer=mStd(0x35694f,{metalness:.45}),noir=mStd(0x202426),alu=mStd(0xa6b1b1,{metalness:.75}),bois=mStd(0x9c7650);
 const box=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);return m;};
 const tube=(a,b,r,mat=fer)=>{const u=new V3(...a),v=new V3(...b),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,u.distanceTo(v),10),mat);m.position.copy(u).add(v).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new V3(0,1,0),v.sub(u).normalize());g.add(m);};
 DISTRIB_MAG.roues=[];
 for(const z of [-.61,.61]){
  const roue=new THREE.Group();roue.position.set(0,.35,z);g.add(roue);DISTRIB_MAG.roues.push(roue);
  for(const [r,t,mat] of [[.33,.038,noir],[.293,.012,alu]]){const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,32),mat);m.rotation.y=Math.PI/2;roue.add(m);}
  for(let i=0;i<12;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.58,5),alu);m.rotation.x=i*Math.PI/12;roue.add(m);}
 }
 const a=[0,.35,-.61],b=[0,.38,-.06],c=[0,.83,-.20],d=[0,.76,.35],e=[0,.35,.61];
 for(const [p,q] of [[a,b],[a,c],[b,c],[c,d],[b,d],[d,e]])tube(p,q,.025);
 tube(d,[0,1.04,.42],.018,alu);tube([-.20,1.04,.42],[.20,1.04,.42],.019,noir);
 tube(c,[0,.94,-.21],.016,alu);box(.18,.06,.24,0,.96,-.24,noir);
 box(.42,.07,.45,0,.77,-.63,alu);box(.41,.19,.43,0,.88,-.63,bois);
 box(.35,.03,.35,0,.985,-.63,bois);g.userData.garde=true;return g;
}
function colisLivMag(id){const f=PRETES_MAG.files.find(x=>x.id===id);if(!f)return null;const p=modelePanierPrepaMag();remplirVisuelPanierMag(p,f.lignes.flatMap(l=>Array(Math.min(12,l.n)).fill(MAG_PRODUITS[l.id])).filter(Boolean));return p;}
function actualiserChargeLivMag(){
 const a=DISTRIB_MAG;if(!a.velo)return;
 for(const o of [...a.velo.children])if(o.userData.colisLiv)a.velo.remove(o);
 a.charge.forEach((id,i)=>{const g=colisLivMag(id);if(g){g.position.set(0,1.0+i*.21,-.63);g.scale.setScalar(.8);g.userData.colisLiv=true;a.velo.add(g);}});
}
function commencerDistributionMag(base){
 const a=DISTRIB_MAG;if(a.actif||!PRETES_MAG.files.length)return false;
 Object.assign(a,{actif:true,monte:false,position:new V3(VELO_MAG.x,hauteurSol(VELO_MAG.x,VELO_MAG.z,.2,.6),VELO_MAG.z),yaw:0,charge:[],main:null,mainMesh:null,faits:0,objectif:Math.min(3,PRETES_MAG.files.length),usure:0,derniereCollision:0,base,phase:'charge'});
 a.velo=veloLivMag();a.velo.position.copy(a.position);scene.add(a.velo);MAG.mode='livraison_client';MAG.t=Math.max(240,Math.min(420,MAG.t+180));noteMag('Livraisons : récupère les paniers prêts, puis le vélo prêté.');return true;
}
function prendreColisLivMag(){
 const a=DISTRIB_MAG;if(!a.actif||a.monte||a.main!==null||a.phase!=='charge'||distanceLivMag(J.pos,POSTE_RETRAIT_MAG)>1.3)return false;
 const f=PRETES_MAG.files.find(x=>!a.charge.includes(x.id));if(!f||a.charge.length>=a.objectif)return false;
 a.main=f.id;a.mainMesh=colisLivMag(f.id);scene.add(a.mainMesh);jouerGeste('PickUp_Table',1.2,{gauche:true});a.signature=null;return true;
}
function chargerColisLivMag(){
 const a=DISTRIB_MAG;if(!a.actif||a.monte||a.main===null||a.phase!=='charge'||distanceLivMag(J.pos,a.position)>1.6)return false;
 if(a.charge.includes(a.main))return false;a.charge.push(a.main);a.main=null;scene.remove(a.mainMesh);a.mainMesh=null;actualiserChargeLivMag();if(a.charge.length>=a.objectif)a.phase='route';return true;
}
function retirerColisLivMag(){
 const a=DISTRIB_MAG;if(!a.actif||a.monte||a.main!==null||a.phase!=='route'||!a.charge.length||distanceLivMag(J.pos,a.position)>1.7||distanceLivMag(a.position,DEST_MAG)>7)return false;
 a.main=a.charge.shift();a.mainMesh=colisLivMag(a.main);scene.add(a.mainMesh);actualiserChargeLivMag();jouerGeste('PickUp_Table',1.2,{gauche:true});return true;
}
function remettreColisLivMag(){
 const a=DISTRIB_MAG;if(!a.actif||a.monte||a.phase!=='route'||a.main===null||distanceLivMag(J.pos,DEST_MAG)>1.4||Math.abs(J.pos.y-TROTTOIR)>.8)return false;
 const i=PRETES_MAG.files.findIndex(f=>f.id===a.main);if(i<0)return false;PRETES_MAG.files.splice(i,1);sauverPretesMag();
 scene.remove(a.mainMesh);a.mainMesh=null;a.main=null;a.faits++;jouerGeste('PickUp_Table',1.15,{gauche:true});Son.ton('triangle',800,1200,.15,.04);noteMag('Commande remise · '+a.faits+'/'+a.objectif);
 if(a.faits>=a.objectif)a.phase='retour';return true;
}
function monterVeloLivMag(){
 const a=DISTRIB_MAG;if(!a.actif||a.monte||a.main!==null||!['route','retour'].includes(a.phase)||distanceLivMag(J.pos,a.position)>1.7||!J.sol||CONDUITE.voiture)return false;
 a.monte=true;J.pos.copy(a.position);J.vel.set(0,0,0);J.vy=0;J.yaw=a.yaw;J.yVisuel=J.pos.y;return true;
}
function descendreVeloLivMag(){
 const a=DISTRIB_MAG;if(!a.monte)return false;a.monte=false;J.vel.set(0,0,0);J.yVisuel=J.pos.y;return true;
}
function mouvementVeloLivMag(dt,dir,mag){
 const a=DISTRIB_MAG;if(!a.monte)return null;
 if(!a.actif||J.mortT>0||a.usure>=100){descendreVeloLivMag();return {mag:0,u:0};}
 const avant=J.pos.clone(),v=J.vel.length(),cible=dir.clone().multiplyScalar(5.5*mag*(1-a.usure*.006));
 J.vel.lerp(cible,Math.min(1,dt*4));J.vel.y=0;J.pos.addScaledVector(J.vel,dt);resoudreCollisions(J.pos,H_DEBOUT,avant.y);
 const sol=hauteurSol(J.pos.x,J.pos.z,.24,avant.y+.32);J.pos.y=sol;J.yVisuel=sol;J.sol=true;J.vy=0;J.etat='debout';J.bruit=0;
 const deplacement=distanceLivMag(J.pos,avant);a.derniereCollision=Math.max(0,a.derniereCollision-dt);
 if(mag>.5&&v>2.8&&deplacement< v*dt*.35&&a.derniereCollision===0){a.usure=Math.min(100,a.usure+8);a.derniereCollision=.75;Son.coup(.08,300,1,.08,'lowpass');}
 if(deplacement>.005){a.yaw=Math.atan2(J.pos.x-avant.x,J.pos.z-avant.z);J.yaw=a.yaw;}
 a.position.copy(J.pos);a.velo.position.copy(a.position);a.velo.rotation.y=a.yaw;for(const r of a.roues)r.rotation.x+=deplacement/.35;
 return {mag:0,u:0};
}
function actionDistributionMag(){
 const a=DISTRIB_MAG;if(!a.actif)return null;
 if(a.monte)return {texte:'Vélo du magasin',bouton:'Descendre',action:descendreVeloLivMag};
 if(a.phase==='charge'&&a.main===null&&a.charge.length<a.objectif&&distanceLivMag(J.pos,POSTE_RETRAIT_MAG)<1.3)return {texte:'Commandes prêtes',bouton:'Prendre le panier',action:prendreColisLivMag};
 if(a.phase==='route'&&a.main!==null&&distanceLivMag(J.pos,DEST_MAG)<1.4)return {texte:'Résidence des Tilleuls · commande '+a.main,bouton:'Remettre',action:remettreColisLivMag};
 if(distanceLivMag(J.pos,a.position)<1.7){
  if(a.phase==='charge'&&a.main!==null)return {texte:'Porte-bagages',bouton:'Charger',action:chargerColisLivMag};
  if(a.phase==='retour'&&distanceLivMag(a.position,VELO_MAG)<2)return {texte:'Rendre le vélo',bouton:'Rendre',action:()=>terminerDistributionMag(true)};
  if(a.phase==='route'&&a.main===null&&distanceLivMag(a.position,DEST_MAG)<7&&a.charge.length)return {texte:'Panier chargé',bouton:'Prendre',action:retirerColisLivMag};
  if(['route','retour'].includes(a.phase)&&a.main===null)return {texte:'Vélo prêté · '+(100-a.usure)+' %',bouton:'Monter',action:monterVeloLivMag};
 }
 return null;
}
function cibleDistributionMag(){
 const a=DISTRIB_MAG;let p=a.phase==='charge'?(a.main!==null?VELO_MAG:POSTE_RETRAIT_MAG):a.phase==='retour'?VELO_MAG:DEST_MAG;
 if(a.phase!=='charge'&&!a.monte&&a.main===null&&distanceLivMag(J.pos,a.position)>2&&!(a.phase==='retour'&&distanceLivMag(a.position,VELO_MAG)<2))p=a.position;
 return new V3(p.x,TROTTOIR+1.1,p.z);
}
function texteDistributionMag(){
 const a=DISTRIB_MAG;return (a.phase==='charge'?(a.main!==null?'Charge le vélo':'Prends une commande'):a.phase==='retour'?'Ramène le vélo au magasin':a.main!==null?'Remets la commande à la résidence':'Va à la Résidence des Tilleuls')+' · '+a.faits+'/'+a.objectif+' livraisons · '+chrono(MAG.t);
}
function majDistributionMag(){
 const a=DISTRIB_MAG;if(!a.actif)return;
 if(a.mainMesh){a.mainMesh.position.copy(mainGauche()).y-=.36;a.mainMesh.rotation.y=J.yaw||0;}
 // Les préparations en cours de transport restent sauvegardées mais disparaissent du rayonnage.
 const transportes=new Set([...a.charge,a.main]);for(let i=0;i<PRETES_MAG.files.length;i++)if(PREPA_MAG.visuels[i])PREPA_MAG.visuels[i].visible=!transportes.has(PRETES_MAG.files[i].id);
}
function terminerDistributionMag(retour=false){
 const a=DISTRIB_MAG;if(!a.actif)return false;
 if(retour&&(a.phase!=='retour'||a.monte||distanceLivMag(J.pos,VELO_MAG)>2.5))return false;
 descendreVeloLivMag();if(a.velo)scene.remove(a.velo);if(a.mainMesh)scene.remove(a.mainMesh);
 // Pas de perte des commandes non remises : elles retournent à la zone de retrait.
 for(const g of PREPA_MAG.visuels)g.visible=true;
 const cout=a.usure*2,disponible=Math.max(0,Math.min(cout,sim.cash));if(disponible)transaction(sim,'Réparation du vélo prêté',-disponible);EMPLOI.detteVelo=(EMPLOI.detteVelo||0)+cout-disponible;
 const bilan={...a.base,livrees:a.faits,objectifLiv:a.objectif,velo:100-a.usure,reparation:cout,retour};EMPLOI.bilans.unshift(bilan);EMPLOI.bilans.length=Math.min(20,EMPLOI.bilans.length);EMPLOI.experience+=a.base.fait+a.faits;
 const ok=retour&&a.faits>=a.objectif;EMPLOI.mauvaisServices=ok?0:EMPLOI.mauvaisServices+1;
 const licencie=EMPLOI.mauvaisServices>=3;if(licencie){EMPLOI.licencieJour=jourMag();EMPLOI.mauvaisServices=0;}
 const pay=terminer(sim,ok?'Service et livraisons terminés':'Livraisons partielles',licencie);
 a.actif=false;a.phase='ferme';a.charge=[];a.main=null;a.mainMesh=null;a.velo=null;MAG.mode=null;
 MAG.bilan='Livraisons : '+bilan.livrees+'/'+bilan.objectifLiv+' · réparation '+cout+' € · paie '+pay+' €.';sauverEmploi();majArgent();majHorloge(0);phone.save();noteMag(MAG.bilan);return true;
}

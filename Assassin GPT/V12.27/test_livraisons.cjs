const fs=require('fs'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(process.argv[2]||'ASSASSIN_V12_26_Panier.html','utf8');
const lib=html.slice(html.indexOf('const lib=(()=>'),html.indexOf('const mods={}'));
const THREE=new Function(lib+';return lib')();
const js=fs.readFileSync(path.join(__dirname,'livraisons.js'),'utf8');
const tests=`
const V3=THREE.Vector3,scene=new THREE.Scene(),TROTTOIR=.15,H_DEBOUT=1.8;
const J={pos:new V3(65,.15,-48),vel:new V3(),sol:true,yaw:0,vy:0},CONDUITE={voiture:null};
const POSTE_RETRAIT_MAG={x:68.8,z:-48.12};
const MAG={mode:null,t:80},MAG_PRODUITS={p1:{id:'p1'}},PRETES_MAG={files:[1,2,3,4].map(id=>({id,lignes:[{id:'p1',n:2}]}))};
const PREPA_MAG={visuels:PRETES_MAG.files.map(()=>new THREE.Group())},EMPLOI={bilans:[],experience:0,mauvaisServices:0};
const sim={cash:100},phone={save(){}},Son={coup(){},ton(){}};
const mStd=(color,o={})=>new THREE.MeshStandardMaterial({color,...o}),modelePanierPrepaMag=()=>new THREE.Group(),remplirVisuelPanierMag=()=>{};
const hauteurSol=()=>.15,resoudreCollisions=(p)=>{},mainGauche=()=>J.pos.clone().add(new V3(0,1.3,0)),jouerGeste=()=>{},noteMag=()=>{},sauverPretesMag=()=>{},sauverEmploi=()=>{},majArgent=()=>{},majHorloge=()=>{},jourMag=()=>0,chrono=t=>String(t);
const transaction=(s,k,n)=>{s.cash+=n;return true},terminer=()=>48;
`+js+`
assert(commencerDistributionMag({fait:300,total:300}));assert.equal(MAG.mode,'livraison_client');assert.equal(DISTRIB_MAG.objectif,3);
assert(!prendreColisLivMag());assert(!chargerColisLivMag());assert(!remettreColisLivMag());
for(let i=0;i<3;i++){J.pos.set(POSTE_RETRAIT_MAG.x,.15,POSTE_RETRAIT_MAG.z);assert(prendreColisLivMag());assert(!prendreColisLivMag());J.pos.set(VELO_MAG.x,.15,VELO_MAG.z);assert(chargerColisLivMag());assert(!chargerColisLivMag());}
assert.equal(DISTRIB_MAG.charge.length,3);assert.equal(DISTRIB_MAG.phase,'route');assert.equal(PRETES_MAG.files.length,4);assert(monterVeloLivMag());
const init=J.pos.clone();for(let i=0;i<30;i++)mouvementVeloLivMag(.05,new V3(0,0,1),1);assert(J.pos.distanceTo(init)>1);assert(DISTRIB_MAG.position.distanceTo(J.pos)<.01);assert(descendreVeloLivMag());
DISTRIB_MAG.position.set(44.4,.15,2);J.pos.copy(DISTRIB_MAG.position);
for(let i=0;i<3;i++){J.pos.copy(DISTRIB_MAG.position);assert(retirerColisLivMag());assert(!retirerColisLivMag());assert(!remettreColisLivMag());J.pos.set(DEST_MAG.x,.15,DEST_MAG.z);assert(remettreColisLivMag());assert(!remettreColisLivMag());}
assert.equal(PRETES_MAG.files.length,1);assert.equal(DISTRIB_MAG.phase,'retour');assert(!terminerDistributionMag(true));DISTRIB_MAG.position.set(VELO_MAG.x,.15,VELO_MAG.z);J.pos.copy(DISTRIB_MAG.position);DISTRIB_MAG.usure=8;assert(terminerDistributionMag(true));assert.equal(sim.cash,84);assert.equal(MAG.mode,null);assert.equal(EMPLOI.bilans[0].livrees,3);
assert(commencerDistributionMag({fait:300,total:300}));J.pos.set(POSTE_RETRAIT_MAG.x,.15,POSTE_RETRAIT_MAG.z);assert(prendreColisLivMag());assert(terminerDistributionMag(false));assert.equal(PRETES_MAG.files.length,1);assert.equal(DISTRIB_MAG.main,null);
console.log('PASS : 3 commandes, vélo, chargement, remise unique, retour, réparation, abandon sans perdre le stock.');
`;
new Function('THREE','assert',tests)(THREE,assert);

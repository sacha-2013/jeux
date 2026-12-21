const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/suivi_magasin.js','utf8');
const cats=['frais','conserves','boissons','epicerie'];
let saves=0,pays=0;
const catalogue=cats.map((cat,i)=>({cat,id:'p'+i,nom:cat}));
const stocks=[{n:30,perime:0},{n:3,perime:0},{n:20,perime:3},{n:6,perime:0}];
const canvas={getContext:()=>({fillRect(){},fillText(){}})};
const c=vm.createContext({CATS:cats,MAG_CATALOGUE:catalogue,MAG_CAP:30,datesRayonMag:p=>stocks[+p.id.slice(1)],jourMag:()=>0,
 SUPM:{ecranSuivi:{canvas,texture:{}}},RAYONS:Object.fromEntries(cats.map(x=>[x,{nom:x}])),
 MAG:{mode:null,panier:{}},EMPLOI:{essai:'fait',bilans:[],experience:0,mauvaisServices:0},
 sim:{time:510,contract:{id:0,begun:true,start:510}},magOuvert:()=>true,presPosteMag:()=>c.proche,proche:true,POSTE_COMMANDE_MAG:{},
 noteMag(){},terminer(){pays++;return 48;},sauverEmploi(){saves++;},majArgent(){},majHorloge(){},phone:{save(){}},dialogue(){},ouvrirCommandesMag(){},fermerDialogue(){}});
vm.runInContext(src,c);const run=s=>vm.runInContext(s,c);
assert.equal(run('commencerSuiviMag(true)'),true);
assert.equal(run('commencerSuiviMag(true)'),false);
assert.equal(run("enregistrerSuiviMag('frais',true)"),false);
assert.equal(run("enregistrerSuiviMag('frais',false)"),true);
assert.equal(run("enregistrerSuiviMag('frais',false)"),false);
c.proche=false;assert.equal(run("enregistrerSuiviMag('conserves',true)"),false);c.proche=true;
assert.equal(run("enregistrerSuiviMag('conserves',true)"),true);
assert.equal(run("enregistrerSuiviMag('boissons',true)"),true);
assert.equal(run("enregistrerSuiviMag('epicerie',false)"),true);
assert.equal(run('SUIVI_MAG.rapports.length'),2);
assert.equal(run('terminerSuiviMag()'),true);
assert.equal(pays,0);assert.equal(saves,0);
assert.equal(run('commencerSuiviMag(false)'),true);
run("enregistrerSuiviMag('frais',false);enregistrerSuiviMag('conserves',true);enregistrerSuiviMag('boissons',true);enregistrerSuiviMag('epicerie',false)");
assert.equal(run('terminerSuiviMag()'),true);assert.equal(run('terminerSuiviMag()'),false);
assert.equal(pays,1);assert.equal(saves,1);assert.equal(run('EMPLOI.bilans[0].rapports.length'),2);
assert.equal(run('EMPLOI.bilans[0].fait'),4);
assert.equal(stocks[1].n,3);assert.equal(stocks[2].perime,3);
assert.equal(run('commencerSuiviMag(false)'),true);run('terminerSuiviMag()');assert.equal(run('EMPLOI.mauvaisServices'),1);
console.log('OK : données réelles, signalements, proximité, doublons, entraînement, paie unique, service incomplet, stocks inchangés.');

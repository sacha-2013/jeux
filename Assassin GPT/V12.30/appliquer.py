"""python3 appliquer.py ASSASSIN_V12_29_Gerant.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.29' in head
module="""
// Commande en ligne confiée par le gérant pendant la mise en rayon.
function libreWebMag(){
 return MAG.mode==='service'&&!MAG.portage&&!MAG.outil&&!MAG.rebuts&&!MAG.nettoie&&!MAG.parle&&
 !INV.some(estStockMag)&&!estStockMag(curseur)&&!Object.keys(MAG.panier).length&&
 !MAG_TRANSFERTS.length&&PRETES_MAG.files.length<12&&MAG.t>45&&sim.contract?.id===0&&sim.contract.begun;
}
function marcheWebMag(p,dt){
 if(MAG.mode==='service'&&!MAG.web&&MAG.cartonsRecus>=Math.min(1,MAG.cartonsARecevoir)&&libreWebMag()){
  MAG.web='approche';
 }
 const aller=MAG.mode==='service'&&['approche','propose'].includes(MAG.web)&&MAG.t>45;
 const x=aller?70.55:SUPM.gerant.x,z=aller?-68.4:SUPM.gerant.z;
 const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);
 const proche=aller&&dansMag(J.pos)&&J.pos.x>69.5&&J.pos.distanceTo(p.pos)<2.35;
 if(aller&&MAG.web==='approche'&&proche){
  MAG.web='propose';noteMag('Gérant · Une commande en ligne vient d’arriver. Tu peux t’en occuper ?');
 }
 if(d<.05||proche||MAG.parle)return null;
 const pas=Math.min(1.55*dt,d);
 p.pos.x+=dx*pas/d;p.pos.z+=dz*pas/d;
 return Math.atan2(dx,dz);
}
function offreWebMag(){
 return MAG.web==='propose'&&libreWebMag()&&MAG.gerant?.o.visible&&J.pos.distanceTo(MAG.gerant.pos)<2.5;
}
function parlerWebMag(){
 if(!offreWebMag())return;
 dialogue('Une commande vient de tomber sur le site. Prends un panier au poste de préparation et dépose-le au retrait. Je te laisse une minute de plus pour finir les rayons.',[
 ['Je m’en occupe',()=>{fermerDialogue();accepterWebMag();}],
 ['Je continue les rayons',()=>{fermerDialogue();MAG.web='decline';noteMag('Gérant · D’accord, je m’en charge.');}]
 ],'Le gérant · commande en ligne',MAG.gerant.pos);
}
function accepterWebMag(){
 if(!offreWebMag()){noteMag('Gérant · Je prends le relais, termine tes rayons.');if(MAG.web==='propose')MAG.web='decline';return false;}
 const a=PREPA_MAG;
 Object.assign(a,{active:true,entrainement:false,faits:0,objectif:1,erreurs:0,articles:0});
 MAG.web='encours';MAG.mode='preparation';
 if(!nouveauPrepaMag()){reprendreWebMag();return false;}
 MAG.t+=60;
 sim.contract.finTournee=Math.max(sim.contract.finTournee||0,sim.time+MAG.t/2+2);
 phone.save();noteMag('Commande en ligne · prends le panier au poste de préparation');return true;
}
function reprendreWebMag(){
 const a=PREPA_MAG;
 if(MAG.web!=='encours'||!a.active)return false;
 MAG.web=a.faits?'prete':MAG.t<=0?'incomplete':'reprise';
 MAG.articlesWeb=a.articles;MAG.err+=a.erreurs;
 effacerPrepaMag();a.active=false;a.phase='fermee';MAG.mode='service';ecranPrepaMag();
 if(MAG.t<=0){finTravail();return true;}
 noteMag(a.faits?'Panier déposé · reprends ton service':'Le gérant reprend la commande · retourne en rayon');
 return true;
}
"""
patch('function commencerPrepaMag(',module+'\nfunction commencerPrepaMag(')
patch('MAG.mode=mode;MAG.total=n*q;', "MAG.web=null;MAG.articlesWeb=0;MAG.mode=mode;MAG.total=n*q;")
patch('if (p === MAG.gerant) {\n      const d', 'let marche=null;if (p === MAG.gerant) {\n      marche=marcheWebMag(p,dt);const d')
patch('angleDiff(p.yaw, vise), -4 * dt','angleDiff(p.yaw, marche??vise), -4 * dt')
patch('if (MAG.parle) anim =','if(marche!==null)anim={Walk_Loop:1};else if (MAG.parle) anim =')
patch('animerCriminel(p, dt, anim, 0);','animerCriminel(p, dt, anim, marche===null?0:1.55);')
patch('function actionMagasin(){',"function actionMagasin(){\n if(offreWebMag())return {texte:'Le gérant · commande en ligne',bouton:'Écouter',action:parlerWebMag};")
patch('function texteTravail(){',"function texteTravail(){\n if(offreWebMag())return 'Commande en ligne · parle au gérant ou continue ton service · '+chrono(MAG.t);")
patch('function terminerPrepaMag(){',"function terminerPrepaMag(){\n if(MAG.web==='encours')return reprendreWebMag();")
patch('function suivantPrepaMag(){',"function suivantPrepaMag(){\n if(MAG.web==='encours'&&['plein','vide'].includes(PREPA_MAG.phase))return reprendreWebMag();")
patch("a.erreurs++;nouveauPrepaMag();return false;", "a.erreurs++;if(MAG.web==='encours')reprendreWebMag();else nouveauPrepaMag();return false;")
patch("etat:'prete',contenant:'panier'", "etat:'prete',contenant:'panier',origine:MAG.web==='encours'?'internet':'poste'")
patch('err,mode,cartonsRecus:MAG.cartonsRecus','err,mode,web:MAG.web,articlesWeb:MAG.articlesWeb,cartonsRecus:MAG.cartonsRecus')
patch("if(b.objectifLiv!=null)info.push","if(b.web==='prete')info.push('Commande en ligne préparée · '+b.articlesWeb+' article(s)');if(b.web==='incomplete')plaintes.push('« Ma commande en ligne n’était pas prête. »');\n if(b.objectifLiv!=null)info.push")
patch("if(MAG.mode&&(!MAG.parle||MAG.mode==='caisse'", "if(MAG.mode&&(!MAG.parle||MAG.mode==='service'||MAG.mode==='caisse'")
patch("if(MAG.gerant?.o.visible&&J.pos.distanceTo(SUPM.gerant)<2.3&&!MAG.mode)", "if(MAG.gerant?.o.visible&&J.pos.distanceTo(MAG.gerant.pos)<2.3&&!MAG.mode)")
patch("ancre=SUPM.gerant) {","ancre=MAG.gerant?.pos||SUPM.gerant) {")
patch("const teteGerant = () => SUPM.gerant.clone()", "const teteGerant = () => (MAG.gerant?.pos||SUPM.gerant).clone()")
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_30_Commandes_Web.html')
assert out.resolve()!=Path(sys.argv[1]).resolve()
out.write_text(head.replace('V12.29','V12.30')+'const sources='+json.dumps(mods,ensure_ascii=False).replace('</script','<\\/script')+';\nfor(const n'+tail,encoding='utf8')
import shutil,subprocess
if shutil.which('node'):
    j=mods['jeu.js']
    def js(a,b):return j[j.index(a):j.index(b,j.index(a))]
    code=module+js('function nouveauPrepaMag()', '// Commande en ligne confiée')+js('function deposerPrepaMag()', 'function majPrepaMag(dt)')+"""
import assert from 'node:assert/strict'
const noop=()=>{},MAG={mode:'service',t:300,err:0,fait:42,panier:{},cartonsRecus:0,cartonsARecevoir:5},
 PRETES_MAG={files:[],seq:0},PREPA_MAG={lignes:[],compteur:0},sim={time:600,contract:{id:0,begun:true}},
 SUPM={gerant:{x:70.2,z:-58.5}},J={pos:{x:71.6,z:-68,distanceTo(p){return Math.hypot(p.x-this.x,p.z-this.z)}}},
 INV=[],MAG_TRANSFERTS=[],curseur=null,estStockMag=()=>false,dansMag=()=>true,noteMag=noop,phone={save:noop},
 MAG_CATALOGUE=[{id:'p',cat:'a'}],CATS=['a'],stock={n:5,perime:2},stockDe=()=>stock,datesRayonMag=stockDe,jourMag=()=>1,
 effacerPrepaMag=()=>{PREPA_MAG.lignes=[];PREPA_MAG.porte=false},ecranPrepaMag=noop,retirerReserveVisuellePrepaMag=noop,
 presPosteMag=()=>true,POSTE_RETRAIT_MAG={},sortirRayonMag=(p,n)=>stock.n-=n,slotMag=noop,majPlaceProduitMag=noop,
 prixMag=()=>1,sauverStockMag=noop,sauverPretesMag=noop,jouerGeste=noop,Son={ton:noop},
 fermerDialogue=()=>MAG.parle=false,dialogue=(t,o)=>{MAG.parle=true;menu=o},finTravail=()=>{fins++;MAG.mode=null}
let menu,fins=0
const p=MAG.gerant={pos:{...SUPM.gerant},o:{visible:true}}
marcheWebMag(p,.1);assert.ok(!MAG.web)
MAG.cartonsRecus++;PRETES_MAG.files.length=12;marcheWebMag(p,.1);assert.ok(!MAG.web)
PRETES_MAG.files=[];for(let i=0;i<100;i++)marcheWebMag(p,.1)
assert.ok(offreWebMag());parlerWebMag();menu[1][1]();assert.equal(MAG.web,'decline');assert.equal(MAG.t,300)
MAG.web='propose';parlerWebMag();menu[0][1]();assert.equal(MAG.t,360);assert.equal(MAG.mode,'preparation')
assert.equal(accepterWebMag(),false)
const l=PREPA_MAG.lignes[0];l.pris=l.n;PREPA_MAG.porte=true;PREPA_MAG.phase='retrait'
assert.ok(deposerPrepaMag());assert.ok(!deposerPrepaMag());assert.equal(stock.n,5-l.n)
assert.equal(PRETES_MAG.files.length,1);assert.equal(PRETES_MAG.files[0].origine,'internet')
assert.equal(MAG.fait,42);assert.equal(MAG.cartonsRecus,1);assert.equal(MAG.mode,'service');assert.equal(fins,0)
MAG.web='propose';stock.n=2;assert.ok(!accepterWebMag());assert.equal(MAG.mode,'service');assert.equal(MAG.t,360)
stock.n=5;MAG.web='propose';assert.ok(accepterWebMag());MAG.t=0;terminerPrepaMag();terminerPrepaMag()
assert.equal(fins,1);assert.equal(MAG.web,'incomplete');assert.equal(stock.n,5);assert.equal(PRETES_MAG.files.length,1)
console.log('OK commandes web')
"""
    subprocess.run(['node','--input-type=module','--check'],input=j,text=True,check=True)
    subprocess.run(['node','--input-type=module'],input=code,text=True,check=True)

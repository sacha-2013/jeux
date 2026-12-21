"""python3 appliquer.py ASSASSIN_V12_31_Conduite.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.31' in head
def section(a,b,new):
 j=mods['jeu.js']
 patch(j[j.index(a):j.index(b,j.index(a))],new)
core="""
function placesAuto(v){return ['Conducteur','Avant droit','Arrière gauche','Arrière droit'].slice(0,v.type==='utilitaire'?2:4)}
function siegeAuto(v,n){
 return v.pos.clone().addScaledVector(droiteV(v),(n%2?-1:1)*v.T.l*.245).addScaledVector(avantV(v),n>=2?-.72:v.type==='utilitaire'?.85:.32);
}
function initAuto(v){
 v.feux??=0;v.signal??=0;v.moteur??=false;v.parc??=true;v.manuel??=false;v.vitesse??=0;v.vue??=0;
}
function pharesAuto(v){
 return !!v.conducteur&&(v.feux===undefined||v.feux===0?HEURE.min>1170||HEURE.min<390:v.feux>=2);
}
function commandeAuto(v,k){
 const lent=v.vel.length()<.6;
 if(k==='place'||k==='sortir')return lent?k:'Arrête la voiture';
 if(v.place!==0)return 'Prends le volant';
 if(k==='contact'){
  if(!lent)return 'Arrête la voiture';
  v.moteur=!v.moteur;v.parc=!v.moteur;v.vitesse=0;v.pauseInverse=0;
 }else if(k==='parc'){
  if(!lent)return 'Arrête la voiture';
  v.parc=!v.parc;
 }else if(k==='boite'){
  if(!lent)return 'Arrête la voiture';
  v.manuel=!v.manuel;v.vitesse=0;v.pauseInverse=0;
 }else if(k==='plus'||k==='moins'){
  if(!v.manuel)return 'Passe en boîte manuelle';
  const n=clamp(v.vitesse+(k==='plus'?1:-1),-1,5);
  if(!lent&&(n<0||n>0&&v.vel.dot(avantV(v))<-.5))return 'Arrête la voiture';
  if(n>0&&v.vel.length()>v.T.vmax*n/5+1)return 'Ralentis pour rétrograder';
  v.vitesse=n;
 }else if(k==='phares')v.feux=(v.feux+1)%4;
 else if(k==='vue')v.vue=(v.vue+1)%3;
 else if(['gauche','droite','warning'].includes(k)){
  const s={gauche:1,droite:-1,warning:2}[k];v.signal=v.signal===s?0:s;v.retourSignal=false;
 }
 return '';
}
function pilotageAuto(v,gaz,frein,volant,main,dt){
 const pilote=v.place===0,s=v.vel.dot(avantV(v));
 const immobilise=!pilote||v.parc;
 let g=pilote&&v.moteur&&!v.parc?gaz:0,b=pilote?frein:0;
 if(v.manuel){
  const n=v.vitesse;
  if(n===0||n>0&&s>=v.T.vmax*n/5)g=0;
  if(n===-1){b=frein?0:g;g=0}
  else b=0;
 }
 if(!v.moteur)b=0;
 const pied=pilote&&frein>0&&(v.manuel||!v.moteur);
 physiqueVoiture(v,{gaz:pied?0:g,frein:pied?0:b,volant:pilote?volant:0,frein_main:pilote&&main,stationnement:immobilise||pied},dt);
 if(pied)v.frein=1;
 if(Math.abs(v.signal)===1){
  if(v.braquage*v.signal>.1&&Math.abs(s)>1)v.retourSignal=true;
  if(v.retourSignal&&Math.abs(v.braquage)<.045){v.signal=0;v.retourSignal=false}
 }
}
"""
patch('function physiqueVoiture(',core+'\nfunction physiqueVoiture(')
patch('const inverse=s<-.08;',"""if(v.manuel)n=Math.max(1,v.vitesse);
 const inverse=v.manuel?v.vitesse===-1:s<-.08;""")
patch("return {k,rapport:inverse?", """if(v.parc||!v.moteur||v.manuel)return {k,rapport:v.parc?'P':!v.moteur?'OFF':inverse?'R':v.vitesse?'M'+n:'N',rpm:!v.moteur?0:v.parc||!v.vitesse?850:Math.round(850+5350*tr)};
 return {k,rapport:inverse?""")
patch('  g.userData.roues = [];',"""
  g.userData.indicateurs=[];
  for(const cote of [-1,1])for(const sens of [-1,1]){
    const m=B(.125,.1,.036,new THREE.MeshStandardMaterial({color:0x633910,emissive:0xff8700,emissiveIntensity:0}),cote*(l/2-.078),.68,sens*(L/2+.014));
    g.userData.indicateurs.push({m,cote});
  }
  g.userData.recul=B(.28,.055,.04,new THREE.MeshStandardMaterial({color:0x696969,emissive:0xffffff,emissiveIntensity:0}),0,.63,-L/2-.01);
  g.userData.roues = [];""")
section('  const nuit = HEURE.min > 19.5 * 60 || HEURE.min < 6.5 * 60, allume', '  for (const m of v.g.userData.phares)',"""
  const allume=pharesAuto(v);
  for(const {m,cote} of v.g.userData.indicateurs)m.material.emissiveIntensity=v.conducteur&&(v.signal===2||v.signal===cote)&&performance.now()%800<400?4:0;
  v.g.userData.recul.material.emissiveIntensity=v.conducteur&&(v.manuel?v.vitesse===-1:vF<-.08)?2:0;
""")
patch('allume ? 2.2 : 0.15','allume ? (v.feux===3?4:2.2) : 0.15')
patch('  const nuit = HEURE.min > 19.5 * 60 || HEURE.min < 6.5 * 60;\n  if (nuit) {','  if (pharesAuto(v)) {')
patch('L.visible = true; L.position.copy(v.pos)', 'L.visible = true; L.intensity=v.feux===3?115:60;L.distance=v.feux===3?72:40;L.angle=v.feux===3?.37:.55; L.position.copy(v.pos)')
patch('addScaledVector(avantV(v), 14).setY(v.y)','addScaledVector(avantV(v), v.feux===3?32:14).setY(v.y)')
patch('  const dist = 6.2 + Math.min(3, vit * 0.09) + (v.type === \'utilitaire\' ? 1 : 0);',"""  const dist = v.vue===1?4.7:v.vue===2?10.5:6.2 + Math.min(3, vit * 0.09) + (v.type === 'utilitaire' ? 1 : 0);
  if(v.vue===2)regard.y=-.48;
  regard.normalize();""")
ui="""
const menuAuto=$('menuAuto'),barAuto=$('barAuto');
const touchesAuto={KeyI:'contact',KeyL:'phares',KeyC:'place',KeyB:'parc',KeyM:'boite',KeyR:'plus',KeyF:'moins',KeyH:'klaxon',KeyV:'vue',KeyJ:'gauche',KeyK:'droite',KeyU:'warning',KeyO:'options',KeyY:'special'};
function optionsAuto(v){
 const etat=['Auto','Éteints','Croisement','Route'][v.feux];
 const postes=[['place','C',placesAuto(v)[v.place]],['sortir',nomTouche(touches.interagir),'Sortir']];
 if(v.place!==0)return postes;
 return [['contact','I',v.moteur?'Couper le moteur':'Démarrer'],['phares','L','Feux · '+etat],['parc','B',v.parc?'Desserrer le frein':'Stationner'],['boite','M',v.manuel?'Boîte manuelle':'Boîte auto'],
 ...(v.manuel?[['moins','F','Rapport −'],['plus','R','Rapport +']]:[]),
 ['gauche','J','← Gauche'],['droite','K','Droite →'],['warning','U','Détresse'],['vue','V',['Vue normale','Vue proche','Vue haute'][v.vue]],['klaxon','H','Klaxon'],
 ...(v.T.special?[['special','Y',v.T.special.nom]]:[]),...postes];
}
function fermeAuto(){
 menuAuto.close();CONDUITE.choix=null;appuye.clear();presse.clear();verrouillerSouris();
}
function ouvrirAuto(v,mode='place'){
 if(!v||v.vel.length()>=.6&&mode==='place')return;
 initAuto(v);CONDUITE.choix={v,mode};appuye.clear();presse.clear();
 const place=mode==='place',liste=place?placesAuto(v).map((nom,i)=>[i,String(i+1),nom]):optionsAuto(v);
 menuAuto.innerHTML='<small>'+v.T.nom+' · '+(place?'HABITACLE':'COMMANDES')+'</small><h2>'+(place?'Choisis ta place':'Tableau de bord')+'</h2><section></section><p>'+(place?'Avant du véhicule en haut · Entrée pour valider':'Déplacements habituels · Espace pour le frein à main')+'</p><button>Retour</button>';
 menuAuto.lastElementChild.onclick=fermeAuto;
 for(const [a,t,nom] of liste){
  const b=document.createElement('button');b.textContent=t+'   '+nom;
  if(place&&CONDUITE.voiture&&v.place===a)b.classList.add('present');
  b.onclick=()=>{
   fermeAuto();
   if(!place){agirAuto(a);return}
   if(!CONDUITE.voiture)monterVoiture(v,a);
   else{v.place=a;v.parc=true;v.vitesse=0;v.signal=0;v.braquage=0;v.vel.set(0,0,0);v.moteur=false;arreterMoteur()}
  };menuAuto.querySelector('section').append(b);
 }
 if(!menuAuto.open)menuAuto.showModal();
 document.exitPointerLock?.();menuAuto.querySelector('section button').focus();
}
menuAuto.oncancel=e=>{e.preventDefault();fermeAuto()};
function agirAuto(k){
 const v=CONDUITE.voiture;if(!v||TELP.ouvert||menuAuto.open||JOURNAL.ouvert||BOUTIQUE.ouvert)return;
 if(k==='options')return ouvrirAuto(v,k);
 if(k==='klaxon'&&v.place===0){presse.add('attaquer');return}
 if(k==='special'&&v.place===0&&v.T.special)return v.T.special.action(v);
 const msg=commandeAuto(v,k);
 if(msg==='place')return ouvrirAuto(v);
 if(msg==='sortir')return sortirVoiture();
 if(msg){CONDUITE.alerte=msg;CONDUITE.finAlerte=performance.now()+1600;return}
 if(k==='contact'){if(v.moteur)demarrerMoteur();else arreterMoteur()}
}
function barreAuto(v){
 const actif=v.place===0,alerte=performance.now()<CONDUITE.finAlerte;
 const liste=optionsAuto(v).filter(([a])=>['contact','place','sortir','phares','plus','moins','special'].includes(a));
 if(actif)liste.push(['options','O','Commandes']);
 const sig=({1:'←',[-1]:'→',2:'←  →'})[v.signal]||'';
 const texte=alerte?CONDUITE.alerte:!actif?'Passager':!v.moteur?'Contact coupé':v.parc?'Frein de stationnement':(v.manuel?'Manuelle':'Auto')+' · '+Math.round(boiteAuto(v).rpm/100)*100+' tr/min';
 const id=JSON.stringify(liste);
 if(barAuto.dataset.cle!==id){
  barAuto.dataset.cle=id;barAuto.innerHTML='<strong></strong><section></section>';
  for(const [a,t,n] of liste){const b=document.createElement('button');b.textContent=(TEL?'':t+'  ')+n;b.onclick=()=>agirAuto(a);barAuto.lastElementChild.append(b)}
 }
 barAuto.firstElementChild.textContent=texte+'  '+sig;
}
function naviguerAuto(delta){
 const boutons=Array.from(menuAuto.querySelectorAll('button')),i=boutons.indexOf(document.activeElement);
 boutons[clamp(i+delta,0,boutons.length-1)].focus();
}
addEventListener('keydown',e=>{
 if(menuAuto.open){
  e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;
  if(e.code==='Escape')return fermeAuto();
  const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2}[e.code];
  if(d)return naviguerAuto(d);
  if(e.code==='Enter'||e.code==='Space'||e.code===touches.interagir)return document.activeElement?.click();
  if(CONDUITE.choix.mode==='place'&&/^Digit[1-4]$/.test(e.code))menuAuto.querySelectorAll('section button')[+e.code.slice(-1)-1]?.click();
  else if(CONDUITE.choix.mode==='options'&&touchesAuto[e.code]){fermeAuto();agirAuto(touchesAuto[e.code])}
  return;
 }
 if(!CONDUITE.voiture||TELP.ouvert||!$('panneau').classList.contains('cache')||attenteTouche)return;
 const a=e.code===touches.interagir?'sortir':touchesAuto[e.code];
 if(a&&![touches.avancer,touches.reculer,touches.gauche,touches.droite,touches.sauter].includes(e.code)){
  e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)agirAuto(a);
 }
},true);
"""
patch('function monterVoiture(v) {',ui+"""
function monterVoiture(v,place=0) {
  initAuto(v);v.place=place;v.parc=true;v.moteur=false;v.vitesse=0;v.signal=0;v.vel.set(0,0,0);CONDUITE.finAlerte=0;
""")
patch("  demarrerMoteur();\n}","  barreAuto(v);\n}")
patch("action: () => monterVoiture(v)","action: () => ouvrirAuto(v)")
patch("v.volee = true; monterVoiture(v);","v.volee = true; ouvrirAuto(v);")
section('  const r = droiteV(v);\n  let p = null;', '  const y = hauteurSol(p.x, p.z, 0.3, v.y + 0.6);',"""
  if(v.vel.length()>=.6)return;
  let p=null;
  for(const n of [v.place,v.place^1,...placesAuto(v).map((_,i)=>i)]){
   const q=siegeAuto(v,n).addScaledVector(droiteV(v),(n%2?-1:1)*(v.T.l*.255+.62));
   if(!occupe(q.x,q.z,.32,v.y+.2,v.y+1.8)&&!dansRiviere(q.x,q.z,-1)&&!VOITURES.some(w=>w!==v&&Math.abs(q.clone().sub(w.pos).dot(avantV(w)))<w.T.L/2+.3&&Math.abs(q.clone().sub(w.pos).dot(droiteV(w)))<w.T.l/2+.3)){p=q;break}
  }
  if(!p){CONDUITE.alerte='Portières bloquées';CONDUITE.finAlerte=performance.now()+2000;return}
  v.signal=0;v.parc=true;v.moteur=false;presse.clear();appuye.clear();
""")
patch("const ailleurs = Armes.inventaireOuvert","const ailleurs = $('menuAuto').open || Armes.inventaireOuvert")
patch("  requestAnimationFrame(boucle);","  requestAnimationFrame(boucle);if(menuAuto.open){horloge.getDelta();padPhone();return}")
patch("  physiqueVoiture(v, { gaz, frein, volant, frein_main: fm }, dt);","  pilotageAuto(v,gaz,frein,volant,fm,dt);")
patch("if (CONDUITE.klaxonT <= 0)", "if (v.place===0&&CONDUITE.klaxonT <= 0)")
section('  // sortir (E / bouton)', '  compteurAuto(v,fm);', """
  $('invite').classList.add('cache');
  if(prend('interagir')){agirAuto('sortir');if(!CONDUITE.voiture)return {mag:0,u:0}}
  if(v.moteur)sonMoteur(v,gaz);
  barreAuto(v);
""")
patch("J.pos.set(v.pos.x, v.y + 0.05, v.pos.z);", "J.pos.copy(siegeAuto(v,v.place));J.pos.y=v.y+.05;")
patch(" if(next[8]&&!pads[8])basculerTelephone()", """ if(menuAuto.open){
  const avant=pads;pads=next;
  if(next[1]&&!avant[1])fermeAuto();
  else if(next[0]&&!avant[0])document.activeElement?.click();
  else for(const [i,d] of [[12,-2],[13,2],[14,-1],[15,1]])if(next[i]&&!avant[i])naviguerAuto(d);
  return;
 }
 if(next[8]&&!pads[8])basculerTelephone()""")
patch("  if(CONDUITE.voiture&&next[10]", """  if(CONDUITE.voiture)for(const [i,k] of [[2,'contact'],[12,'phares'],[13,'options'],[14,'gauche'],[15,'droite'],[4,'moins'],[5,'plus'],[1,'place']])if(next[i]&&!pads[i])agirAuto(k);
  if(CONDUITE.voiture&&next[10]""")
head=head.replace('V12.31','V12.32').replace('<div id="vitesse"></div>',"""
<div id="vitesse"></div><aside id="barAuto"></aside><dialog id="menuAuto"></dialog>
<style>
#menuAuto,#barAuto{color:#eef8ff;font:600 14px system-ui;user-select:none;touch-action:manipulation}
#menuAuto{background:linear-gradient(145deg,#172832,#0a121a);width:min(420px,84vw);max-height:80dvh;overflow:auto;padding:21px;border:1px solid #fff3;border-radius:20px;box-shadow:0 12px 60px #0009;margin:auto}
#menuAuto::backdrop{background:#040911aa}
#menuAuto small{color:#99e2ca;letter-spacing:2px}
#menuAuto h2{margin:6px 0 16px;font-size:23px}
#menuAuto p{font-size:12px;color:#b5c5ce}
#menuAuto section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#menuAuto button,#barAuto button{font:600 13px system-ui;color:#eef8ff;background:#172932f5;border:1px solid #ffffff36;border-radius:10px;padding:10px;min-height:42px;cursor:pointer;touch-action:manipulation}
#menuAuto button:focus,#menuAuto button:hover,#barAuto button:active{color:#102120;background:#a5efda;outline:none}
#menuAuto .present{border-color:#a5efda}
#barAuto{display:none;position:fixed;top:calc(58px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:11;text-align:center;width:max-content;max-width:60vw;pointer-events:none}
body.conduit #barAuto{display:block}
#barAuto strong{display:inline-block;background:#091521e6;border-radius:8px;color:#a5efda;padding:5px 12px;margin-bottom:4px}
#barAuto section{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
#barAuto button{pointer-events:auto;font-size:12px;min-height:36px;padding:6px 9px}
body.conduit #t-ouvrir,body:has(#menuAuto[open]) #barAuto{display:none!important}
@media(max-height:520px),(max-width:750px){#barAuto{top:8px;max-width:55vw;font-size:11px}#barAuto button{font-size:11px;padding:4px 6px}#menuAuto{padding:12px}#menuAuto button{padding:6px;min-height:36px}}
</style>""")
patch("const a=e.code===touches.interagir?'sortir':touchesAuto[e.code];","const a=e.code===touches.interagir?'sortir':e.key.toLowerCase()==='m'?'boite':touchesAuto[e.code];")
patch("else{v.place=a;v.parc=true;", "else if(v.place!==a){v.place=a;v.parc=true;")
patch("const menuAuto=$('menuAuto'),barAuto=$('barAuto');","""const menuAuto=$('menuAuto'),barAuto=$('barAuto');
if(TEL){
 for(const k of ['gaz','frein']){
  const b=$('pedale-'+k);
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);tact[k]=1};
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{tact[k]=0};
 }
 addEventListener('blur',()=>{tact.gaz=tact.frein=0});
}""")
patch("TEL?clamp(tact.y*1.4,0,1):0,pad.gaz","TEL?(tact.gaz||0):0,pad.gaz")
patch("TEL?clamp(-tact.y*1.4,0,1):0,pad.frein","TEL?(tact.frein||0):0,pad.frein")
patch("const actif=v.place===0,alerte=", "document.body.classList.toggle('piloteAuto',TEL&&v.place===0);const actif=v.place===0,alerte=")
patch("document.body.classList.remove('conduit'); tact.freinMain", "document.body.classList.remove('conduit','piloteAuto');tact.gaz=tact.frein=0; tact.freinMain")
patch("initAuto(v);CONDUITE.choix=", "initAuto(v);tact.gaz=tact.frein=0;CONDUITE.choix=")
head=head.replace('<aside id="barAuto">','''<div id="pedalesAuto"><button id="pedale-frein">Frein</button><button id="pedale-gaz">Gaz</button></div><aside id="barAuto">''').replace('#menuAuto,#barAuto{','''
#pedalesAuto{display:none;position:fixed;right:calc(16px + env(safe-area-inset-right));bottom:18px;gap:12px;z-index:16}
body.piloteAuto #pedalesAuto{display:flex}
#pedalesAuto button{border:1px solid #fff6;border-radius:20px;touch-action:none;width:75px;height:90px;color:white;font:700 15px system-ui;background:#592f37e6}
#pedalesAuto #pedale-gaz{background:#1b544cee}
#pedalesAuto button:active{filter:brightness(1.7)}
body.piloteAuto #btns #t-attaque{right:194px;bottom:15px;width:62px!important;height:62px!important;font-size:12px!important}
body.piloteAuto #btns #t-saut{right:194px;bottom:85px}
body.conduit:not(.piloteAuto) #btns{display:none}
#menuAuto,#barAuto{''')

out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_32_Voitures.html')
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

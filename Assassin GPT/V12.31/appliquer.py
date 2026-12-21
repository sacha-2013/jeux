"""python3 appliquer.py ASSASSIN_V12_30_Commandes_Web.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.30' in head
def section(a,b,new):
 j=mods['jeu.js']
 patch(j[j.index(a):j.index(b,j.index(a))],new)
section('function physiqueVoiture(', 'function deplacerVoiture(', """
function physiqueVoiture(v,e,dt){
 const T=v.T,f=avantV(v),r=droiteV(v),s=v.vel.dot(f),lat=v.vel.dot(r);
 const gaz=e.gaz||0,recul=e.frein||0,main=e.frein_main,etat=v.pv<30?.6:1;
 const stop=!!e.stationnement||gaz>0&&recul>0;
 const freine=stop||recul>0&&s>.04||gaz>0&&s<-.04;
 let u=s;
 const ralentir=a=>u=Math.sign(u)*Math.max(0,Math.abs(u)-a*dt);
 if(freine){
  ralentir(stop?12:17*Math.max(gaz,recul));
  v.pauseInverse=.28;
 }else if(!gaz&&!recul){
  ralentir(.92+Math.abs(u)*.06);v.pauseInverse=0;
 }else if(v.pauseInverse>0&&Math.abs(u)<=.04){
  u=0;v.pauseInverse=Math.max(0,v.pauseInverse-dt);
 }else{
  v.pauseInverse=0;
  if(gaz)u+=T.acc*etat*gaz*dt*Math.max(0,1-u/(T.vmax*etat));
  else u=Math.max(-7.5,u-5.5*recul*dt);
 }
 if(main)ralentir(8.8);
 const braque=(e.volant||0)*.59/(1+(Math.abs(u)/11)**1.55);
 v.braquage=amorti(v.braquage,braque,e.volant?7:10,dt);
 const limite=Math.min(1.75,11/Math.max(1,Math.abs(u)));
 v.vYaw=clamp(u/(T.L-1.44)*Math.tan(v.braquage),-limite,limite)*(main?1.38:1);
 v.yaw+=v.vYaw*dt;
 // Une partie de l'inertie est conservée dans le virage.
 const glisse=(lat-u*Math.sin(v.vYaw*dt))*Math.exp(-(main?1.65:9)*dt);
 v.vel.copy(avantV(v)).multiplyScalar(u).addScaledVector(droiteV(v),glisse);
 v.derapage=Math.abs(glisse);v.frein=!e.stationnement&&(freine||main)?1:0;
}
function boiteAuto(v){
 const s=v.vel.dot(avantV(v)),k=Math.round(v.vel.length()*3.6),t=v.T.vmax/5;
 let n=v.rapport||1;
 while(n<5&&s>n*t)n++;
 while(n>1&&s<(n-1)*t-.9)n--;
 v.rapport=n;
 const inverse=s<-.08;
 const tr=clamp(inverse?-s/7.5:n===1?s/t:.38+.62*(s/t-n+1),0,1);
 return {k,rapport:inverse?'R':k===0?'N':'D'+n,rpm:Math.round(850+5350*tr)};
}
function compteurAuto(v,main){
 const b=boiteAuto(v),km=Math.floor((v.metres||0)/100)/10,etat=clamp(Math.round(v.pv),0,100);
 const barre=Math.round(100*b.rpm/6500);
 const signe=main?'FREIN À MAIN':v.frein?'FREIN':v.derapage>3?'GLISSE':v.T.nom;
 const id=[b.k,b.rapport,barre,km,etat,signe].join('/');
 if(CONDUITE.kmh===id)return;
 CONDUITE.kmh=id;
 $('vitesse').innerHTML='<div class="autoTitre">'+signe+'<b>'+b.rapport+'</b></div><div class="autoV">'+b.k+'<small>km/h</small></div><div class="autoTr"><i style="width:'+barre+'%"></i></div><div class="autoBas">'+km.toFixed(1).replace('.',',')+' km <span style="color:'+(etat<30?'#ffa180':'#b0e8d8')+'">État '+etat+' %</span></div>';
}
""")
patch("gaz: 0, frein: 0.6, volant: 0, frein_main: true","stationnement:true")
patch("v.pv = e.pv ?? 100;", "v.pv = e.pv ?? 100; v.metres=e.metres||0;")
patch("yaw: v.yaw, pv: v.pv }; sauverMaVoiture()", "yaw: v.yaw, pv: v.pv, metres:v.metres||0 }; sauverMaVoiture()")
patch("v.vel.multiplyScalar(0.2);","v.vel.set(0,0,0);v.vYaw=0;v.braquage=0;v.frein=0;v.pauseInverse=0;animerVoiture(v,0);")
patch("CONDUITE.voiture = v; v.conducteur", "CONDUITE.kmh=null;CONDUITE.inviteTxt=null;CONDUITE.voiture = v; v.conducteur")
patch("CONDUITE.voiture.vel.length() < 3 ?", "CONDUITE.voiture.vel.length() < .6 ?")
patch("const lent = v.vel.length() < 3,", "const lent = v.vel.length() < .6,")
patch("if (CONDUITE.volT > 0 || enCombat()", "if (DISTRIB_MAG.actif||MAG.portage||PREPA_MAG?.porte||CONDUITE.volT > 0 || enCombat()")
section("  const rapport = vit / (v.T.vmax", "  s.o.frequency", "  const regime=boiteAuto(v).rpm/6200;\n")
section("  const gaz = Math.max(tient('avancer')","  physiqueVoiture(v, { gaz,", """
  const pad=CONDUITE.pad||{},libre=!TELP.ouvert&&!invOuvert&&!JOURNAL.ouvert&&!BOUTIQUE.ouvert;
  const gaz=libre?Math.max(tient('avancer')?1:0,TEL?clamp(tact.y*1.4,0,1):0,pad.gaz||0):0;
  const frein=libre?Math.max(tient('reculer')?1:0,TEL?clamp(-tact.y*1.4,0,1):0,pad.frein||0):0;
  const volant=libre?clamp((tient('gauche')?1:0)-(tient('droite')?1:0)-(TEL?tact.x:0)-(pad.x||0),-1,1):0;
  const fm=libre&&(tient('sauter')||!!tact.freinMain||!!pad.main);
  const x0=v.pos.x,z0=v.pos.z;
""")
patch("const choc = deplacerVoiture(v, dt);","const choc = deplacerVoiture(v, dt);v.metres=(v.metres||0)+Math.hypot(v.pos.x-x0,v.pos.z-z0);")
section("  { const k = Math.round(Math.abs(v.vel.dot(avantV(v)))", "  // le héros suit", "  compteurAuto(v,fm);\n")
patch("const p=navigator.getGamepads()[0];if(!p)return","""const p=Array.from(navigator.getGamepads()).find(Boolean);CONDUITE.pad=null;
 if(!p){pads=[];return}""")
patch(" pads=next\n}", """ if(p.mapping==='standard'&&!TELP.ouvert&&!BOUTIQUE.ouvert&&!JOURNAL.ouvert&&!invOuvert&&!MAG.parle){
  const x=p.axes[0]||0;
  CONDUITE.pad={x:Math.sign(x)*Math.max(0,(Math.abs(x)-.14)/.86),gaz:p.buttons[7]?.value||0,frein:p.buttons[6]?.value||0,main:next[0]};
  if(next[3]&&!pads[3]&&(CONDUITE.voiture||voitureProche()?.heros||voitureProche()?.volee))presse.add('interagir');
  if(CONDUITE.voiture&&next[10]&&!pads[10])presse.add('attaquer');
 }
 pads=next
}""")
head=head.replace('V12.30','V12.31').replace('body.conduit #vitesse{display:block}',"""
body.conduit #vitesse{display:block;width:174px;padding:12px 15px;border:1px solid #ffffff26;border-radius:14px;background:linear-gradient(125deg,#101c23f5,#081018d9);box-shadow:0 6px 22px #0004;color:#f5fbff;font-variant-numeric:tabular-nums;text-shadow:none}
.autoTitre,.autoBas{display:flex;align-items:center;justify-content:space-between;font:600 11px system-ui;letter-spacing:.04em}
.autoTitre{text-transform:uppercase;letter-spacing:.11em;color:#a6bbc9}
.autoTitre b{background:#a5efda;color:#102223;padding:3px 8px;border-radius:5px;font-size:13px}
.autoV{font:650 46px/1.1 system-ui;letter-spacing:-.04em}
#vitesse .autoV small{letter-spacing:0;margin-left:7px}
.autoTr{margin:8px 0 10px;height:5px;background:#ffffff25;border-radius:4px;overflow:hidden}
.autoTr i{display:block;height:100%;background:linear-gradient(90deg,#7ceac9 0 76%,#ffc564 76% 90%,#ff795e 90%);background-size:174px 100%}
@media(max-width:750px),(max-height:520px){body.conduit #vitesse{transform:scale(.7);transform-origin:top right;top:44px}}
""")
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_31_Conduite.html')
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

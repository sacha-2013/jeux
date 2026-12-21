"""python3 appliquer.py ASSASSIN_V12_37_Profils.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.37' in head
j=mods['jeu.js'];s='social.js';t='telephone.js';r=mods[s]
patch("import {reaction,temoigner,", "import {comptePNJ,observerReseau} from './social.js';\nimport {reaction,temoigner,")
patch(j[j.index(' // (21/12) une vraie rumeur'):j.index(' ring:()=>',j.index(' // (21/12) une vraie rumeur'))],""" passants:()=>passants,
""")
patch("if(!m.seen||sim.time-m.seen>6)souvenir(m,'incident',sim.time)","""if(m.seen==null||sim.time-m.seen>6){
   souvenir(m,'incident',sim.time)
   if(!p.agent)observerReseau(sim,p,vu,lieuV10(vu.pos))
  }""")
patch("p.memo.vuVol = sim.time;","p.memo.vuVol = sim.time; if(!p.agent)observerReseau(sim,p,v,lieuV10(v.pos),'vitre');")
patch("speaker.type==='ennemi'?'Habitant du quartier':'Passant'", "speaker.type==='ennemi'?'Habitant du quartier':m.habitant?escT(nomDe(m.id)+' · '+comptePNJ(m).alias):'Passant'")
patch('import {habitants,comptePNJ,','import {lierPassants,habitants,comptePNJ,',t)
patch(' nettoyer(s)',' lierPassants(s,api.passants)\n nettoyer(s)',t)
patch('rumeur:()=>api.rumeur?.(),','',t)
patch("</small></div><p>'+esc(q.txt)", """</small></div>'+(q.sourceVue?'<small class="rs-vu">'+esc(q.sourceVue.lieu)+' · '+clock(q.sourceVue.t)+'</small>':'')+'<p>'+esc(q.txt)""",t)
patch(next(l for l in r.splitlines() if l.startswith('const RUMEURS=')),'',s)
patch(next(l for l in r.splitlines() if l.startswith('const FANS=')),"const FANS=['Je me demande qui se cache derrière le compte du justicier.','Le justicier, vous en pensez quoi ?','Je lis tous vos débats sur le justicier. Perso, je lui fais confiance.']",s)
patch('function auteurPNJ(s,exclus=[]){\n const liste=habitants(s),',"""
// Les références de scène ne sont jamais sérialisées dans la sauvegarde.
const scenes=new WeakMap()
export function lierPassants(s,lire){if(lire)scenes.set(s,lire)}
function presents(s){
 const passants=scenes.get(s)?.()||[]
 return passants.filter(p=>p.o&&p.memo?.habitant&&!p.agent&&p.sante==='ok'&&p.memo.metier==='civil'&&s.people[p.memo.id]===p.memo&&(p.local<0||p.route)).map(p=>p.memo)
}
export function observerReseau(s,p,cible,lieu,genre){
 const m=p.memo
 if(!p.o?.visible||p.agent||p.sante!=='ok'||!m?.habitant||s.people[m.id]!==m||m.metier!=='civil'||!lieu)return
 const type=genre==='vitre'?'vitre':cible.etat==='combat'?'combat':cible.sante==='blesse'?'blesse':'sol'
 const x=cible.pos.x,z=cible.pos.z
 if(m.recit&&s.time-m.recit.t<45&&Math.hypot(m.recit.x-x,m.recit.z-z)<12)return
 m.recit={type,t:s.time,x,z,lieu,stress:m.stress,publie:false}
 reseau(s).prochain=Math.min(reseau(s).prochain,s.time+2)
}
function temoignage(s){
 const r=reseau(s)
 for(const m of presents(s)){
  const e=m.recit
  if(!e||e.publie||s.time-e.t>90||s.time-e.t<2)continue
  if(m.reserve>85&&m.courage<40)continue
  if(m.stress>80||m.reserve>65&&s.time-e.t<9){r.prochain=Math.min(r.prochain,s.time+4);continue}
  if(r.posts.some(q=>q.sourceVue&&Math.abs(q.sourceVue.t-e.t)<35&&Math.hypot(q.sourceVue.x-e.x,q.sourceVue.z-e.z)<15)){e.publie=true;continue}
  const faits={combat:['J’ai vu une bagarre.','Des gens se battaient juste devant moi.'],vitre:['J’ai vu quelqu’un casser la vitre d’une voiture.','Quelqu’un a brisé une vitre de voiture devant moi.'],blesse:['J’ai vu quelqu’un de blessé.','Une personne avait besoin de soins.'],sol:['J’ai vu une personne au sol.','Quelqu’un était par terre.']}
  const fin=Math.max(e.stress,m.stress)>55||m.courage<38?'J’en tremble encore.':m.empathie>=60&&e.type!=='vitre'?'Quelqu’un sait si les secours sont arrivés ?':m.reserve>65?'Je préfère en rester là.':m.attention>60?'D’autres personnes ont vu la même chose ?':'Faites attention à vous.'
  e.publie=true
  return {auteur:nomDe(m.id),pnj:m.id,txt:hasard(faits[e.type])+' '+fin,type:'info',sourceVue:{type:e.type,t:e.t,x:e.x,z:e.z,lieu:e.lieu}}
 }
}
function quotidien(s,m){
 const souvenir=m.souvenirs.find(a=>!a.partage&&s.time-a.t<60&&['rire','gêne','bonjour','numero'].includes(a.quoi))
 if(souvenir){
  souvenir.partage=true
  return ({rire:'On vient de me raconter une blague dans la rue. Je rigole encore.',gêne:'Vous faites quoi quand quelqu’un vous raconte une blague et que vous ne savez pas quoi répondre ?',bonjour:'Un petit bonjour dans la rue, ça fait plaisir.',numero:'Ça fait du bien de faire de nouvelles rencontres.'})[souvenir.quoi]
 }
 if(m.stress>45)return hasard(['J’ai besoin de souffler un peu.','Une soirée au calme, c’est tout ce que je demande.'])
 const heure=s.time%1440
 if(heure<360)return hasard(['Qui est encore debout ?','Je devrais dormir, mais je suis encore sur mon téléphone.','Vous écoutez quoi quand vous n’arrivez pas à dormir ?'])
 if(m.empathie>65&&Math.random()<.5)return hasard(['Comment ça va, les voisins ?','Si quelqu’un a besoin de parler, je suis là.','Qui serait partant pour un repas entre voisins ?'])
 return hasard(m.patience>55&&Math.random()<.6?SERIES:BETISES)
}
function auteurPNJ(s,exclus=[]){
 const liste=presents(s),""",s)
patch(" const x=Math.random(),qui=auteurPNJ", """ const recit=temoignage(s)
 if(recit){ajouter(s,{...recit,cible:12+Math.floor(Math.random()*15)});return 1}
 const x=Math.random(),qui=auteurPNJ""",s)
patch(r[r.index(" if(x<.3)ajouter"):r.index(" }else if(s.news?.[0]")]+ " }else if(s.news?.[0]", """ const m=s.people[qui.pnj]
 if(x<.72||m.stress>45)ajouter(s,{auteur:qui.auteur,pnj:qui.pnj,txt:quotidien(s,m),type:'quotidien'})
 else if(s.news?.[0]""",s)
patch("}else ajouter(s,{auteur:qui.auteur,pnj:qui.pnj,txt:hasard(BETISES),type:'betise'})","}else ajouter(s,{auteur:qui.auteur,pnj:qui.pnj,txt:quotidien(s,m),type:'quotidien'})",s)
head=head.replace('V12.37','V12.38').replace('.rs-moi{display:flex;', '.rs-vu{display:block;color:#9be2cf;margin-top:7px;font-size:11px}.rs-moi{display:flex;')
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_38_Temoins.html')
assert out.resolve()!=Path(sys.argv[1]).resolve()
out.write_text(head+'const sources='+json.dumps(mods,ensure_ascii=False).replace('</script','<\\/script')+';\nfor(const n'+tail,encoding='utf8')
import shutil,subprocess,tempfile
if shutil.which('node'):
 with tempfile.TemporaryDirectory() as tmp:
    for name in ['vie','police','video','social','icones','telephone','phrases']:
        Path(tmp,name+'.js').write_text(mods[name+'.js'],encoding='utf8')
    Path(tmp,'package.json').write_text('{"type":"module"}')
    test="""
import assert from 'node:assert/strict'
import {profil,nomDe} from './police.js'
import {majReseau,reseau,publier,suivis,habitants,comptePNJ} from './social.js'
import {creerTelephone} from './telephone.js'
let saved,app='social',buttons=[]
globalThis.localStorage={getItem:()=>saved,setItem:(k,v)=>saved=v}
globalThis.addEventListener=()=>{}
const z={classList:{toggle(){}},querySelector(){return null},querySelectorAll(){return buttons=Array.from(this.innerHTML.matchAll(/<button [^>]*data-act="([0-9]+)"[^>]*>(.*?)<\\/button>/gs),m=>({dataset:{act:m[1]},label:m[2]}))}}
globalThis.document={getElementById:()=>z,querySelector:()=>z}
const passants=[];const api={passants:()=>passants,open(a){app=a;api.draw()},draw(){phone.draw(z,app)},balance(){},reputation:()=>0}
const phone=creerTelephone(api),s=phone.s
const click=label=>{const b=buttons.find(b=>b.label.includes(label));assert.ok(b,label);b.onclick()}
for(let i=0;i<6;i++)profil(s,'p'+i,i<2?'police':'civil').habitant=i>=2
assert.equal(habitants(s).length,4);for(const memo of habitants(s))passants.push({memo,local:-1,o:{visible:true},sante:'ok'})
const r=reseau(s)
r.posts.push({auteur:'ancien',txt:'Archive',t:s.time,comm:[],likes:0})
for(let i=0;i<10;i++){s.time+=60;majReseau(s);const p=r.posts[0];assert.equal(p.auteur,nomDe(p.pnj));assert.ok(s.people[p.pnj].habitant)}
const q=r.posts[0]
api.draw();assert.ok(z.innerHTML.includes('Archive'));click(q.auteur)
assert.equal(app,'profilRS');assert.ok(z.innerHTML.includes(comptePNJ(s.people[q.pnj]).alias))
click('Suivre');assert.deepEqual(suivis(s),[q.pnj]);phone.save()
const restored=creerTelephone(api).s
assert.deepEqual(suivis(restored),[q.pnj]);restored.device=1;assert.deepEqual(suivis(restored),[])
click('‹');click('Abonnements');assert.ok(z.innerHTML.includes(q.txt));assert.ok(!z.innerHTML.includes('Archive'))
click('Habitants');click(q.auteur);click('se désabonner');assert.equal(suivis(s).length,0)
publier(s,true,[],null,'Message test')
const message=r.posts[0];assert.equal(new Set(message.comms.map(c=>c.pnj)).size,3)
for(let i=0;i<12;i++)majReseau(s)
assert.equal(message.comm.length,3);click('‹');click('Fil');click(message.comm[0].auteur)
assert.equal(app,'profilRS');assert.ok(z.innerHTML.includes('Commentaires récents'))
import {observerReseau} from './social.js'
const ancien=profil(s,'ancien','civil');ancien.habitant=true
const a=passants[0],b=passants[1],fait={etat:'combat',pos:{x:27,z:40}}
Object.assign(a.memo,{reserve:25,empathie:99,courage:65,stress:5})
Object.assign(b.memo,{reserve:10,courage:70})
for(const p of [{...a,agent:true},{...a,sante:'mort'},{...a,o:{visible:false}}]){
 observerReseau(s,p,fait,'Tilleuls');assert.equal(a.memo.recit,undefined)
}
observerReseau(s,a,fait,'Tilleuls');observerReseau(s,b,fait,'Tilleuls')
const instant=s.time
fait.pos.x=900
s.time+=3;majReseau(s)
assert.equal(r.posts[0].pnj,a.memo.id)
assert.equal(r.posts[0].sourceVue.t,instant);assert.equal(r.posts[0].sourceVue.x,27)
assert.match(r.posts[0].txt,/secours/)
api.open('social');click('Fil');assert.ok(z.innerHTML.includes('Tilleuls'))
s.time+=50;majReseau(s);assert.equal(r.posts.filter(q=>q.sourceVue).length,1)
a.sante='blesse';b.sante='mort';passants[2].local=3;passants[2].route=null
for(let i=0;i<8;i++){s.time+=55;majReseau(s);assert.equal(r.posts[0].pnj,passants[3].memo.id)}
passants[3].sante='mort'
const avant=r.posts[0].id;s.time+=60;majReseau(s);assert.equal(r.posts[0].id,avant)
assert.ok(!r.posts.some(q=>q.pnj===ancien.id))
console.log('OK témoins présents, mémoire, auteur, heure, quartier, doublons et absence de PNJ')
console.log('OK profils, fil, commentaires, sauvegarde et abonnements')
"""
    subprocess.run(['node','--input-type=module'],input=test,text=True,cwd=tmp,check=True)

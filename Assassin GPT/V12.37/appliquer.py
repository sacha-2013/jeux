"""python3 appliquer.py ASSASSIN_V12_36_Passagers.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
assert 'V12.36' in head
def change(name,a,b):
 assert a in mods[name],a
 mods[name]=mods[name].replace(a,b)
patch("p.memo=profil(sim,'p'+i,p.agent?'police':'civil')","p.memo=profil(sim,'p'+i,p.agent?'police':'civil');p.memo.habitant=p.local<0&&!p.agent")
patch("p.memo=profil(sim,'quartier-'+quartierEn(a,b)+'-'+ix,p.agent?'police':'civil')","p.memo=profil(sim,'quartier-'+quartierEn(a,b)+'-'+ix,p.agent?'police':'civil');p.memo.habitant=!p.agent")
s='social.js'
t='telephone.js'
social=mods[s]
patch(social[social.index('const PRENOMS='):social.index('const recents=')],"import {nomDe} from './police.js'\n",s)
patch(next(l for l in social.splitlines() if l.startswith('const pseudo=')),"",s)
patch("const ajouter=(s,p)=>", """
export function habitants(s){
 return Object.values(s.people||{}).filter(p=>p.metier==='civil'&&p.habitant)
}
export function comptePNJ(p){
 if(!p||p.metier!=='civil')return null
 const auteur=nomDe(p.id)
 const base=auteur.split(' ')[0].normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase()
 let h=79;for(const c of p.id)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0
 const bio=p.reserve>75?'Je lis beaucoup, je poste peu.':p.empathie>70?'Entre voisins, on peut se donner un coup de main.':p.attention>65?'Les petits détails de la ville, ça me passionne.':p.courage>65?'Toujours dehors, même après minuit.':p.patience>55?'Séries, musique et longues balades.':'Je partage mes coups de cœur et mes coups de gueule.'
 return {pnj:p.id,auteur,alias:'@'+base+'.'+h.toString(36),bio}
}
function auteurPNJ(s,exclus=[]){
 const liste=habitants(s),autres=liste.filter(p=>!exclus.includes(p.id))
 const pool=autres.length?autres:liste
 return pool.length?comptePNJ(pool[Math.floor(Math.random()*pool.length)]):null
}
export function suivis(s){return s.phones[s.device].abonnements??=[]}
export function suivre(s,id){
 if(!comptePNJ(s.people[id]))return
 const a=suivis(s),i=a.indexOf(id)
 if(i<0)a.push(id);else a.splice(i,1)
}
const ajouter=(s,p)=>""",s)
patch("const x=Math.random(),qui=pseudo()","const x=Math.random(),qui=auteurPNJ(s,[r.posts[0]?.pnj]);if(!qui){r.prochain=s.time+1;return 0}",s)
change(s,'auteur:qui,','auteur:qui.auteur,pnj:qui.pnj,')
patch(next(l for l in social.splitlines() if l.startswith(' p.comms=j?')),""" const reponses=j?[hasard(COMM_FAN),hasard(Math.random()<.6?COMM_FAN:COMM_HAINE),hasard(COMM_HAINE)]:[hasard(COMM_PERSO)]
 p.comms=[]
 for(const txt of reponses){
  const a=auteurPNJ(s,p.comms.map(c=>c.pnj))
  if(a)p.comms.push({pnj:a.pnj,auteur:a.auteur,txt})
 }""",s)
patch("if(s.time<r.prochain)return 0","if(s.time<r.prochain)return n",s)
patch("p.comm.push(p.comms.shift())","{p.comm.push(p.comms.shift());n++}",s)
patch("import {reseau,majReseau","import {habitants,comptePNJ,suivis,suivre,reseau,majReseau",t)
patch(" function save(){"," let profilActif=null,ongletRS='fil'\n function save(){",t)
patch("const change=()=>{s.device=1-n;","const change=()=>{profilActif=null;ongletRS='fil';s.device=1-n;",t)
patch("&&opened&&api.app()==='social')api.draw()", """&&opened&&['social','profilRS'].includes(api.app())){
 const y=$('tel-contenu').querySelector('.v')?.scrollTop||0
 api.draw()
 const vue=$('tel-contenu').querySelector('.v');if(vue)vue.scrollTop=y
 }""",t)
patch(" }else if(app==='social'){"," }else if(app==='social'||app==='profilRS'){",t)
patch("const r=reseau(s);r.nonVus=0","const r=reseau(s);if(app==='social')r.nonVus=0",t)
tel=mods[t]
a=tel.index(" h+='<div class=\"rs-moi")
b=tel.index(" h+=r.posts.length?",a)
c=tel.index(" }else if(app==='publier')",b)
posts=tel[b:c].replace("h+=r.posts.length?r.posts.map","h+=fil.length?fil.map").replace("av(q.auteur)+'<b>'+esc(q.auteur)+(q.officiel?' ✔':'')+'</b><small>'","lien(q,true)+'<small>'").replace("'<div class=\"rs-c\"><b>'+esc(c.auteur)+'</b> '","'<div class=\"rs-c\">'+lien(c,false)+' '").replace("card('Rien pour l’instant','Les habitants publient au fil de la journée.')","card('Aucune publication récente',vide)")
patch(tel[a:c],"""
 const ouvrir=id=>{profilActif=id;api.open('profilRS')}
 const lien=(q,avecAvatar)=>{
  const a=q.pnj&&comptePNJ(s.people[q.pnj])
  const label=(avecAvatar?av(q.auteur):'')+'<b>'+esc(q.auteur)+(q.officiel?' ✔':'')+'</b>'
  return a?button(label,()=>ouvrir(a.pnj),'rs-lien'):label
 }
 const abonnements=suivis(s)
 let fil=r.posts,vide='Les habitants publient au fil de la journée.'
 if(app==='profilRS'){
  title='Profil'
  const pers=s.people[profilActif],a=comptePNJ(pers)
  if(!a){h+=nav('Retour au réseau','social');fil=[]}
  else{
   fil=r.posts.filter(q=>q.pnj===a.pnj)
   const commentaires=r.posts.filter(q=>q.comm?.some(c=>c.pnj===a.pnj))
   h+='<div class="rs-identite"><div class="rs-moi">'+av(a.auteur)+'<div><b>'+esc(a.auteur)+'</b><small>'+esc(a.alias)+'</small></div></div><p>'+esc(a.bio)+'</p>'
   if(!n&&contacts(s).some(c=>c.id===a.pnj))h+='<small>Dans tes contacts</small>'
   h+=button(abonnements.includes(a.pnj)?'Abonné · se désabonner':'Suivre',()=>{suivre(s,a.pnj);refresh()},'primary')+'</div>'
   h+='<h3>Publications récentes · '+fil.length+'</h3>'
   vide='Cet habitant n’a rien publié dans le fil actuel.'
   if(commentaires.length)h+='<details class="rs-reponses"><summary>Commentaires récents</summary>'+commentaires.map(q=>q.comm.filter(c=>c.pnj===a.pnj).map(c=>'<p><small>Chez '+esc(q.auteur)+'</small><br>'+esc(c.txt)+'</p>').join('')).join('')+'</details>'
  }
 }else{
"""+tel[a:b]+"""
 h+='<div class="rs-tabs">'+[['fil','Fil'],['suivis','Abonnements'],['gens','Habitants']].map(([k,nom])=>button(nom,()=>{ongletRS=k;refresh()},ongletRS===k?'choisi':'')).join('')+'</div>'
 if(ongletRS==='suivis'){
  fil=r.posts.filter(q=>abonnements.includes(q.pnj))
  vide=abonnements.length?'Les comptes suivis n’ont rien publié récemment.':'Ouvre un profil dans Habitants et touche Suivre.'
 }
 if(ongletRS==='gens'){
  const liste=habitants(s).map(comptePNJ).sort((a,b)=>Number(abonnements.includes(b.pnj))-Number(abonnements.includes(a.pnj))||a.auteur.localeCompare(b.auteur,'fr'))
  h+=liste.map(a=>button(av(a.auteur)+'<span>'+esc(a.auteur)+(abonnements.includes(a.pnj)?' · Suivi':'')+'<small>'+esc(a.alias)+'</small></span>',()=>ouvrir(a.pnj),'rs-personne')).join('')||card('Habitants','Aucun profil disponible pour le moment.')
 }
 }
 if(app==='profilRS'||ongletRS!=='gens'){
"""+posts+" }\n",t)
patch("app==='publier'?()=>api.open('social'):home","(app==='publier'||app==='profilRS')?()=>api.open('social'):home",t)
tail=tail.replace('"social.js","police.js"','"police.js","social.js"')
assert tail.index('"police.js"')<tail.index('"social.js"')
head=head.replace('V12.36','V12.37').replace('.rs-moi{display:flex;',"""
#telephone .rs-tabs{display:flex;gap:4px;margin:9px 0}
#telephone .rs-tabs button{font-size:11px!important;flex:1;width:auto!important;margin:0!important;padding:8px 4px!important;border-radius:10px}
#telephone .rs-tabs .choisi{color:#102b33!important;background:#9ce7d4!important}
#telephone button.rs-lien,#telephone button.rs-personne{display:inline-flex!important;align-items:center;gap:7px;min-height:0!important;text-align:left!important;font:inherit!important;color:inherit!important}
#telephone button.rs-lien{padding:0!important;margin:0!important;width:auto!important;background:none!important;border:none!important}
#telephone .rs-h .rs-lien{flex:1}
#telephone .rs-c .rs-lien{color:#94d6ff!important}
#telephone .rs-personne small{display:block;opacity:.7}
.rs-identite,.rs-reponses{padding:12px;border-radius:14px;background:#ffffff10;font-size:13px}
.rs-identite .rs-av{width:44px;height:44px;font-size:20px}
.rs-reponses summary{cursor:pointer}
.rs-moi{display:flex;""")
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_37_Profils.html')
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
const api={open(a){app=a;api.draw()},draw(){phone.draw(z,app)},balance(){},reputation:()=>0}
const phone=creerTelephone(api),s=phone.s
const click=label=>{const b=buttons.find(b=>b.label.includes(label));assert.ok(b,label);b.onclick()}
for(let i=0;i<6;i++)profil(s,'p'+i,i<2?'police':'civil').habitant=i>=2
assert.equal(habitants(s).length,4)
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
console.log('OK profils, fil, commentaires, sauvegarde et abonnements')
"""
    subprocess.run(['node','--input-type=module'],input=test,text=True,cwd=tmp,check=True)

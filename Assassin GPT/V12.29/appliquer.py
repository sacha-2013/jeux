"""python3 appliquer.py ASSASSIN_V12_28_Suivi.html [sortie.html]"""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding="utf8")
head,raw=src.rsplit('const sources=',1)
data,tail=raw.split(';\nfor(const n',1)
mods=json.loads(data)
def patch(old,new,name='jeu.js'):
    assert mods[name].count(old)==1,old
    mods[name]=mods[name].replace(old,new)
manager="""
function avisGerant(b){
 const nom={essai:'Essai',service:'Rayons',suivi:'Contrôle',preparation:'Préparation',caisse:'Caisse'}[b.mode]||'Service';
 const points=[],plaintes=[];
 if(b.fait<b.total)points.push(({suivi:'Il manque des contrôles. Vérifie les quatre rayons au terminal.',caisse:'Des clients attendent encore. Imprime le ticket avant de passer au suivant.',preparation:'Des paniers restent à préparer. Dépose chaque commande au retrait.'})[b.mode]||'Il reste des produits à ranger. Commence par les lots de la réserve.');
 if(b.cartonsRecus<b.cartonsLivres)points.push('Passe au quai pour les cartons manquants.');
 if(b.net<b.objNet)points.push('Il reste des zones à nettoyer au balai.');
 if(b.dates<b.objectifDates||b.rebutsRestants)points.push('Contrôle les dates et dépose les périmés au bac.');
 if(b.livrees<b.objectifLiv)plaintes.push('« Ma commande n’est pas arrivée. » Il reste '+(b.objectifLiv-b.livrees)+' commande(s) au retrait.');
 if(b.mode==='preparation'&&b.fait<b.total)plaintes.push('« Mon panier n’était pas prêt à l’heure. »');
 if(b.mode==='caisse'&&b.fait<b.total)plaintes.push('« J’ai attendu à la caisse sans pouvoir passer. »');
 if(b.retour===false)points.push('Ramène le vélo au point de départ avant la fin de la tournée.');
 if(b.err)points.push(b.err+' erreur(s). '+({caisse:'Vérifie le montant et la monnaie.',suivi:'Compare les dates et les quantités avant de valider.',preparation:'Relis la liste avant de prendre un produit.'}[b.mode]||'Vérifie les étiquettes des rayons.'));
 const info=[nom+' · jour '+b.jour+' · '+b.fait+'/'+b.total];
 if(b.objectifLiv!=null)info.push('Livraisons '+b.livrees+'/'+b.objectifLiv+' · vélo '+b.velo+' % · réparation '+b.reparation+' €');
 if(b.rapports?.length)info.push('Signalements reçus pour '+b.rapports.map(r=>RAYONS[r.cat]?.nom||r.cat).join(', '));
 return {titre:info[0],plaintes,texte:info.join('. ')+'. '+(points.length?points.join(' '):plaintes.length?'On doit respecter les délais annoncés.':'Tout est en ordre. Beau travail, continue comme ça.')};
}
function payerDetteMag(){
 const n=Math.min(EMPLOI.detteVelo||0,sim.cash);
 if(n>0&&transaction(sim,'Solde de réparation du vélo',-n)){
  EMPLOI.detteVelo-=n;sauverEmploi();phone.save();majArgent();
 }
 dossierMag();
}
function dossierMag(i=0){
 const b=EMPLOI.bilans[i],a=b&&avisGerant(b),d=EMPLOI.detteVelo||0;
 const opts=[],solde=Math.min(d,sim.cash);
 let t=a?.texte||'Aucun bilan pour le moment.';
 if(a?.plaintes.length){
  t+=' Réclamation '+(b.plainteLue?'examinée':'à examiner')+' · '+a.plaintes.join(' ');
  if(!b.plainteLue)opts.push(['En parler avec le gérant',()=>{
   b.plainteLue=true;sauverEmploi();
   dialogue('Merci d’avoir fait le point. '+(b.objectifLiv?'Les commandes non livrées restent au retrait pour la prochaine tournée.':b.mode==='caisse'?'Termine chaque encaissement avant d’appeler le client suivant.':'Prépare un panier à la fois et dépose-le au retrait.'),[['Retour au bilan',()=>dossierMag(i)]]);
  }]);
 }
 if(i===0){
  if(EMPLOI.mauvaisServices)t+=' Services insuffisants de suite · '+EMPLOI.mauvaisServices+'/3. À trois, le contrat prend fin.';
  if(d)t+=' Reste à rembourser pour le vélo · '+d+' €.';
  if(solde>0)opts.push(['Rembourser '+solde+' €',payerDetteMag]);
 }
 if(i>0)opts.push(['Plus récent',()=>dossierMag(i-1)]);
 if(i+1<EMPLOI.bilans.length)opts.push(['Plus ancien',()=>dossierMag(i+1)]);
 opts.push(['Fermer',fermerDialogue]);
 dialogue(t,opts,'Le gérant · bilan '+(b?(i+1)+'/'+EMPLOI.bilans.length:'du magasin'));
}
function choixBilanMag(){
 if(!EMPLOI.bilans.length&&!EMPLOI.detteVelo)return [];
 const n=EMPLOI.bilans.filter(b=>!b.plainteLue&&avisGerant(b).plaintes.length).length;
 return [['Mes bilans'+(n?' · '+n+' réclamation(s) à lire':''),()=>dossierMag()]];
}
"""
patch('function parlerGerant() {',manager+'\nfunction parlerGerant() {')
patch("dialogue(b+prochainService(),[[","dialogue(b+prochainService(),[...choixBilanMag(),[")
patch("poste cette semaine.',[[","poste cette semaine.',[...choixBilanMag(),[")
patch("Je compte sur toi.', [[","Je compte sur toi.',[...choixBilanMag(),[")
patch("matinée.', [['J’y vais.'","matinée.',[...choixBilanMag(),['J’y vais.'")
patch("if (!EMPLOI.negocie) opts.push","opts.push(...choixBilanMag()); if (!EMPLOI.negocie) opts.push")
# La tournée prolonge le service, sans modifier l'horaire du prochain contrat.
patch("MAG.t+180));noteMag","MAG.t+180));if(sim.contract?.id===0)sim.contract.finTournee=sim.time+MAG.t/2+2;noteMag")
patch("s.time>c.start+(c.begun?jobs[c.id][2]-jobs[c.id][1]:15)","s.time>Math.max(c.finTournee||0,c.start+(c.begun?jobs[c.id][2]-jobs[c.id][1]:15))","vie.js")
patch("const c=s.contract;if(!c)return 0","const c=s.contract;if(!c||!c.begun)return 0","vie.js")
out=Path(sys.argv[2] if len(sys.argv)>2 else 'ASSASSIN_V12_29_Gerant.html')
assert out.resolve()!=Path(sys.argv[1]).resolve()
out.write_text(head.replace('V12.28','V12.29')+'const sources='+json.dumps(mods,ensure_ascii=False).replace('</script','<\\/script')+';\nfor(const n'+tail,encoding='utf8')

# Vérification optionnelle avec Node.js
import shutil
if not shutil.which("node"):
    print("HTML généré. Tests ignorés (Node.js absent).")
    sys.exit(0)
import json,sys,subprocess
from pathlib import Path
s=out.read_text()
m=json.loads(s.rsplit('const sources=',1)[1].split(';\nfor(const n')[0])
for src in m.values():
 subprocess.run(['node','--input-type=module','--check'],input=src,text=True,check=True)
j=m['jeu.js']
checks="""
const EMPLOI={bilans:[{mode:'service',jour:3,fait:300,total:300,livrees:1,objectifLiv:2,retour:false,velo:90,reparation:20},{mode:'caisse',jour:1,fait:3,total:3}],detteVelo:20},sim={cash:8,ledger:[]},phone={save(){}},majArgent=()=>{},sauverEmploi=()=>{},fermerDialogue=()=>{}
let menu,txt
function dialogue(t,o){txt=t;menu=o}
function tap(x){menu.find(([label])=>label.includes(x))[1]()}
choixBilanMag()[0][1]()
assert.match(txt,/1\\/2/)
tap('En parler');tap('Retour');assert.ok(EMPLOI.bilans[0].plainteLue)
tap('Rembourser');assert.equal(sim.cash,0);assert.equal(EMPLOI.detteVelo,12)
tap('Plus ancien');assert.match(txt,/Beau travail/);tap('Plus récent')
sim.cash=50;payerDetteMag();payerDetteMag();assert.equal(sim.cash,38);assert.equal(EMPLOI.detteVelo,0)
console.log('OK dialogues et paiements')
"""
code=m['vie.js']+'\n'+j[j.index('function avisGerant'):j.index('function parlerGerant')]+checks+'\n'+"import assert from 'node:assert/strict'\nconst s=initial()\naccept(s,0,true)\nbegin(s)\ns.contract.finTournee=870\nadvance(s,300)\nassert.equal(s.history.length,0)\nassert.equal(terminer(s,'Retour'),48)\nassert.equal(terminer(s,'Retour'),0)\nassert.equal(s.history.length,1)\nassert.equal(s.contract.start,3390)\nassert.equal(s.cash,198)\nbegin(s)\nadvance(s,241)\nassert.equal(s.history[0].status,'Absence')\nconsole.log('OK tournée, contrat suivant, absence normale')\n"
subprocess.run(['node','--input-type=module'],input=code,text=True,check=True)

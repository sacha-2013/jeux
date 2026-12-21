// V12.28 : suivi opérationnel des rayons sur l'ordinateur du magasin.
const SUIVI_MAG={actif:false,exercice:false,valides:[],erreurs:0,rapports:[],cat:null,refresh:0};
function relevéRayonMag(cat){
 const produits=MAG_CATALOGUE.filter(p=>p.cat===cat);
 const lignes=produits.map(p=>{const s=datesRayonMag(p,jourMag());return {id:p.id,nom:p.nom,n:s.n,perimes:s.perime,disponibles:Math.max(0,s.n-s.perime)};});
 return {cat,lignes,manquants:lignes.filter(l=>l.disponibles<6).length,perimes:lignes.reduce((n,l)=>n+l.perimes,0),total:lignes.reduce((n,l)=>n+l.disponibles,0)};
}
function commencerSuiviMag(exercice=false){
 if(MAG.mode||SUIVI_MAG.actif||!magOuvert()||Object.keys(MAG.panier).length)return false;
 if(!exercice&&(!sim.contract||sim.contract.id!==0||!sim.contract.begun))return false;
 Object.assign(SUIVI_MAG,{actif:true,exercice,valides:[],erreurs:0,rapports:[],cat:null,refresh:0});
 MAG.mode='suivi';MAG.t=exercice?420:Math.min(465,Math.max(30,2*((sim.contract?.start??sim.time)+240-sim.time)-3));MAG.bilan=null;
 dessinerSuiviMag();return true;
}
function enregistrerSuiviMag(cat,signalement){
 const a=SUIVI_MAG;if(!a.actif||!presPosteMag(POSTE_COMMANDE_MAG,1.3)||!CATS.includes(cat)||a.valides.includes(cat))return false;
 const r=relevéRayonMag(cat),anomalie=!!(r.manquants||r.perimes);
 if(signalement!==anomalie){a.erreurs++;noteMag('Relis les quantités et les dates.','#ffb8a8');return false;}
 a.valides.push(cat);
 if(anomalie)a.rapports.push({cat,jour:jourMag(),produits:r.lignes.filter(l=>l.disponibles<6||l.perimes).map(l=>({id:l.id,disponibles:l.disponibles,perimes:l.perimes}))});
 a.cat=null;dessinerSuiviMag();return true;
}
function dessinerSuiviMag(){
 const e=SUPM.ecranSuivi;if(!e)return;const c=e.canvas.getContext('2d'),a=SUIVI_MAG;
 c.fillStyle='#132c29';c.fillRect(0,0,800,400);c.fillStyle='#d5eee0';c.font='bold 34px sans-serif';c.fillText(a.actif?'SUIVI DES RAYONS':'STOCKS · COMMANDES',28,49);
 c.font='20px sans-serif';c.fillStyle='#9cbdb2';c.fillText(a.actif?'Contrôles du service · '+a.valides.length+'/4':'Marché des Tilleuls',28,80);
 if(a.actif){
  const cats=a.cat?[a.cat]:CATS;
  cats.forEach((cat,i)=>{const r=relevéRayonMag(cat),w=a.cat?740:355,h=a.cat?245:114,x=28+(i%2)*380,y=100+Math.floor(i/2)*139;
   c.fillStyle='#24423c';c.fillRect(x,y,w,h);c.fillStyle='#edf6f1';c.font='bold 24px sans-serif';c.fillText(RAYONS[cat].nom,x+14,y+30);
   c.font='19px sans-serif';c.fillStyle=a.valides.includes(cat)?'#90e0ad':'#f0d093';c.fillText(a.valides.includes(cat)?'Contrôlé':r.manquants+' références à compléter · '+r.perimes+' périmés',x+14,y+56,w-28);
   const ratio=r.total/(r.lignes.length*MAG_CAP);c.fillStyle='#405c54';c.fillRect(x+14,y+74,w-28,10);c.fillStyle='#82bda3';c.fillRect(x+14,y+74,(w-28)*ratio,10);
   if(a.cat){c.font='15px sans-serif';r.lignes.forEach((l,k)=>{const xx=x+14+k%8*90,yy=y+104+Math.floor(k/8)*35;c.fillStyle='#405c54';c.fillRect(xx,yy,77,22);c.fillStyle=l.perimes?'#dfa66d':'#83c3a3';c.fillRect(xx,yy,77*l.disponibles/MAG_CAP,22);c.fillStyle='#fff';c.fillText(String(k+1),xx+4,yy+16);});}
  });
 }else{c.fillStyle='#24423c';c.fillRect(28,112,744,206);c.fillStyle='#e2f0e9';c.font='26px sans-serif';c.fillText('Gestion du magasin',51,160);c.font='22px sans-serif';c.fillText('Commandes fournisseurs',51,218);c.fillText('Contrôle des rayons',51,264);}
 e.texture.needsUpdate=true;
}
function dialogueSuiviMag(cat=null,page=0){
 const a=SUIVI_MAG;if(!a.actif||!presPosteMag(POSTE_COMMANDE_MAG,1.3))return;
 a.cat=cat;dessinerSuiviMag();
 const dlg=(t,o)=>dialogue(t,o,'Suivi du magasin',POSTE_COMMANDE_MAG);
 if(!cat){
  return dlg(a.valides.length===4?'Tous les rayons ont été contrôlés.':'Sélectionne un rayon pour consulter son état.',[
   ...CATS.map(k=>[RAYONS[k].nom+(a.valides.includes(k)?' · contrôlé':''),()=>dialogueSuiviMag(k)]),
   ...(a.valides.length===4?[['Remettre le bilan',()=>{fermerDialogue();terminerSuiviMag();}]]:[]),
   ['Fermer',fermerDialogue],...(a.exercice?[['Quitter l’exercice',()=>{fermerDialogue();terminerSuiviMag();}]]:[])]);
 }
 const r=relevéRayonMag(cat),start=page*7;
 const infos=r.lignes.slice(start,start+7).map(l=>l.nom+' : '+l.disponibles+'/'+MAG_CAP+(l.perimes?' ('+l.perimes+' périmés)':'')).join(' · ');
 const opts=[];if(page)opts.push(['Page précédente',()=>dialogueSuiviMag(cat,page-1)]);if(start+7<r.lignes.length)opts.push(['Page suivante',()=>dialogueSuiviMag(cat,page+1)]);
 if(!a.valides.includes(cat)){
  opts.push(['Rayon en ordre',()=>{if(enregistrerSuiviMag(cat,false))dialogueSuiviMag();}],['Signaler au gérant',()=>{if(enregistrerSuiviMag(cat,true))dialogueSuiviMag();}]);
 }
 opts.push(['Retour',()=>dialogueSuiviMag()]);
 dlg(RAYONS[cat].nom+' · '+r.manquants+' références sous 6 unités, '+r.perimes+' périmés. '+infos,opts);
}
function terminerSuiviMag(){
 const a=SUIVI_MAG;if(!a.actif)return false;
 const fait=a.valides.length,ok=fait===CATS.length,txt='Suivi : '+fait+'/4 rayons · '+a.rapports.length+' signalement(s) · '+a.erreurs+' erreur(s).';
 if(!a.exercice){
  EMPLOI.bilans.unshift({jour:jourMag()+1,mode:'suivi',fait,total:4,err:a.erreurs,rapports:a.rapports.slice()});EMPLOI.bilans.length=Math.min(20,EMPLOI.bilans.length);
  EMPLOI.experience+=fait;EMPLOI.mauvaisServices=ok?0:EMPLOI.mauvaisServices+1;
  const licencie=EMPLOI.mauvaisServices>=3;if(licencie){EMPLOI.licencieJour=jourMag();EMPLOI.mauvaisServices=0;}
  const pay=terminer(sim,ok?'Suivi terminé':'Suivi partiel',licencie);MAG.bilan=txt+' Paie : '+pay+' €.';sauverEmploi();majArgent();majHorloge(0);phone.save();
 }
 a.actif=false;a.cat=null;MAG.mode=null;dessinerSuiviMag();noteMag(txt);return true;
}
function ouvrirTerminalMag(){
 if(!presPosteMag(POSTE_COMMANDE_MAG,1.3))return;
 if(MAG.mode==='suivi')return dialogueSuiviMag();
 const opts=[['Gestion des commandes',ouvrirCommandesMag]];
 if(!MAG.mode&&EMPLOI.essai==='fait'&&magOuvert()&&!Object.keys(MAG.panier).length)opts.push(['Suivi des rayons · entraînement',()=>{fermerDialogue();if(commencerSuiviMag(true))dialogueSuiviMag();}]);
 opts.push(['Fermer',fermerDialogue]);dialogue('Que veux-tu consulter ?',opts,'Ordinateur du magasin',POSTE_COMMANDE_MAG);
}
function majSuiviMag(dt){
 if(!SUIVI_MAG.actif)return;
 SUIVI_MAG.refresh+=dt;if(SUIVI_MAG.refresh>=2){SUIVI_MAG.refresh=0;dessinerSuiviMag();}
}

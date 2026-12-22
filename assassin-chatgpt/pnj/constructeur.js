// Reconstitution des quatre personnages avec les réglages de l'atelier.
import * as C from './corps.js';
import { Perso, chargerImages } from './pnj.js';
import * as Po from './poils.js';
import * as Ti from './tissus.js';
import * as Vt from './vetements.js';
const liste = {"gerant": {"v": 1, "nom": "le gerent", "genre": 1, "age": 60, "muscle": 0.45, "poids": 0.67, "taille": 179, "origine": [1, 0, 0.3], "r": {"mPecs": -0.02, "nezP": 0.18, "nezH": 0.04, "nezL": 0.1, "machoire": 0.02, "fossette": -1, "joues": 0.32, "yeuxT": 0.42}, "peau": "#d9a88a", "yeux": "#8a7a45", "levres": 0.79, "rousseur": 0.51, "fard": "", "cheveux": "court", "coulCh": "#8c8c8c", "barbe": 1, "sourcils": 1, "tissu": "#2b2f36", "acc": [], "vet": [{"m": "pantalon", "c": "#24262b", "s": "jean_bleu"}, {"m": "tshirt", "c": "#94908a", "s": "laine"}], "id": "mxxah2p6ph4p"}, "brigand": {"v": 1, "nom": "brigent", "genre": 1, "age": 24, "muscle": 0.3, "poids": 0.22, "taille": 186, "origine": [1, 0, 0.32], "r": {"poitrine": 1, "fesses": 1, "tailleF": 1, "gFesses": 0.14, "hanches": 0.54, "athle": 1, "rond": 0.42, "frontB": -0.16, "joueC": -1, "mPecs": -0.92, "vshape": 0.24, "gJambes": 0.18, "sourire": 0.54, "mentonT": 1, "mentonP": 0.02, "machoire": 0.14, "mentonH": 0.16, "mentonL": 0.16, "ovale": 0.32, "joues": -0.16, "tempes": -0.44}, "peau": "#c58f6c", "yeux": "#6d4a2b", "levres": 0.35, "rousseur": 0, "fard": "", "cheveux": "homme_coupe_courte", "coulCh": "#5f4028", "barbe": 0, "sourcils": 1, "tissu": "#2b2f36", "acc": [], "vet": [{"m": "tshirt", "c": "#1d2b4a", "s": "survetement", "t": "S", "w": -15, "ml": -12, "mw": -20, "l": -2, "f": "faucon", "fd": 1, "ft": 39}, {"m": "pantalon", "c": "#1d2b4a", "s": "survetement"}, {"m": "rangers", "c": "#19191c"}, {"m": "gants", "c": "#17171a"}, {"m": "bonnet", "c": "#27406e"}], "id": "mxxhc42id781", "sourcilsM": "homme_sourcils_epais", "det": [{"i": "t04_fougere", "v": 11100, "t": 0.12, "a": 0}, {"i": "c02_oblique", "v": 232, "t": 0.07, "a": -30, "b": [231, 5259, 0.027, 0.856]}], "liner": 0.15, "cils": 0.3, "blush": 0.25, "barbeM": "homme_barbe_3_jours"}, "criminel": {"v": 1, "nom": "Nouveau PNJ", "genre": 1, "age": 30, "muscle": 0.71, "poids": 0.4, "taille": 178, "origine": [1, 0, 0], "r": {"mPecs": 0.52, "mDos": 0.16, "mJambes": -0.18, "vshape": 1, "hanches": 0.18, "yeuxT": 0.1, "triangle": 0.28, "ovale": 0.28, "joueC": 0.14, "epaules": 0.32}, "peau": "#643e29", "yeux": "#5b7a94", "levres": 0.5, "rousseur": 0, "fard": "", "cheveux": "homme_tresses_collees", "coulCh": "#3a2a1e", "barbe": 0, "sourcils": 1, "tissu": "#4a5568", "acc": [], "vet": [{"m": "tshirt", "s": "carreaux", "c": "#24262b", "ml": 7, "t": "S", "mw": -8, "w": -4, "l": -3}, {"m": "pantalon", "s": "jean_noir", "c": "#2c2e33", "l": -10, "w": 15, "lb": 22}, {"m": "baskets", "c": "#24262b"}, {"m": "gants", "c": "#17171a"}], "id": "mxxkxlu5hjjh", "barbeM": "homme_bouc", "det": [{"i": "c04_fourche", "v": 755, "t": 0.055, "a": 0, "b": [753, 754, 0.139, 0.308]}]}, "fille": {"v": 1, "nom": "la premier fille", "genre": 0, "age": 18, "muscle": 0.73, "poids": 0.5, "taille": 166, "origine": [1, 0, 0], "r": {"mJambes": 0.22, "sablier": 1, "poitrine": 1, "tailleF": 0.7, "ovale": 0.5, "joues": 0.25, "yeuxT": 0.35, "sourcilA": 0.2, "levreB": 0.3, "nezT": 0.25, "mentonL": -0.2, "boucheA": 0.2}, "peau": "#d9a88a", "yeux": "#7fa3b8", "levres": 0.5, "rousseur": 0, "fard": "#241c22", "cheveux": "femme_longs_ondules", "coulCh": "#b98a4e", "barbe": 0, "sourcils": 1, "tissu": "#8b2d3a", "acc": [], "vet": [{"m": "jogging", "c": "#b9bbbd", "s": "tshirt_chine", "w": -12, "lb": -20}, {"m": "baskets", "c": "#7d8188"}, {"m": "tshirt", "c": "#e9e8e4", "t": "S", "l": -15, "w": -5}], "id": "mxxm850w0682", "det": [{"i": "t05_eclipse", "v": 11357, "t": 0.193, "a": 0}], "rouge": "#b3283a", "liner": 0.2, "cils": 0.4, "blush": 0.15}};
const nomOs=n=>n.replace(/[\[\]\.:\/]/g,'').replace(/\s/g,'_');
export async function construirePNJ(base, signaler=()=>{}) {
 const v='?v=25'; Po.regler(base,v);
 await Promise.all([C.charger(base,v),chargerImages(base,v)]);
 const modeles={};
 for(const [id,p] of Object.entries(liste)){
  try {
   await Promise.all([Po.preparer(p),Ti.preparer(p),Vt.preparer(p)]);
   const x=new Perso({leger:true,image:1024,v});
   x.forme(p);x.look(p);x.pose();
   // Conserver les vêtements, les matériaux et les proportions de l'atelier.
   for(const m of [...x.g.children])if(m.isSkinnedMesh&&(!m.visible||m.geometry.index?.count===0))x.g.remove(m);
   const clips={};
   for(const c of C.clips()){
    const a=C.clip(c.k,x.sq,x.ecart());a.name=c.k;
    for(const t of a.tracks){const i=t.name.lastIndexOf('.');t.name=nomOs(t.name.slice(0,i))+t.name.slice(i);}
    clips[c.k]=a;
   }
   x.g.traverse(o=>{o.name=nomOs(o.name);if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
   const os=new Set();x.g.traverse(o=>{if(o.isBone)os.add(o.name)});
   if(!['DEF-head','DEF-handR','DEF-handL','DEF-hips'].every(n=>os.has(n)))throw Error('Squelette incompatible');
   x.g.name='PNJ_'+id;
   modeles[id]={scene:x.g,clips,taille:p.taille/100,nom:p.nom,id:p.id};
   signaler(id,'pret');
  }catch(e){console.warn('PNJ '+id,e);signaler(id,'secours');}
 }
 return modeles;
}

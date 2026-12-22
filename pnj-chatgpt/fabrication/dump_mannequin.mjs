import {readFileSync,writeFileSync} from 'fs';
globalThis.fetch=async u=>{const b=readFileSync(u.split('?')[0]);return{ok:true,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}};
import * as B from '/home/claude/jeux/outils/pnj/src/corps.js';await B.charger('/home/claude/jeux/outils/pnj/donnees/');
const o={};for(const g of [0,1])o['p'+g]=[...B.modeler({genre:g,age:30,muscle:.45,poids:.5,taille:g?178:166,origine:[1,0,0],r:{},base:1})];
const q=B.triPeau();Object.assign(o,{T:[...q.T],rv:[...q.rv],uv:[...q.uv],nv:B.H.nv,JN:B.H.joints});writeFileSync('cmp/d.json',JSON.stringify(o));

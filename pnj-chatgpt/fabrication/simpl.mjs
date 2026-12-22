import fs from 'fs';import {MeshoptSimplifier as S} from '/home/claude/vue/node_modules/meshoptimizer/index.js';await S.ready;
const [,,f,but]=process.argv;const d=JSON.parse(fs.readFileSync(f));const P=new Float32Array(d.p),I=new Uint32Array(d.i);
let [r]=S.simplify(I,P,3,+but*3,.01,[]);if(r.length/3>but*1.3)[r]=S.simplify(I,P,3,+but*3,1,['Prune']);fs.writeFileSync(f+'.r',JSON.stringify([...r]));console.log(I.length/3,'->',r.length/3);

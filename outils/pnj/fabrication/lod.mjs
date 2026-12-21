import { MeshoptSimplifier as S } from '/home/claude/work/node_modules/meshoptimizer/meshopt_simplifier.js'; import fs from 'fs';
await S.ready; const d = JSON.parse(fs.readFileSync('/tmp/lod.json')), p = new Float32Array(d.p), uv = new Float32Array(d.uv), r = {};
for (const [k, [t, q]] of Object.entries(d.l)) { const I = new Uint32Array(t), n = Math.floor(I.length * q / 3) * 3, [o, e] = S.simplifyWithAttributes(I, p, 3, uv, 2, [.6, .6], null, n, .05, ['LockBorder']); r[k] = [...o]; console.log(k, I.length / 3, o.length / 3, e); }
fs.writeFileSync('/tmp/lod_r.json', JSON.stringify(r));

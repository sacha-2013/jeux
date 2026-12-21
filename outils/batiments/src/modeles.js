// Les modèles .glb de l'utilisateur : lecture, mise à la bonne taille, remplacement des pièces provisoires.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as stock from './stock.js';

export const mods = new Map(), remplace = new Map();
const chargeur = new GLTFLoader(); chargeur.setMeshoptDecoder(MeshoptDecoder);
const simple = (a, n) => { const r = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) r[i * n + j] = a.getComponent(i, j); return new THREE.BufferAttribute(r, n); };

export async function lireGlb(buf) { // → morceaux par matière, dans le repère d'origine
  let g; try { g = await chargeur.parseAsync(buf.slice(0), ''); } catch (e) { throw new Error(/draco/i.test(e.message) ? "Ce modèle est compressé (Draco). Télécharge-le sans compression." : "Ce fichier ne s'ouvre pas. Il faut un .glb (un seul fichier)."); }
  const M = new Map(); g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => {
    if (!o.isMesh) return; const mats = Array.isArray(o.material) ? o.material : [o.material]; let q = o.geometry; q = q.index ? q.toNonIndexed() : q.clone();
    const G = new THREE.BufferGeometry(); G.setAttribute('position', simple(q.attributes.position, 3)); if (q.attributes.normal) G.setAttribute('normal', simple(q.attributes.normal, 3)); else G.computeVertexNormals(); G.setAttribute('uv', q.attributes.uv ? simple(q.attributes.uv, 2) : new THREE.BufferAttribute(new Float32Array(G.attributes.position.count * 2), 2));
    if (q.attributes.color) { const c = q.attributes.color, r = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = c.getComponent(i, j); G.setAttribute('color', new THREE.BufferAttribute(r, 3)); }
    G.applyMatrix4(o.matrixWorld); if (o.matrixWorld.determinant() < 0) for (const a of Object.values(G.attributes)) for (let i = 0; i < a.count; i += 3) for (let j = 0; j < a.itemSize; j++) { const t = a.getComponent(i + 1, j); a.setComponent(i + 1, j, a.getComponent(i + 2, j)); a.setComponent(i + 2, j, t); }
    const m = mats[0], k = m.uuid + (G.attributes.color ? 'c' : ''); for (const t of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'aoMap', 'metalnessMap']) if (m[t]) m[t].userData.mimeType = m.transparent || m.alphaTest ? 'image/png' : 'image/jpeg'; if (!M.has(k)) M.set(k, { mat: m, l: [] }); M.get(k).l.push(G);
  });
  if (!M.size) throw new Error('Ce fichier ne contient aucun objet 3D.');
  const parts = [...M.values()].map(({ mat, l }) => ({ mat, geo: l.length > 1 ? mergeGeometries(l) : l[0] })); return { parts, tri: Math.round(parts.reduce((s, p) => s + p.geo.attributes.position.count / 3, 0)) };
}
export function boiteDe(parts, rot = 0) { const b = new THREE.Box3(), R = new THREE.Matrix4().makeRotationY(rot * Math.PI / 2); for (const p of parts) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox.clone().applyMatrix4(R)); } return b; }
// Une fenêtre se cale dans l'épaisseur du mur, un climatiseur contre le mur, une cheminée sur le toit
export function caler(brut, d) {
  const b = boiteDe(brut, d.rot), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), kx = d.l / (s.x || 1), ky = d.h / (s.y || 1), kz = d.p / (s.z || 1), z0 = d.trou ? -c.z * kz - .1 : d.sur === 'toit' || d.sur === 'dedans' ? -c.z * kz : -b.min.z * kz;
  const M = new THREE.Matrix4().makeTranslation(-c.x * kx, -b.min.y * ky, z0 + (d.av || 0)).multiply(new THREE.Matrix4().makeScale(kx, ky, kz)).multiply(new THREE.Matrix4().makeRotationY((d.rot || 0) * Math.PI / 2));
  return brut.map(p => { const g = p.geo.clone().applyMatrix4(M); return { mat: p.mat, geo: g }; });
}
export async function installer(d) { const { parts, tri } = await lireGlb(d.buf); d.tri = tri; const o = { ...d, brut: parts, parts: caler(parts, d), k: 'mod' + d.id }; mods.set(d.id, o); refaireListe(); return o; }
export function recaler(id) { const o = mods.get(id); o.parts.forEach(p => p.geo.dispose()); o.parts = caler(o.brut, o); refaireListe(); }
function refaireListe() { remplace.clear(); for (const m of mods.values()) if (m.remplace) remplace.set(m.remplace, m); }
export const aGarder = o => { const { brut, parts, k, ...d } = o; return d; };
export const garder = o => stock.mettre('mod', o.id, aGarder(o));
export async function jeter(id) { mods.delete(id); refaireListe(); await stock.oter('mod', id); }
export async function toutCharger() { let rates = 0; for (const d of (await stock.tous('mod')) || []) { try { await installer(d); } catch { rates++; } } return rates; }

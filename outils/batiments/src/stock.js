// Tout est gardé dans le navigateur (IndexedDB) : les bâtiments, les modèles .glb et les images.
let db = null; const mem = {};
const ouvrir = new Promise(ok => { try { const r = indexedDB.open('batiments', 1); r.onupgradeneeded = () => { for (const s of ['bat', 'mod', 'img', 'etat']) r.result.createObjectStore(s); }; r.onsuccess = () => { db = r.result; ok(); }; r.onerror = () => ok(); r.onblocked = () => ok(); } catch { ok(); } });
const tr = async (s, mode, f) => { await ouvrir; if (!db) return f(null); return new Promise((ok, non) => { try { const t = db.transaction(s, mode), q = f(t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => non(t.error); } catch (e) { non(e); } }); };
const m = s => mem[s] || (mem[s] = new Map());
export const lire = (s, k) => tr(s, 'readonly', o => o ? o.get(k) : m(s).get(k));
export const mettre = (s, k, v) => tr(s, 'readwrite', o => o ? o.put(v, k) : void m(s).set(k, v));
export const oter = (s, k) => tr(s, 'readwrite', o => o ? o.delete(k) : void m(s).delete(k));
export const tous = s => tr(s, 'readonly', o => o ? o.getAll() : [...m(s).values()]);

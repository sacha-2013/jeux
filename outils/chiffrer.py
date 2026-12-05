#!/usr/bin/env python3
"""Ferme un jeu à clé (29/11) : le jeu lisible devient un fichier CHIFFRÉ (jeu.bin) + une petite porte (index.html)
qui demande le code. Sans le code, personne ne peut ni jouer ni lire le code du jeu, même en fouillant le dépôt GitHub.

  python3 outils/chiffrer.py  SOURCE.html  DOSSIER/  "Titre du jeu"  LE_CODE
  python3 outils/chiffrer.py  --verif  commun/verif/DOSSIER.bin  LE_CODE   (pour que le code de ce jeu ouvre aussi l'accueil)

⚠ Ne JAMAIS mettre le jeu lisible (SOURCE.html) ni le code dans le dépôt : seulement jeu.bin et la porte.
Chiffrement : AES-GCM 256 bits, clé tirée du code par PBKDF2-SHA256 (mêmes réglages que la porte, dans le navigateur).
"""
import os, sys, html
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

ITER = 150000

def chiffrer(donnees: bytes, code: str) -> bytes:
    sel, iv = os.urandom(16), os.urandom(12)
    cle = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=sel, iterations=ITER).derive(code.encode())
    return sel + iv + AESGCM(cle).encrypt(iv, donnees, None)

PORTE = r"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#14101a">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>🔒 __TITRE__</title>
__MANIFESTE__<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#14101a;color:#f5eee4;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.p{background:#211a29;border:1px solid #3b3046;border-radius:20px;padding:26px 24px;width:min(360px,90vw);text-align:center}
h1{margin:0 0 6px;font-size:24px}p{color:#b8aec4;margin:0 0 16px}
input{width:100%;box-sizing:border-box;font-size:18px;padding:12px;border-radius:12px;border:2px solid #3b3046;background:#14101a;color:#fff;text-align:center}
button{margin-top:12px;width:100%;min-height:48px;border:0;border-radius:12px;background:#f2c45a;color:#1a1208;font-weight:800;font-size:17px;cursor:pointer}
#msg{min-height:22px;margin-top:10px;color:#b8aec4}#msg.non{color:#ff7a66}
/* (05/12) l'écran de chargement (le jeu est gros : on voit qu'il arrive) */
#chargement{position:fixed;inset:0;z-index:9;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(circle at 50% 38%,#3a0d12,#14101a 60%,#08060a)}
#chargement.on{display:flex}
#chargement .lune{width:min(34vw,150px);height:min(34vw,150px);border-radius:50%;background:radial-gradient(circle at 40% 38%,#ff7a5a,#c0101a 60%,#5a0508);box-shadow:0 0 60px 10px #ff2a1a88;animation:pulse 2.4s ease-in-out infinite}
@keyframes pulse{50%{box-shadow:0 0 90px 22px #ff2a1aaa;transform:scale(1.04)}}
#chargement h2{margin:0;font-size:min(9vw,40px);letter-spacing:3px;text-shadow:0 0 20px #ff2a1a}
#chargement .barre{width:min(70vw,340px);height:12px;border-radius:8px;background:#ffffff18;overflow:hidden;border:1px solid #ffffff22}
#chargement .barre i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c0101a,#ff7a2a,#ffd36a);transition:width .2s}
#chargement small{color:#b8aec4}
</style>
</head>
<body>
<form class="p" id="porte">
 <h1>🔒 __TITRE__</h1>
 <p>Entre le code pour jouer.</p>
 <input id="code" type="password" autocomplete="current-password" placeholder="Le code" autofocus>
 <button>Entrer</button>
 <div id="msg"></div>
</form>
<div id="chargement"><div class="lune"></div><h2>__TITRE__</h2><div class="barre"><i id="ch-barre"></i></div><small id="ch-txt">Chargement…</small></div>
<script>
// La porte : le jeu est CHIFFRÉ dans jeu.bin. Avec le bon code, il s'ouvre ici même (le code de CE jeu est gardé sur cet appareil).
 // (29/11, sa demande) chaque jeu a SON code.
(function () {
 var ITER = __ITER__, octets = null, msg = document.getElementById('msg'), GARDE = 'code:' + location.pathname.replace(/index\.html$/, '');
 function dire(t, non) { msg.textContent = t; msg.className = non ? 'non' : ''; }
 async function ouvrir(code, auto) {
  try {
   var ch = document.getElementById('chargement'), barre = function (k, t) { document.getElementById('ch-barre').style.width = Math.round(k * 100) + '%'; if (t) document.getElementById('ch-txt').textContent = t; };
   ch.classList.add('on');
   if (!octets) { dire('Chargement du jeu…'); barre(0.02, 'Chargement du jeu… 0 %'); var r = await fetch('jeu.bin', { cache: 'no-cache' }); if (!r.ok) throw 'reseau';
    var total = +r.headers.get('content-length') || __TAILLE__, lu = 0, morceaux = [];
    if (r.body && r.body.getReader) { var lec = r.body.getReader(); for (;;) { var m = await lec.read(); if (m.done) break; morceaux.push(m.value); lu += m.value.length; var k = Math.min(1, lu / total); barre(k * 0.7, 'Chargement du jeu… ' + Math.round(k * 100) + ' %'); }
     octets = new Uint8Array(lu); var o = 0; for (var q = 0; q < morceaux.length; q++) { octets.set(morceaux[q], o); o += morceaux[q].length; } }
    else octets = new Uint8Array(await r.arrayBuffer()); }
   dire('Ouverture…'); barre(0.75, 'Ouverture…');
   var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
   var cle = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: octets.slice(0, 16), iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
   var page = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: octets.slice(16, 28) }, cle, octets.slice(28)));
   try { localStorage.setItem(GARDE, code); } catch (e) {}
   try { sessionStorage.setItem('chargement', '0.8'); } catch (e) {} // le jeu continue la même barre
   document.open(); document.write(page); document.close();
  } catch (e) {
   document.getElementById('chargement').classList.remove('on');
   if (e === 'reseau') dire('Le jeu ne se charge pas. Vérifie Internet et recharge la page.', true);
   else if (!auto) dire('Mauvais code', true);
   else dire('');
  }
 }
 document.getElementById('porte').onsubmit = function (e) { e.preventDefault(); ouvrir(document.getElementById('code').value.trim(), false); };
 var garde = null; try { garde = localStorage.getItem(GARDE); } catch (e) {}
 if (garde) ouvrir(garde, true);
})();
</script>
</body>
</html>
"""

if __name__ == "__main__":
    if sys.argv[1] == "--verif":  # (un petit fichier par jeu : le code d'UN jeu ouvre l'accueil)
        open(sys.argv[2], "wb").write(chiffrer(b"ok", sys.argv[3]))
        print("verif ->", sys.argv[2])
        sys.exit(0)
    source, dossier, titre, code = sys.argv[1:5]
    os.makedirs(dossier, exist_ok=True)
    open(os.path.join(dossier, "jeu.bin"), "wb").write(chiffrer(open(source, "rb").read(), code))
    open(os.path.join(dossier, "index.html"), "w", encoding="utf-8").write(PORTE.replace("__TITRE__", html.escape(titre)).replace("__ITER__", str(ITER)).replace("__TAILLE__", str(os.path.getsize(os.path.join(dossier, "jeu.bin")))).replace("__MANIFESTE__", '<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="icone-192.png">\n' if os.path.exists(os.path.join(dossier, "manifest.json")) else ""))
    print(dossier, "->", os.path.getsize(os.path.join(dossier, "jeu.bin")), "octets chiffrés")

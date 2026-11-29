# Nos petits jeux — notes pour Claude

Site publié avec GitHub Pages (branche `main`, dossier racine) : https://sacha-2013.github.io/jeux/

## Publier une nouvelle version
1. Modifier les fichiers, tester (deux pages qui jouent ensemble).
2. Commit, puis `git push` sur `main`.
3. GitHub Pages met le site à jour tout seul en environ 1 minute. Le lien ne change pas : on recharge simplement la page.

## Organisation
- `index.html` : l'accueil « Nos petits jeux ». Pour ajouter un jeu, ajouter une ligne dans la liste `JEUX` du script.
- `commun/multijoueur.js` : le système multijoueur partagé par tous les jeux (PeerJS pour se trouver avec un code, puis WebRTC ; l'hôte relaie l'état de chacun, 10 joueurs max). Même API dans tous les jeux : `creerPartie`, `rejoindrePartie`, `monEtat`, `etatLisse`, `envoyer` / `quand`, `quandJoueurs`, `quandFin`, `estHote`, `ping`, `quitter`.
- Un dossier par jeu. `samourais/` : le jeu de combat de samouraïs en 3D (three.js depuis jsdelivr), avec un lobby.
- `.nojekyll` : à garder, pour que GitHub Pages serve les fichiers tels quels.

## Règles
- Les jeux doivent marcher sans compte, sur ordinateur et téléphone, et rester fluides.
- Écrire en français (textes du jeu, commentaires, messages de commit).

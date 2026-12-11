# Nos petits jeux — notes pour Claude

Site publié avec GitHub Pages (branche `main`, dossier racine) : https://sacha-2013.github.io/jeux/

## Publier une nouvelle version
1. Modifier les fichiers, tester (deux pages qui jouent ensemble).
2. Commit, puis `git push` sur `main`.
3. GitHub Pages met le site à jour tout seul en environ 1 minute. Le lien ne change pas : on recharge simplement la page.

## Organisation
- `index.html` : l'accueil « Nos petits jeux ». Pour ajouter un jeu, ajouter une ligne dans la liste `JEUX` du script.
- `commun/multijoueur.js` : le système multijoueur partagé par tous les jeux (PeerJS pour se trouver avec un code, puis WebRTC ; l'hôte relaie l'état de chacun, 10 joueurs max). Même API dans tous les jeux : `creerPartie`, `rejoindrePartie`, `monEtat`, `etatLisse`, `envoyer` / `quand`, `quandJoueurs`, `quandFin`, `estHote`, `ping`, `quitter`.
- Un dossier par jeu. `samourais/` : le jeu de combat de samouraïs en 3D (un Oni géant contre les samouraïs), chiffré.
- `.nojekyll` : à garder, pour que GitHub Pages serve les fichiers tels quels.

## Règles
- Les jeux doivent marcher sans compte, sur ordinateur et téléphone, et rester fluides.
  À la place d'un compte (sa décision du 04/12) : un CODE DE SAUVEGARDE dans les Réglages (la progression compressée en un code à copier/coller, sans serveur ni e-mail).
- Écrire en français (textes du jeu, commentaires, messages de commit).

## ⚠ Le code des jeux ne doit pas être lisible (sa demande, 29/11)
- Le dépôt est PUBLIC : n'importe qui peut lire ce qui est dedans. Donc on n'y met JAMAIS un jeu lisible, seulement des jeux CHIFFRÉS.
- Un jeu chiffré = un dossier avec `index.html` (la porte qui demande le code) + `jeu.bin` (le jeu chiffré, AES-GCM).
  On le fabrique avec `python3 outils/chiffrer.py SOURCE.html DOSSIER/ "Titre" LE_CODE` (le jeu doit tenir en UN fichier HTML).
- CHAQUE JEU A SON PROPRE CODE (sa demande). Le code de n'importe quel jeu ouvre l'accueil : pour chaque jeu chiffré, faire
  `python3 outils/chiffrer.py --verif commun/verif/DOSSIER.bin LE_CODE` et ajouter DOSSIER dans la liste VERIF de index.html.
- LES CODES ne sont écrits NULLE PART dans le dépôt (ni dans un fichier, ni dans un commit). Il les donne lui-même à ses amis.
  Chaque code est gardé sur l'appareil après la 1re fois.
- Les sources lisibles restent hors du dépôt (chez Claude). Avant de chiffrer, BROUILLER le code (sa demande : oui).
- `samourais/` est chiffré depuis le 29/11 (porte + jeu.bin ; three.js, images, police et modèles 3D sont dans le fichier).
  Ses SOURCES LISIBLES ne sont PAS dans le dépôt : Emmanuel a le zip « Samourais_sources.zip » (avec un LISEZ-MOI qui explique
  comment refaire le fichier unique avec esbuild + outils/assembler.py, puis le chiffrer). Pour modifier Samouraïs dans une
  nouvelle session : lui demander de renvoyer ce zip.
- Jamais de prénom, d'âge ou d'e-mail sur le site.


## Jeu d'horreur (`horreur/`, depuis le 05/12)
- Sa décision (05/12) : en ligne SANS code d'accès pour l'instant (pas chiffré), mais le code est BROUILLÉ (javascript-obfuscator).
- Sources lisibles hors du dépôt : zip « Horreur_sources.zip » (src/ en modules JS + build.sh). Pour y revenir : lui demander ce zip.
- Histoire (06/12) : l'équipage avait découvert le parasite (il vit dans l'Ysalium, qui flotte dans l'atmosphère de Kessar-38). Un membre déjà touché s'est libéré et a fait plonger le vaisseau dans cette atmosphère. Il n'y avait qu'UNE capsule qui protège de l'air : l'équipage y a mis le joueur (le seul qui sait utiliser le Lien) le temps de sortir de la zone. La capsule s'est ouverte trop tôt (coupure) → amnésique, danger toujours là. Chaque mécanique doit avoir une explication logique dans le jeu.
- Mécaniques (06/12, à tester) : blessure ROUGE = membre inutilisable ; sas = checkpoint ; sphères de régénération (soignent tout, se rechargent) ; mort à 100 % d'infection ; prise de contrôle des mutants (F en vision, 8 s, empreinte, puis lien perdu) ; vue par les yeux = un œil (paupières, saccades), chaque mutant différent.
- Mécaniques ajoutées (06/12, à tester) : ouïe des mutants (bruit du joueur, murs étouffent ; alerte → enquête → poursuite → fouille → retour) ; attrapé = mort + screamer ; portes : à empreinte (le mutant contrôlé la referme avec SON empreinte), automatique (s'ouvre pour le joueur seulement, se referme seule), cassée (à faire avec la carte) ; prisons (mutant confiné si toutes les portes fermées) ; enveloppes de chair (seringue dans la plaie jaune = morte) ; porteurs ; IA du casque (voix provisoires espeak, sous-titres, file d'attente commune) ; équipement à ramasser au début (râtelier) ; escalators. Textes de l'IA PROVISOIRES (à lui faire valider).
- Mutants : les plus mutés VOIENT (la scientifique = boss de FIN, fabrique les enveloppes ; mutants porteurs lui rapportent des morceaux du vaisseau). Le sauteur (jambes énormes, ouïe extrême, saute très haut, ne passe pas dans les conduits) = un seul étage. Chaque boss d'étage : dur d'arriver jusqu'à lui, de viser et de tirer ; enfermement en plusieurs étapes jusqu'à la salle désignée par l'IA. Les mutants veulent toujours revenir à leur point de départ.
- PREMIER ÉTAGE construit (06/12, 3e version, src/niveaux/etage1.js + construire.js) : nœuds, grand hall 2 niveaux, conduits, passerelle couverte, serre. 4 mutants humains possédés (médecin=ramper, porteur, technicien/guetteur, COMMANDANT=boss de l'étage, grand saut). Sas bloqués tant que le mutant de la zone n'est pas enfermé (alternance exploration / emprisonnement). Enveloppes mobiles (ramassent du métal). IA des mutants DÉSACTIVÉE (REGLAGES.iaMutants=false, sa demande : tester les mécaniques). Contrôle = 15 s. Combinaison déjà portée au réveil. Lobby : bouton SALLE D'ESSAI (?essai). Modèles Quaternius CC0 (modeles_internet/). Données (sons, voix, modèles) dans src/donnees/ : ajoutées SANS brouillage.
- Histoire (corrections du 06/12) : l'équipage NE POUVAIT PAS savoir que la capsule s'ouvrirait trop tôt (sa note parle d'un réveil normal) ; c'est l'IA du casque qui le dit. L'IA du casque = une COPIE des pensées et souvenirs de la scientifique (elle te connaît, te tutoie ; même voix que la scientifique, rendue « numérique »).
- Vaisseau EN RUINE (06/12, src/ruine.js, automatique dans chaque salle) : le 1er étage est celui qui a le plus souffert (les porteurs l'ont pillé, invasion) → panneaux arrachés (tuyaux et câbles à nu), traces de sang/rouille/griffures/brûlures, flaques et traînées, débris, plaques du plafond qui pendent, câbles qui crachent des étincelles, petits meubles renversés, une lampe de secours rouge par salle. LAMPES : environ 40 % mortes, les autres grésillent ou sont « fatiguées » (sa demande : celles qui marchent sont en mauvais état). Une salle avec `intacte: true` n'est pas abîmée.
- Héros : MODÈLE PROVISOIRE Quaternius « Swat » (CC0, modeles_internet/Swat.glb) : tu vois ton corps sans tête ni bras (calque 1), les yeux des mutants le voient entier (calque 2). Le vrai modèle se fera à la fin.
- Sons (06/12) : il trouve la respiration et le fond sonore « pas ouf » → refaits par le code (formants + résonance du casque ; grondement brun, courant instable, fuite d'air, coque qui gémit). Mieux : de VRAIS enregistrements (sites de sons bloqués depuis ici → lui demander de les télécharger).
- Fluidité (06/12, SA PRIORITÉ) : boucle protégée (une erreur ne fige plus le jeu), bug des enveloppes sans chemin corrigé, pool de lumières sans déchets mémoire (5 lumières, 3 sur téléphone), décor fusionné PAR MORCEAUX de 12 m (src/morceaux.js : ce qui est derrière toi ou à plus de 42 m n'est pas dessiné, 2,5× moins de triangles), programmes de la carte graphique préparés au chargement (plus d'à-coup en allumant la lampe), perte du contexte graphique gérée, résolution adaptative moins nerveuse, écrans des portes lointaines non redessinés.
- Sons trouvés (06/12) : grincements de coque (CC0) et « quelque chose dans les conduits » (PeteBarry, CC BY 4.0 → crédit dans le lobby). Respiration : un enregistrement « respiration dans un respirateur » existe (freesound.org/s/830172, CC BY 4.0) mais je n'ai pas pu le télécharger d'ici.
- À FAIRE (sa demande, 06/12) : le joueur doit toujours comprendre ce qu'il doit faire pour avancer (l'IA du casque peut aider) ; les DIALOGUES DE L'IA seront revus AVEC LUI.
- ÉDITEUR DE NIVEAUX 3D (06/12, sa demande : EN 3D, le plus graphique possible) : src/editeur3d.js + src/editeur.html, fabriqué par ./build_editeur.sh → build/editeur_niveaux.html. Il utilise le VRAI moteur (construireNiveau ; oublierNiveau() vide tout avant de reconstruire). Il est dans la Boîte à outils (artifact « Boîte à outils », onglet 🗺 Éditeur de niveaux, fichier outils/editeur_niveaux.html). « Tester dans le jeu » = lien vers le jeu avec le niveau compressé dans l'adresse (#n=..., lu par main.js en ?test). « Envoyer à Claude » = code JSON à coller.
- Level design (06/12, sa décision) : SALLE PAR SALLE, en commençant par la salle du réveil (capsule) ; l'animation du réveil se fera avec le personnage final. Il veut BEAUCOUP d'assets de détails (c'est ce qui fait peur).
- SALLE DE LA CAPSULE faite en détail (06/12, à tester) : capsule du héros ouverte (forme capsule_heros) + vapeur froide, console + écran « RÉVEIL D'URGENCE », bureau + note, 2 lits médicaux (sang), chariot + 1re seringue, affaires de l'équipage, lampe torche par terre qui éclaire des griffures près de la porte, radio qui grésille, plafond (RoofTile), lampe de secours rouge. Ruine « légère » dans cette salle. Nouveaux objets : trace, vapeur, torche, radio, ecran ; meuble `renverse` ; lampe `morte`. ~55 modèles de détails Quaternius ajoutés (ECHELLES dans modeles.js), tous dans l'éditeur.
- MUSIQUE DE TENSION (06/12, sa demande) : faite par le code (son.js musiqueTension), elle monte quand un infecté se rapproche (même étage). Provisoire : il fait ou trouve lui-même les musiques.
- EN PAUSE depuis le 11/12 (sa décision : il veut faire un nouveau jeu). Fait juste avant : son sur iPhone (déblocage), viser au doigt (le même doigt bouge le viseur), en vision on bouge les YEUX du mutant, poussière plus discrète, salle de la capsule « juste secouée » (pas de sang : les mutants ne sont pas venus), les modèles sont téléchargés à la demande (horreur/modeles/, 347 modèles Quaternius CC0, catalogue/catalogue.json + vignettes).
- PAS FINI (à reprendre) : mini-carte qui se dévoile (sa demande) ; éditeur 3D v2 (galerie de 347 modèles avec aperçu, caméra qui tourne au clic gauche dans le vide + boutons, mise à jour auto du niveau) : marche en local mais la version BROUILLÉE plante (« reading 'some' ») → à corriger avant de la mettre en ligne (prévu : sacha-2013.github.io/jeux/horreur/editeur/, outil à part, lien depuis la Boîte) ; la Boîte a encore l'ancienne version. Le plan du 1er étage : lui expliquer le rôle de chaque salle, il trouve la carte trop petite, il veut la finir ; revoir les façons d'enfermer les mutants (il trouve ça assez dur).
- Ses idées du 06-07/12 (à appliquer) : un infecté doit FAIRE DU BRUIT (c'est ce qui met la pression) ; il doit tenir compte des portes ouvertes ; chaque infecté a un RÔLE (ce pour quoi il a évolué) et des capacités physiques différentes, qu'on sent quand on prend le contrôle de son cerveau ; la nanotechnologie profite du moment où l'infecté essaie de comprendre ce qui se passe pour entrer dans son cerveau et y trouver des INFOS.
- Idées à venir : plus de 3 étages, survivants cachés, chaque mutant a un rôle pour la reproduction du parasite (propositions envoyées) et une spécialité (porteur=force, technicien=machines : proposés, pas validés). Jeu facile au début (tutoriel), de plus en plus dur à chaque étage. Fenêtres = l'espace. Portes avec petites fenêtres.
- Carte : seulement le PREMIER ÉTAGE pour l'instant (habitation, où l'on se réveille). Chaque étage ≥ 20 min, bien rempli, rien de tout droit (pour esquiver), chaque salle a une utilité et une histoire, s'inspirer d'environnements existants. Il veut un ÉDITEUR DE NIVEAUX (à mettre dans sa Boîte à outils, utilisable par son ami). Assets d'internet + personnage provisoire pour les mutants (Quaternius Modular Scifi CC0 = .blend seulement sur GitHub).
- Carte : le 1er croquis (couloir + salles) NE LUI PLAÎT PAS. Il veut : au moins 1 h de jeu, salles sur plusieurs étages (réacteur très haut), escalators, vrai monde futuriste, salles logiques. Il a des idées (carte et mutants) : partir des siennes. src/carte.js = brouillon à refaire.
- Mouvements validés (05/12). Casque fait (06/12). Gantelet gauche fait (06/12). Lobby + touches modifiables (06/12). Se pencher RETIRÉ (les mutants ne voient pas, sauf les plus mutés). Tir (06/12) : ce qu'il voulait = un VISEUR JUSTE. La seringue part de la ligne du regard (centre de l'écran) et touche ce qui est sous le viseur ; elle GARDE la gravité (65 m/s, elle retombe de loin : sa précision). On la voit sortir du gantelet. Ensuite : le contrôle des mutants (les nanomachines se répandent dans le corps, pas de poison à part), puis perfectionner la vision. L'asset du héros se fera À LA FIN (sa décision du 06/12).

## État de Samouraïs (05/12)
- Le jeu est considéré comme TERMINÉ (sa décision) : plus d'hypercharge. Animations validées de l'Oni à ne plus toucher : Attente, Reçoit un coup, Dash, Main rouge, Bond.
- Pour y revenir : lui demander le zip « Samourais_sources.zip » (mis à jour le 05/12 au soir, avec les outils du squelette de l'Oni en T-pose).

## Publier
- Il veut que TOUT soit mis en ligne à chaque fois (29/11).

## Assassin (`assassin/`, depuis le 11/12)
- Nouveau jeu : on incarne une personne qui doit tuer tous les criminels de la ville (rue, mafias, prison en premier, marché noir plus tard), jeu long, farming, améliorations, plusieurs fins. Piliers : infiltration, combat, farming.
- v1 (11/12) = prototype des déplacements : ville de nuit générée (îlots, ruelles, voitures, lampadaires) + cour d'entraînement au centre. Perso PROVISOIRE : mannequin « Xbot » (exemples three.js, animations Mixamo idle/walk/run/sneak_pose). À remplacer par son samouraï (samourai.glb, il doit renvoyer Samourais_sources.zip ou le .glb).
- Mouvements : marche (X), course, sprint (endurance), saut avec élan, accroupi (C), glissade (C en sprint), escalade des rebords jusqu'à 2,35 m, enjambement des murets, réception (lourde au-delà de 4 m), inclinaisons, tête qui suit la caméra, pieds posés au sol. Vue 1re / 3e personne (V). Touches modifiables. Joystick + boutons au téléphone. Jauges bruit + endurance.
- Pas de code d'accès (comme horreur), code BROUILLÉ (javascript-obfuscator). Sources lisibles hors du dépôt (chez Claude : assassin_src/ ; à lui renvoyer en zip si besoin).

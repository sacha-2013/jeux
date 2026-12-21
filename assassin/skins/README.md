# Skins des criminels (21/12, Claude)
Les PNJ faits avec le créateur de PNJ, portés par les criminels d'Assassin. Rien d'autre ne change dans le jeu.

## Les ajouter à une autre version (ex. la V12.27 de ChatGPT)
`python3 appliquer_skins.py ENTREE.html SORTIE.html`
Le script s'arrête sans rien écrire si une ligne attendue a changé. Il n'a été testé que sur la V12.15.

## Ajouter un nouveau PNJ
1. Outil des PNJ : Exporter, « Léger », « Les gestes de base ».
2. `npm i meshoptimizer` puis `python3 skin_jeu.py MON_PNJ.glb ../modeles/criminel.glb skin_3.glb` (pip : pillow, numpy, scipy).
3. Relancer `appliquer_skins.py` sur une version SANS skins : tous les `skin_*.glb` sont pris.

## Règles
- Tous les criminels prennent un skin à tour de rôle ; `skin: 0` ou `skin: 1` dans sa fiche en choisit un.
- Ceux qui ont leur propre `couleur` (Le Représentant, Le Corbeau…) gardent l'ancien mannequin jusqu'à leur propre skin.
- 15 000 triangles de près, 3 000 à 4 000 de loin, une seule image de 1024.

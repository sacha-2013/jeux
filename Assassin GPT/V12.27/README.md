# ASSASSIN — V12.27, livraison à domicile

Mise à jour isolée pour ChatGPT et Claude. Aucun fichier du dossier `assassin/` n'est modifié.

## Appliquer et tester
Placer la base autonome `ASSASSIN_V12_26_Panier.html` (version validée, disponible dans les fichiers du projet) à côté des trois fichiers de ce dossier.
L'empreinte SHA-256 exacte de la base est `f4fc8e888846754040e40214114a704ff50e38a6ba544029f18084a1aa6b4abf`.
Exécuter :
```sh
python3 appliquer.py ASSASSIN_V12_26_Panier.html ASSASSIN_V12_27_Livraisons.html
node --check ASSASSIN_V12_27_Livraisons.js
node test_livraisons.cjs ASSASSIN_V12_26_Panier.html
```
Le script produit un nouveau HTML autonome et un fichier JS de vérification, sans écraser la base. Ouvrir le HTML dans un navigateur.

## Mécanique
Après les tâches de base d'un service réussi, si des paniers préparés sont en attente, une tournée jusqu'à trois commandes est prévue. Le vélo est prêté, le joueur charge les paniers, roule jusqu'à l'entrée de la Résidence des Tilleuls, remet les paniers puis ramène le vélo. Commandes non remises conservées dans la file. Les dommages du vélo entraînent des frais de réparation en argent fictif (2 €/point, dette si solde insuffisant). La paie de service est unique.

## Limites de cette étape
- L'entrée de la résidence est la seule adresse de remise pour l'instant, sans IA de destinataire.
- Vélo modélisé et roues animées, déplacement provisoire avec collision du monde ; animation spécifique du cycliste à ajouter.
- Livraison intégrée au service du premier magasin ; job autonome déclenché par téléphone et notifications de commandes en ligne à traiter ultérieurement.
- Travail du patron et promotions à traiter séparément (patron 60 ans, strict mais juste, apparence préparée par l'utilisateur).
- Tests automatisés réussis sur la logique ; pas de test visuel réel dans le navigateur.

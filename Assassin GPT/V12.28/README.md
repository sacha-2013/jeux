# ASSASSIN V12.28 — Suivi opérationnel du magasin
Suite de V12.27, sans modifier la version de Claude. Le bureau existant dispose maintenant d'un écran dynamique, sans scène séparée. Le suivi porte sur les quatre rayons, les quantités disponibles et les dates. Les rapports sont conservés dans le bilan du service, sans modifier les stocks. Un entraînement (sans paie ni conséquences) est accessible après l'essai. Le service rémunéré est provisoirement dans le menu du gérant lorsque aucune réception n'attend ; les promotions définiront ultérieurement les droits. Les rapports sont calculés sur l'état réel du stock ; seuil provisoire de six unités par référence. Pas de simulation de vidéosurveillance : le poste est consacré à la gestion des rayons. Les futurs employés pourront exploiter les signalements ; ils ne sont pas encore implémentés.

## Construire
`python appliquer.py ASSASSIN_V12_27_Livraisons.html ASSASSIN_V12_28_Suivi.html`
`node --check ASSASSIN_V12_28_Suivi.js`
`node test_suivi.cjs`

Le fichier HTML compilé est fourni séparément ; le dépôt conserve le patch reproductible et le test.

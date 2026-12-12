# Présentation orale : Hiwar · حوار (5 minutes)

## Script de démonstration

| Temps | Action | À dire |
|---|---|---|
| 0:00 | Accueil | « Hiwar, la place tunisienne du débat : Debate, don't fight. Sans compte, toutes générations, toutes régions. » |
| 0:30 | Basculer le thème sombre, survoler les boutons | « Palette Sidi Bou Saïd en jetons OKLCH à deux niveaux ; effet magnétique coupé sur mobile et sous reduced-motion. » |
| 0:50 | Débats : onglet Divided, filtre Éducation | « Formulaire GET qui marche sans JS ; avec JS, la couche de données trie par tendance, division ou activité. » |
| 1:20 | Ouvrir « bac 25 % », prendre position | « Position anonyme, jauge, courbe sur 14 jours et répartition par génération. » |
| 1:50 | Publier un argument, réfuter, « Changed my mind » | « Ici, changer d'avis est une force : la position bascule et l'auteur est crédité. » |
| 2:30 | Signaler un argument | « Le contenu signalé est masqué en attendant la modération ; la couche de données vérifie les mots interdits, les longueurs et les limites. » |
| 3:00 | Fenêtre privée : Modération, code `HIWAR-MOD-2026`, restaurer, épingler | « Rôle modérateur testable, journal public : la modération est transparente. » |
| 3:40 | Profil : génération + gouvernorat ; Observatoire | « Données facultatives et anonymes : fossé générationnel, côte et intérieur, arguments qui convainquent. Export CSV/JSON. » |
| 4:20 | Replier / déplier les aides IA | « L'IA reste en arrière-plan, sur l'appareil ; ce sont les humains qui débattent. » |
| 4:40 | Conclusion | « HTML, CSS, JS natifs, aucun framework ni backend, WCAG 2.2 AA, 0 erreur html-validate. » |

## Questions probables

- **Sans backend, où sont les données ?** Le contenu de départ est dans `data/motions.json` (et dans le HTML) ; les contributions sont enregistrées dans `localStorage` par `js/api.js`.
- **Sans compte, comment fonctionne l'identité ?** `js/identity.js` crée un identifiant et un pseudonyme aléatoires gardés dans le navigateur.
- **Pourquoi pas de framework ?** Exigence du cours ; les modules ES et `fetch()` suffisent.
- **Comment est calculée la tendance ?** Activité des 48 dernières heures (arguments × 3 + changements de position) atténuée par l'âge du débat.
- **« Divisé » ?** 1 − |Pour − Contre| / total : 1 = égalité parfaite.
- **Contraintes tunisiennes ?** Anonymat, lignes rouges (personnes, régionalisme, religion, diffamation), multilinguisme avec `dir="auto"`, mode économie de données.
- **Pourquoi l'IA est-elle repliée ?** Pour que la plateforme reste humaine ; elle aide, elle ne juge jamais les débats publics.
- **Et pour une vraie mise en ligne ?** Il faudrait un serveur ; `js/api.js` est la seule couche à remplacer, les pages ne changeraient pas.
- **Ce que vous avez fait vous-même ?** Voir `rapport_ia.md`, sections « Validation par l'auteur ».

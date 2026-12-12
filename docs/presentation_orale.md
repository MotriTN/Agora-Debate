# Présentation orale : Hiwar · حوار (5 minutes)

## Script de démonstration

| Temps | Action | À dire |
|---|---|---|
| 0:00 | Accueil | « Hiwar, la place tunisienne du débat : Debate, don't fight. Sans compte, toutes générations, toutes régions. » |
| 0:30 | Basculer le thème sombre, survoler les boutons | « Palette Sidi Bou Saïd en jetons OKLCH à deux niveaux ; effet magnétique coupé sur mobile et sous reduced-motion. » |
| 0:50 | Débats : onglet Divided, filtre Éducation | « Formulaire GET qui marche sans JS ; avec JS, le serveur trie par tendance, division ou activité. » |
| 1:20 | Ouvrir « bac 25 % », prendre position | « Position anonyme, jauge, courbe sur 14 jours et répartition par génération. » |
| 1:50 | Publier un argument, réfuter, « Changed my mind » | « Ici, changer d'avis est une force : la position bascule et l'auteur est crédité. » |
| 2:30 | Signaler un argument | « Trois signalements le masquent ; tout passe par des fonctions SQL qui vérifient l'identité, les mots interdits et les limites. » |
| 3:00 | Fenêtre privée : Modération, code `HIWAR-MOD-2026`, restaurer, épingler | « Rôle modérateur testable, journal public : la modération est transparente. » |
| 3:40 | Profil : génération + gouvernorat ; Observatoire | « Données facultatives et anonymes : fossé générationnel, côte et intérieur, arguments qui convainquent. Export CSV/JSON. » |
| 4:20 | Replier / déplier les aides IA | « L'IA reste en arrière-plan, sur l'appareil ; ce sont les humains qui débattent. » |
| 4:40 | Conclusion | « HTML, CSS, JS natifs, base Supabase sécurisée, WCAG 2.2 AA, 0 erreur html-validate. » |

## Questions probables

- **Sans compte, comment éviter l'usurpation ?** Chaque appareil a un secret ; la base ne garde que son empreinte SHA-256 et la vérifie à chaque écriture.
- **La clé Supabase est publique ?** Oui, c'est prévu : le rôle public n'a aucun droit sur les tables, seulement sur les vues et les fonctions contrôlées (RLS).
- **Pourquoi pas de framework ?** Exigence du cours ; `fetch()` suffit pour l'API REST.
- **Comment est calculée la tendance ?** Activité des 48 dernières heures (arguments × 3 + changements de position) atténuée par l'âge du débat.
- **« Divisé » ?** 1 − |Pour − Contre| / total : 1 = égalité parfaite.
- **Contraintes tunisiennes ?** Anonymat, lignes rouges (personnes, régionalisme, religion, diffamation), multilinguisme avec `dir="auto"`, mode économie de données.
- **Pourquoi l'IA est-elle repliée ?** Pour que la plateforme reste humaine ; elle aide, elle ne juge jamais les débats publics.
- **Mode démo ?** Sans clés, la même interface fonctionne dans `localStorage` (`js/api.js`).
- **Ce que vous avez fait vous-même ?** Voir `rapport_ia.md`, sections « Validation par l'auteur ».

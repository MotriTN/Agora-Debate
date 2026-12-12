# Journal de développement : Hiwar · حوار

Session unique avec Claude Code, du **11 décembre 2026 (23 h 44)** au **12 décembre 2026 (≈ 02 h 15)**, heure de Tunis.

## Étapes

| Heure | Étape | PR | Contenu |
|---|---|---|---|
| 23:44 | Lancement | — | Lecture du cadrage, dépôt initialisé |
| 23:46 | Cahier des charges | #1 | Cahier, zoning SVG |
| 23:50 | Fondations | #2 | Jetons, couches CSS, polices, icônes, images |
| 23:57 | Composants | #3 | Composants CSS, menu, thème |
| 23:59 | Pages | #4 | 7 pages sans JS |
| 00:01 | JavaScript | #5 | Rendu JSON, filtres, vote, formulaire |
| 00:02 | IA embarquée | #6 | 8 modules IA avec replis |
| 00:03 | Extras | #7 | View Transitions, animations, PWA |
| 00:05 | Qualité | #8 | html-validate, contrastes, tests sans JS |
| 00:08 | Rapports | #9 | Captures, rapports, README (V1 Agora) |
| 00:58–01:30 | V2 réseau social | — | Couche de données, rôle modérateur, observatoire, version anglaise (un backend Supabase a été prototypé et testé sur PostgreSQL 16) |
| 01:35–01:47 | V3 Hiwar | — | Identité tunisienne, générations et régions, lignes rouges, effet magnétique |
| 02:03 | Publication | #10 #11 #12 | Backend, Hiwar, README et captures |
| 02:10 | Livrables | #13 | Slogan compréhensible, docs complétées, maquettes des nouvelles pages |
| 02:25 | Conformité | #14 | Relecture de l'énoncé : suppression du backend Supabase (contrainte « aucun backend »), données locales uniquement, livrables PDF dans `livrables/` |

## Décisions et incidents

- **API GitHub** : PR créées et fusionnées via l'API REST (GraphQL refusé dans l'environnement) ; suppression des branches distantes refusée, elles restent sur le dépôt ; activation de GitHub Pages refusée (à faire par l'auteur).
- **Polices** : woff2 récupérés via npm (`@fontsource-variable`), licences OFL incluses.
- **Contraste** : nuances ajustées à chaque palette ; vérification par script.
- **Bugs corrigés** : attribut `hidden` écrasé par les composants (règle dans la couche utilities) ; débordement horizontal des grilles (`min-inline-size: 0`) ; boutons IA étirés en cercles ; NULL dans l'historique des positions (SQL).
- **Changements de direction demandés par l'auteur** : réseau social en ligne sans compte, rôle modérateur testable, version anglaise, puis plateforme tunisienne avec IA discrète.
- **Slogan** : la forme latinisée de la Derja a été remplacée par l'anglais + l'arabe.
- **Conformité** : l'énoncé interdit tout backend ; le prototype Supabase (V2) a été retiré du rendu. Il reste visible dans l'historique Git (PR #10) comme piste d'évolution.

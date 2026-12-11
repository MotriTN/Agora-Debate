# Présentation orale : Agora (5 minutes)

## Script de démonstration

| Temps | Action | À dire |
|---|---|---|
| 0:00 | Accueil, thème clair | « Agora : débattre mieux, pas plus fort. Public : 16–25 ans, clubs de débat. Toute l'IA tourne sur l'appareil : pas de serveur, pas de clé, aucune donnée envoyée. » |
| 0:40 | Basculer le thème sombre | « Deux niveaux de tokens : primitives OKLCH puis rôles sémantiques. Le thème sombre ne remappe que les rôles. Contraste vérifié par script : toutes les paires ≥ 4,5:1. » |
| 1:10 | Motions : filtrer « Éducation », taper « notes » | « Formulaire GET qui marche sans JS ; avec JS, filtrage instantané, URL partageable, compteur annoncé aux lecteurs d'écran. Container query sur la carte. » |
| 1:50 | Ouvrir une motion (View Transition) | « Transition entre documents : le titre de la carte devient le h1. Pour et Contre : icône + libellé, jamais la couleur seule. » |
| 2:20 | Voter, cliquer « Résumer », Stop | « Summarizer en points clés, flux dans une région aria-live, bouton Stop par AbortController, mention IA, session détruite. Sans IA : synthèse écrite à la main. » |
| 3:00 | Arène : une manche | « LanguageModel avec initialPrompts, promptStreaming, 3 manches ; le juge renvoie un JSON contraint par schéma, affiché dans un dialog. » |
| 3:40 | Proposer : envoyer vide, puis coach | « aria-invalid, aria-describedby, focus sur le premier champ en erreur. Coach : ton + sophismes, l'utilisateur accepte ou ignore. » |
| 4:20 | Désactiver JS / mode hors ligne | « Tout reste lisible sans JS ; service worker : coquille cache-first, JSON network-first, page hors ligne. » |
| 4:45 | Conclusion | « HTML, CSS, JS natifs, WCAG 2.2 AA, 0 erreur html-validate, IA locale avec replis. » |

## Questions probables par module

- **tokens.css** : pourquoi OKLCH ? Teintes perceptuellement régulières, facile d'assombrir sans changer la teinte. Pourquoi deux niveaux ? Le thème sombre change 20 variables au lieu de chaque composant.
- **main.css / @layer** : que se passe-t-il en cas de conflit ? La couche déclarée plus tard gagne, quelle que soit la spécificité ; d'où `prefers-reduced-motion` et `[hidden]` dans utilities, sans `!important`.
- **motion-card.css** : différence media query / container query ? La carte réagit à sa propre largeur (28rem), pas à l'écran.
- **menu.js** : comment le menu reste accessible ? `aria-expanded`, Échap, retour du focus, clic extérieur ; sans JS la liste reste visible.
- **theme.js** : pourquoi un script inline dans le head ? Appliquer le thème avant l'affichage, sans flash.
- **filters.js** : pourquoi un formulaire GET ? Fonctionne sans JS ; JS lit les mêmes paramètres.
- **form.js** : pourquoi `novalidate` ? Garder les contraintes natives mais afficher nos messages en français reliés par `aria-describedby`.
- **render.js** : que se passe-t-il si le fetch échoue ? Le HTML statique reste affiché.
- **ai-core.js** : `availability()` renvoie quoi ? `available`, `downloadable`, `downloading` ou `unavailable` ; les boutons n'apparaissent que hors `unavailable`. Pourquoi créer la session au clic ? Le téléchargement du modèle exige une action de l'utilisateur.
- **judge.js** : à quoi sert `responseConstraint` ? Forcer un JSON conforme au schéma, lisible par `JSON.parse`.
- **translate.js** : pourquoi `dir="rtl"` ? L'arabe se lit de droite à gauche ; `lang="ar"` choisit aussi la bonne police et la prononciation des lecteurs d'écran.
- **sw.js** : pourquoi deux stratégies ? Fichiers statiques stables = cache d'abord ; données = réseau d'abord pour rester à jour.
- **IA de développement** : qu'avez-vous fait vous-même ? Voir `rapport_ia.md`, sections « Validation par l'auteur ».

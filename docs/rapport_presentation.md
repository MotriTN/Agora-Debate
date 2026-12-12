# Rapport de présentation : Hiwar · حوار

Captures réalisées avec Playwright (Chromium headless) via `tools/capture.py` : mobile 390 px et desktop 1440 px, thèmes clair et sombre, données locales, animations réduites.

## Accueil (index.html)

Sur mobile, la navigation est une barre d'onglets en bas de l'écran (Accueil, Débats, Lancer un débat, Observatoire, Plus) ; le bouton « Plus » ouvre un menu accessible (aria-expanded, Échap, retour du focus). Hero avec la porte de Sidi Bou Saïd et le slogan « Debate, don't fight · نتناقشو، ما نتخاصموش », bandeau des voix (avatars), débats en tendance, « Happening now » (derniers arguments), débats les plus divisés, encart Observatoire, thèmes illustrés, 3 étapes, salle d'entraînement, promesse (sans compte, modération publique, données ouvertes, léger en données).

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Accueil (index.html) mobile clair](captures/home-mobile-light.jpg) | ![Accueil (index.html) mobile sombre](captures/home-mobile-dark.jpg) |
| Desktop | ![Accueil (index.html) desktop clair](captures/home-desktop-light.jpg) | ![Accueil (index.html) desktop sombre](captures/home-desktop-dark.jpg) |

## Débats (debats.html)

Onglets Trending / New / Divided / Active, filtres thème + recherche (formulaire GET sans JS, filtrage par la couche de données avec JS, URL synchronisée), popover de filtres sur mobile, grille de cartes avec container query, badges « Featured » et « Sensitive ».

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Débats (debats.html) mobile clair](captures/debates-mobile-light.jpg) | ![Débats (debats.html) mobile sombre](captures/debates-mobile-dark.jpg) |
| Desktop | ![Débats (debats.html) desktop clair](captures/debates-desktop-light.jpg) | ![Débats (debats.html) desktop sombre](captures/debates-desktop-dark.jpg) |

## Débat (debat.html?id=)

Position Pour/Contre anonyme avec jauge et courbe sur 14 jours, note « sujet sensible », contexte + synthèse des modérateurs, répartition par génération, colonnes Pour/Contre triées par force (votes + 3 × changements d'avis), réfutations imbriquées, actions Convincing / Changed my mind / Rebut / Report / Delete, composer, aides IA repliées, outils modérateur, dialogs de signalement et de synthèse.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Débat (debat.html?id=) mobile clair](captures/debate-mobile-light.jpg) | ![Débat (debat.html?id=) mobile sombre](captures/debate-mobile-dark.jpg) |
| Desktop | ![Débat (debat.html?id=) desktop clair](captures/debate-desktop-light.jpg) | ![Débat (debat.html?id=) desktop sombre](captures/debate-desktop-dark.jpg) |

## Salle d'entraînement (arene.html)

Entraînement privé en 3 manches contre un partenaire IA local, fiche du juge dans un dialog, historique local ; match de démonstration écrit à la main sans IA.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Salle d'entraînement (arene.html) mobile clair](captures/arena-mobile-light.jpg) | ![Salle d'entraînement (arene.html) mobile sombre](captures/arena-mobile-dark.jpg) |
| Desktop | ![Salle d'entraînement (arene.html) desktop clair](captures/arena-desktop-light.jpg) | ![Salle d'entraînement (arene.html) desktop sombre](captures/arena-desktop-dark.jpg) |

## Lancer un débat (proposer.html)

Formulaire en deux fieldsets (motion + premier argument), validation accessible, case « sujet sensible », consentement à la charte, lignes rouges, coach IA facultatif.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Lancer un débat (proposer.html) mobile clair](captures/start-mobile-light.jpg) | ![Lancer un débat (proposer.html) mobile sombre](captures/start-mobile-dark.jpg) |
| Desktop | ![Lancer un débat (proposer.html) desktop clair](captures/start-desktop-light.jpg) | ![Lancer un débat (proposer.html) desktop sombre](captures/start-desktop-dark.jpg) |

## Profil (profil.html)

Profil pseudonyme : avatar, badges (modérateur, génération, gouvernorat), statistiques, édition (pseudo, bio, génération et gouvernorat facultatifs), arguments, classement.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Profil (profil.html) mobile clair](captures/profile-mobile-light.jpg) | ![Profil (profil.html) mobile sombre](captures/profile-mobile-dark.jpg) |
| Desktop | ![Profil (profil.html) desktop clair](captures/profile-desktop-light.jpg) | ![Profil (profil.html) desktop sombre](captures/profile-desktop-dark.jpg) |

## Observatoire (observatoire.html)

Chiffres clés, opinion par thème, où l'on change d'avis, fossé générationnel (Gen Z vs 42+), arguments les plus convaincants, export CSV/JSON.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Observatoire (observatoire.html) mobile clair](captures/observatory-mobile-light.jpg) | ![Observatoire (observatoire.html) mobile sombre](captures/observatory-mobile-dark.jpg) |
| Desktop | ![Observatoire (observatoire.html) desktop clair](captures/observatory-desktop-light.jpg) | ![Observatoire (observatoire.html) desktop sombre](captures/observatory-desktop-dark.jpg) |

## Modération (moderation.html)

Code modérateur, file de signalements avec motifs et actions (masquer, restaurer, ignorer, bloquer), journal public de modération, règles.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Modération (moderation.html) mobile clair](captures/moderation-mobile-light.jpg) | ![Modération (moderation.html) mobile sombre](captures/moderation-mobile-dark.jpg) |
| Desktop | ![Modération (moderation.html) desktop clair](captures/moderation-desktop-light.jpg) | ![Modération (moderation.html) desktop sombre](captures/moderation-desktop-dark.jpg) |

## À propos (a-propos.html)

Charte et lignes rouges, « Built for Tunisia » (langues, générations, régions, sécurité, données), fonctionnement, IA en arrière-plan, confidentialité, compatibilité, FAQ, accessibilité, crédits.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![À propos (a-propos.html) mobile clair](captures/about-mobile-light.jpg) | ![À propos (a-propos.html) mobile sombre](captures/about-mobile-dark.jpg) |
| Desktop | ![À propos (a-propos.html) desktop clair](captures/about-desktop-light.jpg) | ![À propos (a-propos.html) desktop sombre](captures/about-desktop-dark.jpg) |

## Hors ligne (offline.html)

Page de repli du service worker.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Hors ligne (offline.html) mobile clair](captures/offline-mobile-light.jpg) | ![Hors ligne (offline.html) mobile sombre](captures/offline-mobile-dark.jpg) |
| Desktop | ![Hors ligne (offline.html) desktop clair](captures/offline-desktop-light.jpg) | ![Hors ligne (offline.html) desktop sombre](captures/offline-desktop-dark.jpg) |

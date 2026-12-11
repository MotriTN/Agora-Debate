# Rapport de présentation : Agora

Captures réalisées avec Playwright (Chromium headless) via `tools/capture.py` : mobile 390 px et desktop 1440 px, thèmes clair et sombre, animations réduites.

## Accueil (index.html)

Hero avec accroche et deux appels à l'action, 3 motions tendance en cartes (badge thème, statut, jauge Pour/Contre), « Comment ça marche » en 3 étapes numérotées, bandeau Arène, promesse de confidentialité. Sections révélées au défilement (scroll-driven, sous @supports).

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Accueil (index.html) mobile clair](captures/accueil-mobile-light.jpg) | ![Accueil (index.html) mobile sombre](captures/accueil-mobile-dark.jpg) |
| Desktop | ![Accueil (index.html) desktop clair](captures/accueil-desktop-light.jpg) | ![Accueil (index.html) desktop sombre](captures/accueil-desktop-dark.jpg) |

## Motions (debats.html)

Grille de 8 cartes (auto-fill minmax 18rem), carte horizontale dès 28rem grâce à la container query. Filtres thème / statut / recherche : formulaire GET sans JS, filtrage instantané avec JS et URL synchronisée ; sur mobile, les filtres s'ouvrent dans un popover. Compteur de résultats annoncé (aria-live).

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Motions (debats.html) mobile clair](captures/debats-mobile-light.jpg) | ![Motions (debats.html) mobile sombre](captures/debats-mobile-dark.jpg) |
| Desktop | ![Motions (debats.html) desktop clair](captures/debats-desktop-light.jpg) | ![Motions (debats.html) desktop sombre](captures/debats-desktop-dark.jpg) |

## Détail (debat.html?id=)

Fiche remplie depuis le JSON selon ?id= (repli statique + noscript sans JS). Colonnes Pour / Contre avec icône + libellé, vote local avec jauge recalculée, panneau IA (résumé Summarizer, steelman, traduction EN/AR), sources, popover de partage, barre de progression de lecture.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Détail (debat.html?id=) mobile clair](captures/debat-mobile-light.jpg) | ![Détail (debat.html?id=) mobile sombre](captures/debat-mobile-dark.jpg) |
| Desktop | ![Détail (debat.html?id=) desktop clair](captures/debat-desktop-light.jpg) | ![Détail (debat.html?id=) desktop sombre](captures/debat-desktop-dark.jpg) |

## Arène (arene.html)

Choix de la motion et du camp, 3 manches contre l'adversaire IA en flux continu avec bouton Stop, tableau de score (container query), fiche du juge dans un <dialog>, historique en localStorage. Sans IA locale : match de démonstration écrit à la main.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Arène (arene.html) mobile clair](captures/arene-mobile-light.jpg) | ![Arène (arene.html) mobile sombre](captures/arene-mobile-dark.jpg) |
| Desktop | ![Arène (arene.html) desktop clair](captures/arene-desktop-light.jpg) | ![Arène (arene.html) desktop sombre](captures/arene-desktop-dark.jpg) |

## Proposer (proposer.html)

Formulaire en deux fieldsets : validation accessible (messages en français, aria-invalid, aria-describedby, statut live, coche animée), compteur de caractères, coach IA (ton + sophismes) avec suggestion acceptable ou ignorable, confirmation dans un <dialog>, aside de règles et accordéon des sophismes.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Proposer (proposer.html) mobile clair](captures/proposer-mobile-light.jpg) | ![Proposer (proposer.html) mobile sombre](captures/proposer-mobile-dark.jpg) |
| Desktop | ![Proposer (proposer.html) desktop clair](captures/proposer-desktop-light.jpg) | ![Proposer (proposer.html) desktop sombre](captures/proposer-desktop-dark.jpg) |

## À propos (a-propos.html)

Colonne unique : fonctionnement de l'IA locale, confidentialité, tableau de compatibilité, FAQ en <details>, déclaration d'accessibilité, crédits.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![À propos (a-propos.html) mobile clair](captures/a-propos-mobile-light.jpg) | ![À propos (a-propos.html) mobile sombre](captures/a-propos-mobile-dark.jpg) |
| Desktop | ![À propos (a-propos.html) desktop clair](captures/a-propos-desktop-light.jpg) | ![À propos (a-propos.html) desktop sombre](captures/a-propos-desktop-dark.jpg) |

## Hors ligne (offline.html)

Page de repli servie par le service worker quand une page non mise en cache est demandée hors connexion.

| | Clair | Sombre |
|---|---|---|
| Mobile | ![Hors ligne (offline.html) mobile clair](captures/offline-mobile-light.jpg) | ![Hors ligne (offline.html) mobile sombre](captures/offline-mobile-dark.jpg) |
| Desktop | ![Hors ligne (offline.html) desktop clair](captures/offline-desktop-light.jpg) | ![Hors ligne (offline.html) desktop sombre](captures/offline-desktop-dark.jpg) |

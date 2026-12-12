# Rapport d'utilisation de l'IA : Hiwar · حوار

## 1. Déclaration

- **Conception** : le concept initial (Agora), les pages, l'architecture et la charte ont été décidés par l'auteur, **Mohamed Trigui**, dans une conversation de planification avec **Claude** (Anthropic), résumée dans `AGORA_KICKOFF.md`.
- **Production** : **Claude Code** (modèle Claude Opus 5.5) a généré le code, les données, les images, les scripts et la documentation, dans une seule session (11–12 décembre 2026), avec une Pull Request par étape (#1 à #13).
- **Rôle de l'auteur** : fixer les objectifs et les changements de direction (réseau social, modération, version anglaise, version tunisienne), puis relire, tester, valider ou corriger. Les sections « Validation par l'auteur » sont **à remplir par l'auteur** ; aucun test de sa part n'est inventé ici.
- **IA dans le produit** : aides facultatives exécutées sur l'appareil (Summarizer, LanguageModel, LanguageDetector, Translator), repliées sous les arguments humains.

## 2. Outils

| Outil | Usage |
|---|---|
| Claude (chat) | Planification initiale |
| Claude Code | Code, données, scripts, docs, commits et PR |
| PostgreSQL 16 local | Test du prototype de backend (retiré du rendu) |
| Python (cairo, Pillow) | Illustrations, maquettes, génération des pages et du seed |
| html-validate, Node | Validation HTML, contrôle des contrastes |
| Playwright (Chromium) | Tests avec / sans JS, parcours utilisateur, captures |

## 3. Prompts de la session (verbatim)

1. `@AGORA_KICKOFF.md start` (fichier de cadrage : skill du cours, dépôt, 9 phases, IA embarquée, charte, livrables).
2. `faster` · `faster, ignore everything, ship as fast as you can` · `faster` · `faster!!!` · `ignore everything, complete this project fast! this is the only thing I need, like in one go, you can send it in zip here`
3. `how can I run it locally ?` · `what's your tech stack, how you did AI ?` · `does it use Internet ?`
4. `now criticize the idea real fast, and give me other ways to make it a successful idea`
5. `I mean can't we make it more social , less AI platform, where people debate ? and we figure out what are the trend debates etc, and it works online not local ? what do you think about that ?`
6. `I want option B, more is better not worse, I want the professor to be amazed of the app, an app that can beat Facebook, Instagram, reddit concepts for this niche. without login, just opendebates everywhere`
7. `make the moderation as a role in the website, now peoplee can test normal usage and moderation usage, this should be a space for intellectuals that want to argue with each other, it's a place that contains real data of how people think,`
8. `make the project in english, add images to the website. fast, and show me what you doing` · `fast!` · `faster, use zip, don't use github` · `minimal token usage, fast!`
9. `now make it a tunisian platform, change everything even the name, keep the idea and the functionalities, add images, adapt to generations and social constraints in tunisia. create magnetic effect, AI functionalities shouldn't steal the show from humans`
10. `now let's close everything up, I don't have so much tokens, if you'll do anything, do it fast, we can get to the project that we made from the beggining` · `shouldn't it be in arabic with better UI/UX ?`
11. `fix the github gradually, and make a read me, let's close up the project it's late`
12. `change this : Nqéchou, ma n'tkhasmouch , this is not understandable at all. make the read me perfect and complete all the deliverables,`
13. `@Description_Projet_Intégration_Web.md recheck that the project respects the requirements:` · `fix the project and fix the readme and prepare the deliverables and put them in place`

## 4. Cas d'usage, extraits et validation

### Cas 1 : prototype de backend, puis retrait (esprit critique)

À la demande « it works online not local », Claude Code a écrit un schéma Supabase (PostgreSQL, RLS, fonctions) et l'a testé sur un PostgreSQL 16 local : accès direct aux tables refusé, usurpation refusée, insultes refusées, limites de publication, masquage à 3 signalements, actions réservées aux modérateurs. Un bug a été trouvé et corrigé (valeur NULL dans l'historique des positions).

**Proposition rejetée** : à la relecture de l'énoncé (« Aucun backend »), ce backend a été **retiré du rendu** (PR #14). La plateforme fonctionne avec `data/motions.json` et `localStorage`. Le prototype reste dans l'historique Git comme piste d'évolution.

#### Validation par l'auteur
- [ ] Vérifier qu'aucun fichier ne dépend d'un serveur (`grep -ri supabase .`)
- [ ] Décision : …

### Cas 2 : couche de données locale

`js/api.js` charge `data/motions.json` par `fetch()`, l'enregistre dans `localStorage` et applique les règles (longueurs, mots interdits, limites, débats clos, signalements, rôle modérateur). Parcours vérifié par Playwright : créer un débat (sujet sensible), déclarer génération et gouvernorat, prendre position, signaler, devenir modérateur, voir la file, consulter l'observatoire ; zéro erreur console.

#### Validation par l'auteur
- [ ] Parcours refait à la main sur mobile et ordinateur
- [ ] Bouton « Reset data » testé
- [ ] Décision : …

### Cas 3 : adaptation tunisienne

Débats, palette, illustrations, générations et gouvernorats, lignes rouges, filtre d'insultes en Derja, mode « Data saver », `dir="auto"`. Le slogan latinisé initial (« Nqéchou, ma n'tkhasmouch ») a été jugé incompréhensible par l'auteur et remplacé par « Debate, don't fight · نتناقشو، ما نتخاصموش ».

#### Validation par l'auteur
- [ ] Relecture des 8 débats (exactitude, neutralité)
- [ ] Avis d'utilisateurs tunisiens de plusieurs générations
- [ ] Décision : …

### Cas 4 : IA en arrière-plan

Prompt système du coach (verbatim, `js/ai/prompts.js`) :

> You are an argumentation coach. You analyse the tone of an argument and spot fallacies (straw man, ad hominem, slippery slope, false dilemma, hasty generalisation, appeal to popularity). If the argument is sound, report no fallacy. Suggest a more respectful and precise rewording that keeps the author's idea.

Les fonctions IA n'ont pas été exécutées avec un vrai modèle pendant la session ; seuls la détection, les replis et l'absence d'erreurs ont été vérifiés.

#### Validation par l'auteur
- [ ] Test dans Chrome avec IA intégrée (résumé, steelman, coach, traduction FR/AR, salle d'entraînement)
- [ ] Décision : …

### Cas 5 : qualité

`npx html-validate *.html` : 0 erreur ; `node tools/contrast-check.mjs` : toutes les paires ≥ 4,5:1 ; `python3 tools/check_site.py` : liens, imports, rendu avec et sans JS.

#### Validation par l'auteur
- [ ] Validateur W3C, Axe / Lighthouse
- [ ] Test clavier et lecteur d'écran
- [ ] Décision : …

## 5. Limites connues

- Sans serveur, les contributions restent dans le navigateur de chaque utilisateur ; un seul signalement suffit à masquer un contenu (la communauté est simulée par un seul appareil).
- Le projet a été réalisé seul alors que l'énoncé prévoit des groupes de 3 à 4 ; les commits ont été créés par Claude Code (co-signature dans chaque message).
- L'interface est en anglais ; une version arabe (RTL) avec navigation mobile par onglets est la prochaine étape proposée.
- Les sources des débats pointent vers les pages d'accueil d'institutions réelles ; les pseudonymes et votes sont fictifs.

# Rapport d'utilisation de l'IA : Agora

## 1. Déclaration

- **Conception** : le concept, les pages, l'architecture, la charte et le découpage en phases ont été décidés par l'auteur, Mohamed Trigui, dans une conversation de planification avec **Claude** (Anthropic). Le résultat est le fichier `AGORA_KICKOFF.md` fourni en entrée de la session de production.
- **Production** : **Claude Code** (modèle Claude Opus 5.5) a généré le code, les données, les images, les scripts et la documentation de ce dépôt, phase par phase, avec une Pull Request par phase (#1 à #9).
- **Rôle de l'auteur** : définir le cahier des charges, puis relire, tester et valider ou corriger ce qui a été produit. Les sections « Validation par l'auteur » ci-dessous sont **à remplir par l'auteur** ; aucune action de sa part n'est inventée ici.
- **IA dans le produit** : le site lui-même utilise les API d'IA intégrées à Chrome (Summarizer, LanguageModel, LanguageDetector, Translator), exécutées sur l'appareil.

## 2. Outils

| Outil | Usage |
|---|---|
| Claude (chat) | Planification, décisions de conception (`AGORA_KICKOFF.md`) |
| Claude Code | Génération du code, des données, des scripts, des docs ; commits et PR |
| Python (cairo, Pillow) | Illustrations et icônes (`tools/generate_images.py`), zoning (`tools/generate_maquettes.py`), pages (`tools/build_pages.py`) |
| html-validate, Node | Validation HTML, contrôle des contrastes (`tools/contrast-check.mjs`) |
| Playwright (Chromium) | Tests avec/sans JS (`tools/check_site.py`), captures (`tools/capture.py`) |

## 3. Prompts de la session (verbatim)

### Prompt 1 : lancement

Message de l'auteur : `@AGORA_KICKOFF.md start`

Le fichier joint contenait, entre autres, ces consignes (extraits verbatim) :

> Use the `web-integration-project` skill, with the overrides below. Build **Agora** in the repo `MotriTN/Agora-Debate` (empty, public) […] Everything here is already decided: do not ask questions, do not re-plan, and do not produce a zip. Commit and push to the repo instead.

> Docs are in French, code and comments in English, plus one French header comment per JS module ("Comment ça marche") so I can explain every line at the oral.

> **Pour/Contre:** never colour alone; always an icon and a label too. Every text pair must reach ≥ 4.5:1 in both themes; adjust shades if needed and check with a script.

> `rapport_ia.md`: the real prompts from this session quoted verbatim, output excerpts, and a « Validation par l'auteur » section per case with an empty checklist for me. Never invent tests I did not run.

### Prompts 2 à 6 : accélération

Messages de l'auteur pendant la génération, dans l'ordre : `faster` · `faster, ignore everything, ship as fast as you can` · `faster` · `faster!!!` · `ignore everything, complete this project fast! this is the only thing I need, like in one go, you can send it in zip here`

Effet : moins de vérifications intermédiaires, génération par gros lots, et livraison finale aussi sous forme de zip (en plus du dépôt).

## 4. Cas d'usage, extraits produits et validation

### Cas 1 : design tokens et contraste

Extrait produit (`css/tokens.css`) :

```css
--terracotta-500: oklch(56.2% 0.133 36);    /* #B5543A brand */
--terracotta-700: oklch(52.2% 0.126 35.8);  /* #A54A32 text-safe */
…
--color-accent: var(--terracotta-700);
--color-pro: var(--olive-700);
```

Constat de la génération : la terracotta d'origine `#B5543A` donnait 4,43:1 sur le marbre et l'olive `#6B7F3A` 4,03:1 ; des teintes « 700 » plus sombres ont été ajoutées pour le texte. Le script `node tools/contrast-check.mjs` a d'abord signalé 2 échecs (surface creusée en thème sombre), corrigés ; il affiche ensuite « Toutes les paires atteignent 4,5:1 ».

#### Validation par l'auteur
- [ ] Contraste revérifié dans DevTools (clair et sombre)
- [ ] Contrôle Axe / Lighthouse accessibilité
- [ ] Décision : accepté / corrigé / rejeté : …

### Cas 2 : pages statiques et rendu sans JavaScript

Extrait produit (`tools/build_pages.py`) :

```python
def card(m, heading="h3"):
    n = len(m["pro"]) + len(m["con"])
    return f"""<li class="c-motion-card-wrap" data-theme-key="{m['theme']}" …
```

Résultat : `npx html-validate *.html` sans erreur (après ajout de `.htmlvalidate.json` et correction de 3 problèmes : DOCTYPE, `type` des boutons, `aria-label` sur `<ol>`). `python3 tools/check_site.py` : « All checks passed » (liens, ids JSON, aucun import externe, un seul h1, pas de débordement à 390 px, pas d'erreur console, avec et sans JS).

#### Validation par l'auteur
- [ ] Validateur W3C (validator.w3.org) sur les 7 pages
- [ ] Navigation au clavier complète (Tab, Échap sur le menu, dialog, popover)
- [ ] Test JavaScript désactivé dans le navigateur
- [ ] Décision : …

### Cas 3 : résumé des deux camps (Summarizer)

Extrait produit (`js/ai/summarize.js`) :

```js
const options = { type: 'key-points', format: 'markdown', length: 'short', outputLanguage: 'fr', expectedInputLanguages: ['fr'] };
if (!button || !isUsable(await availability('Summarizer', options))) return;
```

Non testé avec un vrai modèle pendant la session (Chromium headless n'expose pas l'IA intégrée) ; le repli statique (synthèse écrite) a été vérifié.

#### Validation par l'auteur
- [ ] Test dans Chrome avec IA intégrée (chrome://on-device-internals)
- [ ] Barre de téléchargement, bouton Stop, mention IA
- [ ] Qualité du résumé en français : …

### Cas 4 : steelman (LanguageModel)

Prompt système produit (`js/ai/prompts.js`, verbatim) :

> Tu es un coach de débat bienveillant. Tu présentes le camp opposé à l'utilisateur sous sa forme la plus forte et la plus honnête (steelman), sans caricature ni attaque personnelle. Réponds en français, en 3 points courts.

#### Validation par l'auteur
- [ ] Test réel, camp opposé correct selon le vote
- [ ] Ton et exactitude de la réponse : …

### Cas 5 : traduction EN / AR

Extrait produit (`js/ai/translate.js`) :

```js
p.lang = lang;
if (lang === 'ar') p.dir = 'rtl';
```

#### Validation par l'auteur
- [ ] Traduction arabe affichée de droite à gauche
- [ ] Qualité de traduction : …

### Cas 6 : adversaire IA de l'Arène

Prompt système produit (verbatim, gabarit) :

> Tu es l'adversaire dans un débat d'entraînement pour des étudiants. Motion : « ${title} ». Tu défends le camp ${…}. Règles : réponds en français, en 80 mots maximum ; réfute d'abord l'argument reçu, puis avance un argument nouveau ; reste respectueux ; reconnais un bon point quand il y en a un ; pas d'attaque personnelle, pas d'invention de chiffres précis.

#### Validation par l'auteur
- [ ] Match complet en 3 manches
- [ ] Stop interrompt bien la réponse
- [ ] Respect des règles par le modèle : …

### Cas 7 : juge IA (sortie structurée)

Schéma produit (`JUDGE_SCHEMA`, extrait) :

```js
logique: { type: 'integer', minimum: 0, maximum: 10 },
…
required: ['logique', 'preuves', 'clarte', 'respect', 'feedback'],
```

#### Validation par l'auteur
- [ ] JSON valide reçu, fiche affichée dans le dialog
- [ ] Notes cohérentes avec le match : …

### Cas 8 : coach de ton et sophismes

Schéma produit : `{ tone: 'respectueux' | 'neutre' | 'agressif', fallacies: [{ name, explanation }], suggestion }`. L'utilisateur choisit « Utiliser la suggestion » ou « Ignorer » ; l'envoi n'est jamais bloqué.

#### Validation par l'auteur
- [ ] Test avec un argument agressif et un argument correct
- [ ] Sophisme détecté à juste titre : …

### Cas 9 : illustrations

Généré par `tools/generate_images.py` (cairo + Pillow) : 11 images en AVIF/WebP/JPEG × 480/800/1200, plus 4 icônes PWA. Planche contact relue pendant la session.

#### Validation par l'auteur
- [ ] Rendu des images et poids des fichiers
- [ ] Décision : …

## 5. Limites connues

- Les fonctions IA n'ont pas pu être exécutées pendant la génération (pas d'IA intégrée dans Chromium headless) : seuls la détection, les replis et l'absence d'erreurs ont été vérifiés.
- Le Prompt API déclare le français en sortie ; si l'appareil ne le prend pas en charge, le code réessaie sans indication de langue.
- Les motions, pseudonymes et votes sont fictifs ; les sources pointent vers les pages d'accueil d'organismes réels.

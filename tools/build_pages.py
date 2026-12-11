"""Build the 7 static HTML pages from one shared shell + data/motions.json.

Comment ça marche : header, navigation, footer et sprite d'icônes sont écrits une seule
fois ici, puis insérés dans chaque page. Les motions de data/motions.json sont recopiées
en HTML (cartes, fiche de détail de repli, match de démo) pour que tout le site
fonctionne sans JavaScript. Les fichiers .html produits sont du HTML statique ordinaire.

Run: python3 tools/build_pages.py
"""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "data" / "motions.json").read_text(encoding="utf-8"))
DEMO = json.loads((ROOT / "data" / "arena-demo.json").read_text(encoding="utf-8"))
SPRITE = (ROOT / "assets" / "icons" / "sprite.svg").read_text(encoding="utf-8")
SPRITE = SPRITE.replace(' style="display:none"', ' class="u-visually-hidden"').strip()
THEMES = DATA["themes"]
MOTIONS = DATA["motions"]
BY_ID = {m["id"]: m for m in MOTIONS}

NAV = [
    ("index.html", "Accueil", "accueil"),
    ("debats.html", "Motions", "debats"),
    ("arene.html", "Arène", "arene"),
    ("proposer.html", "Proposer", "proposer"),
    ("a-propos.html", "À propos", "a-propos"),
]


def icon(name, cls="u-icon"):
    return f'<svg class="{cls}" aria-hidden="true" focusable="false"><use href="#i-{name}"></use></svg>'


def picture(name, alt, sizes, eager=False, w=1200, h=750, cls=""):
    srcset = lambda ext: ", ".join(f"assets/img/{name}-{x}.{ext} {x}w" for x in (480, 800, 1200))
    loading = 'fetchpriority="high"' if eager else 'loading="lazy" decoding="async"'
    c = f' class="{cls}"' if cls else ""
    return (
        f'<picture><source type="image/avif" srcset="{srcset("avif")}" sizes="{sizes}">'
        f'<source type="image/webp" srcset="{srcset("webp")}" sizes="{sizes}">'
        f'<img{c} src="assets/img/{name}-800.jpg" srcset="{srcset("jpg")}" sizes="{sizes}" '
        f'width="{w}" height="{h}" alt="{escape(alt)}" {loading}></picture>'
    )


def pct(m):
    total = m["votes"]["pro"] + m["votes"]["con"]
    return round(100 * m["votes"]["pro"] / total) if total else 50


def meter(m):
    p = pct(m)
    return (
        f'<div class="c-meter" data-meter><div class="c-meter__bar" role="img" '
        f'aria-label="Pour {p} %, Contre {100 - p} %"><span class="c-meter__fill" style="--pro: {p}%"></span></div>'
        f'<div class="c-meter__labels" aria-hidden="true">'
        f'<span class="c-meter__label c-meter__label--pro">{icon("pro")} Pour {p} %</span>'
        f'<span class="c-meter__label c-meter__label--con">{icon("con")} Contre {100 - p} %</span></div></div>'
    )


def status_badge(m):
    if m["status"] == "ouvert":
        return f'<span class="c-badge c-badge--open">{icon("chat")} Ouvert</span>'
    return f'<span class="c-badge c-badge--closed">{icon("lock")} Clos</span>'


def card(m, heading="h3"):
    n = len(m["pro"]) + len(m["con"])
    return f"""<li class="c-motion-card-wrap" data-theme-key="{m['theme']}" data-status="{m['status']}" data-title="{escape(m['title'].lower())}">
<article class="c-motion-card">
{picture('motion-' + m['id'], '', '(width >= 64rem) 22rem, (width >= 40rem) 50vw, 100vw')}
<div class="c-motion-card__body">
<div class="c-motion-card__meta"><span class="c-badge">{escape(THEMES[m['theme']])}</span>{status_badge(m)}</div>
<{heading} class="c-motion-card__title"><a href="debat.html?id={m['id']}" style="view-transition-name: motion-{m['id']}">{escape(m['title'])}</a></{heading}>
{meter(m)}
<p class="c-motion-card__count">{icon('users')} {n} arguments · {m['votes']['pro'] + m['votes']['con']} votes</p>
</div>
</article>
</li>"""


def head(title, desc, page):
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="theme-color" content="#F7F3EE" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#16130F" media="(prefers-color-scheme: dark)">
<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/icons/icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="preload" href="assets/fonts/fraunces-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/main.css">
<script>
  document.documentElement.classList.add('js');
  try {{ const t = JSON.parse(localStorage.getItem('agora:theme')); if (t) document.documentElement.dataset.theme = t; }} catch (e) {{}}
</script>
<script type="module" src="js/main.js"></script>
</head>
<body class="l-page" data-page="{page}">
{SPRITE}
"""


def header(page):
    items = "\n".join(
        f'<li><a class="c-nav__link" href="{href}"{" aria-current=\"page\"" if key == page else ""}>{label}</a></li>'
        for href, label, key in NAV
    )
    return f"""<a class="c-skip-link" href="#contenu">Aller au contenu</a>
<header class="c-header">
<div class="l-container c-header__inner">
<a class="c-logo" href="index.html">{icon('logo')}<span>Agora</span></a>
<nav class="c-nav" aria-label="Navigation principale" data-nav>
<button class="c-button c-button--ghost c-nav__toggle" type="button" aria-expanded="false" aria-controls="nav-list" data-nav-toggle>{icon('menu')}<span data-nav-label>Menu</span></button>
<ul class="c-nav__list" id="nav-list" role="list">
{items}
</ul>
</nav>
<button class="c-button c-button--ghost c-button--icon c-theme-toggle" type="button" aria-pressed="false" aria-label="Activer le thème sombre" data-theme-toggle>
<svg class="u-icon c-theme-toggle__sun" aria-hidden="true" focusable="false"><use href="#i-sun"></use></svg>
<svg class="u-icon c-theme-toggle__moon" aria-hidden="true" focusable="false"><use href="#i-moon"></use></svg>
</button>
</div>
</header>
"""


FOOTER = f"""<footer class="c-footer">
<div class="l-container">
<div class="c-footer__grid">
<div>
<p class="c-logo">{icon('logo')}<span>Agora</span></p>
<p class="u-muted">Débattre mieux, pas plus fort. Une plateforme d'entraînement à l'argumentation dont l'IA tourne sur votre appareil.</p>
</div>
<div>
<h2 class="c-footer__title">Explorer</h2>
<ul class="c-footer__list" role="list">
<li><a href="debats.html">Toutes les motions</a></li>
<li><a href="arene.html">Arène</a></li>
<li><a href="proposer.html">Proposer un argument</a></li>
</ul>
</div>
<div>
<h2 class="c-footer__title">Le projet</h2>
<ul class="c-footer__list" role="list">
<li><a href="a-propos.html#ia">Comment marche l'IA locale</a></li>
<li><a href="a-propos.html#confidentialite">Confidentialité</a></li>
<li><a href="a-propos.html#accessibilite">Accessibilité</a></li>
</ul>
</div>
</div>
<p class="c-footer__legal">Projet d'intégration web : Mohamed Trigui, ESC Sfax, 2026–2027. Motions et pseudonymes fictifs.</p>
</div>
</footer>
<div class="u-visually-hidden" aria-live="polite" data-announcer></div>
</body>
</html>
"""


def page(name, page_key, title, desc, main):
    html = head(title, desc, page_key) + header(page_key) + main + FOOTER
    (ROOT / name).write_text(html, encoding="utf-8")


# ---------------------------------------------------------------- index
def build_index():
    trending = "\n".join(card(m) for m in MOTIONS if m.get("trending"))
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
<section class="c-hero l-hero" aria-labelledby="hero-title">
<div>
<p class="u-eyebrow">Plateforme de débat · IA sur l'appareil</p>
<h1 id="hero-title">Débattre <em>mieux</em>, pas plus fort.</h1>
<p class="u-lead">Lisez les deux camps, construisez un argument sourcé et entraînez-vous contre une IA qui tourne dans votre navigateur. Aucune donnée ne quitte votre appareil.</p>
<div class="c-hero__actions">
<a class="c-button c-button--primary" href="debats.html">Explorer les motions {icon('arrow')}</a>
<a class="c-button" href="arene.html">{icon('chat')} Entrer dans l'Arène</a>
</div>
</div>
{picture('hero', "Arches et colonnes stylisées en terracotta, olive et or sur fond de marbre, évoquant l'agora antique", '(width >= 64rem) 34rem, 100vw', eager=True)}
</section>

<section class="l-section" aria-labelledby="tendance-title" data-reveal>
<div class="l-section__head">
<h2 id="tendance-title">Débats tendance</h2>
<a href="debats.html">Voir les 8 motions {icon('arrow')}</a>
</div>
<ul class="l-grid l-grid--3" role="list">
{trending}
</ul>
</section>

<section class="l-section" aria-labelledby="comment-title" data-reveal>
<div class="l-section__head"><h2 id="comment-title">Comment ça marche</h2></div>
<ol class="l-steps" role="list">
<li class="c-step"><h3>Choisir une motion</h3><p>Parcourez les questions par thème et lisez le contexte, les arguments Pour et Contre et leurs sources.</p></li>
<li class="c-step"><h3>Argumenter</h3><p>Rédigez un argument d'au moins 80 caractères. Le coach IA repère le ton agressif et les sophismes avant l'envoi.</p></li>
<li class="c-step"><h3>Progresser</h3><p>Affrontez l'adversaire IA en 3 manches, puis lisez la fiche du juge : logique, preuves, clarté et respect.</p></li>
</ol>
</section>

<section class="l-section c-band l-split" aria-labelledby="arene-title" data-reveal>
<div class="u-flow">
<p class="u-eyebrow">Arène</p>
<h2 id="arene-title">Trois manches contre une IA qui ne lâche rien</h2>
<p>Choisissez votre camp ; l'adversaire défend l'autre avec des arguments solides et respectueux. À la fin, un juge IA note votre logique, vos preuves, votre clarté et votre respect de 0 à 10.</p>
<p><a class="c-button c-button--primary" href="arene.html">Lancer un match {icon('arrow')}</a></p>
</div>
{picture('arena', '', '(width >= 64rem) 26rem, 100vw')}
</section>

<section class="l-section c-promise" aria-labelledby="promesse-title" data-reveal>
{icon('lock')}
<div>
<h2 id="promesse-title">Notre promesse : vos idées restent chez vous</h2>
<p>Toute l'IA d'Agora utilise les modèles intégrés à Chrome et s'exécute sur votre appareil.</p>
<ul role="list">
<li>{icon('check')} Aucun serveur</li>
<li>{icon('check')} Aucune clé d'API</li>
<li>{icon('check')} Aucune donnée envoyée</li>
<li>{icon('check')} Fonctionne hors ligne</li>
</ul>
</div>
</section>
</div>
</main>
"""
    page("index.html", "accueil", "Agora : débattre mieux, pas plus fort",
         "Agora, plateforme d'entraînement au débat avec une IA qui tourne sur votre appareil.", main)


# ---------------------------------------------------------------- debats
def filters_form(prefix):
    themes = "\n".join(
        f'<label class="c-choice"><input type="radio" name="theme" value="{k}">{escape(v)}</label>' for k, v in THEMES.items()
    )
    return f"""<form class="c-filters__form l-stack" action="debats.html" method="get" role="search" data-filters>
<div class="c-field">
<label class="c-field__label" for="{prefix}-q">Rechercher une motion</label>
<input class="c-field__control" id="{prefix}-q" name="q" type="search" placeholder="ex. nucléaire" autocomplete="off">
</div>
<fieldset class="c-choices">
<legend>Thème</legend>
<label class="c-choice"><input type="radio" name="theme" value="" checked>Tous</label>
{themes}
</fieldset>
<fieldset class="c-choices">
<legend>Statut</legend>
<label class="c-choice"><input type="radio" name="statut" value="" checked>Tous</label>
<label class="c-choice"><input type="radio" name="statut" value="ouvert">Ouvert</label>
<label class="c-choice"><input type="radio" name="statut" value="clos">Clos</label>
</fieldset>
<button class="c-button c-button--primary" type="submit">{icon('filter')} Appliquer</button>
</form>"""


def build_debats():
    cards = "\n".join(card(m, "h2") for m in MOTIONS)
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
<header class="c-page-head">
<p class="u-eyebrow">Motions</p>
<h1>Toutes les motions</h1>
<p class="u-lead">Huit questions de société, chacune avec ses arguments Pour et Contre. Filtrez par thème ou par statut, ou cherchez un mot.</p>
</header>
<div class="l-sidebar">
<aside class="l-sidebar__aside" aria-labelledby="filtres-title">
<h2 id="filtres-title" class="u-visually-hidden">Filtres</h2>
<button class="c-button c-filters__toggle u-js-only" type="button" popovertarget="filtres-popover">{icon('filter')} Filtres</button>
<div class="c-filters c-filters--inline">{filters_form('f')}</div>
<div class="c-popover c-popover--sheet" id="filtres-popover" popover>
<div class="c-dialog__head"><h2 class="h3">Filtres</h2><button class="c-button c-button--ghost c-button--icon" type="button" popovertarget="filtres-popover" popovertargetaction="hide" aria-label="Fermer les filtres">{icon('close')}</button></div>
{filters_form('p')}
</div>
</aside>
<section aria-labelledby="resultats-title">
<h2 id="resultats-title" class="u-visually-hidden">Résultats</h2>
<p class="c-results-count" data-results-count aria-live="polite">{len(MOTIONS)} motions</p>
<ul class="l-grid" role="list" data-motion-list>
{cards}
</ul>
<p class="c-empty" data-empty hidden>Aucune motion ne correspond à ces filtres. <a href="debats.html">Tout afficher</a></p>
</section>
</div>
</div>
</main>
"""
    page("debats.html", "debats", "Motions · Agora", "Les 8 motions d'Agora, filtrables par thème, statut et mot-clé.", main)


# ---------------------------------------------------------------- debat (static fallback = first motion)
def argument(a, side):
    return f"""<li class="c-argument c-argument--{side}" data-argument-id="{a['id']}">
<p class="c-argument__text">{escape(a['text'])}</p>
<div class="c-argument__footer"><span class="c-argument__author">{escape(a['author'])}</span><span>{icon('thumb')} {a['votes']} votes</span></div>
</li>"""


def detail_body(m):
    pro = "\n".join(argument(a, "pro") for a in m["pro"])
    con = "\n".join(argument(a, "con") for a in m["con"])
    sources = "\n".join(f'<li><a href="{s["url"]}" rel="noopener">{escape(s["title"])}</a></li>' for s in m["sources"])
    return f"""<nav class="c-breadcrumb" aria-label="Fil d'Ariane"><ol><li><a href="index.html">Accueil</a></li><li><a href="debats.html">Motions</a></li><li aria-current="page" data-crumb>{escape(m['title'])}</li></ol></nav>
<header class="c-detail-head">
<div class="l-stack">
<div class="c-motion-card__meta" data-detail-meta><span class="c-badge">{escape(THEMES[m['theme']])}</span>{status_badge(m)}</div>
<h1 data-detail-title style="view-transition-name: motion-{m['id']}">{escape(m['title'])}</h1>
<div data-detail-meter>{meter(m)}</div>
</div>
<section class="c-vote" aria-labelledby="vote-title" data-vote>
<h2 id="vote-title" class="h4">Votre avis</h2>
<p class="u-muted" data-vote-status>Votre vote reste sur cet appareil.</p>
<div class="c-vote__buttons u-js-only">
<button class="c-button c-button--small" type="button" aria-pressed="false" data-vote-side="pro">{icon('pro')} Pour</button>
<button class="c-button c-button--small" type="button" aria-pressed="false" data-vote-side="con">{icon('con')} Contre</button>
</div>
<p class="u-no-js-only u-muted">Le vote nécessite JavaScript.</p>
</section>
</header>
{picture('motion-' + m['id'], '', '(width >= 75rem) 75rem, 100vw', cls='c-detail-hero')}
<section class="l-prose u-flow" aria-labelledby="contexte-title">
<h2 id="contexte-title">Contexte</h2>
<p data-detail-context>{escape(m['context'])}</p>
</section>
<div class="l-debate l-section">
<section class="c-side c-side--pro" aria-labelledby="pour-title">
<h2 class="c-side__title" id="pour-title">{icon('pro')} Pour</h2>
<ul class="l-stack" role="list" data-side-list="pro">
{pro}
</ul>
</section>
<section class="c-side c-side--con" aria-labelledby="contre-title">
<h2 class="c-side__title" id="contre-title">{icon('con')} Contre</h2>
<ul class="l-stack" role="list" data-side-list="con">
{con}
</ul>
</section>
<aside class="c-ai-panel l-debate__ai" aria-labelledby="ia-title" data-ai-panel>
<div class="c-ai-panel__head">
<h2 id="ia-title">{icon('ai')} Assistant IA</h2>
<button class="c-button c-button--ghost c-button--icon u-js-only" type="button" popovertarget="pourquoi-ia" aria-label="Pourquoi l'IA ?">{icon('info')}</button>
</div>
<div class="c-popover" id="pourquoi-ia" popover>
<h3 class="h4">Pourquoi l'IA ?</h3>
<p>Le modèle tourne dans Chrome, sur votre appareil. Il aide à résumer et à voir l'autre camp sous son meilleur jour ; il ne décide jamais à votre place.</p>
</div>
<p class="c-ai-panel__unsupported" data-ai-unsupported>{icon('info')} <span>Les fonctions IA s'activent dans un Chrome récent qui propose l'IA intégrée. En attendant, voici la synthèse rédigée à la main.</span></p>
<div class="c-ai-panel__actions" data-ai-actions hidden>
<button class="c-button c-button--ai c-button--small" type="button" data-ai-summarize hidden>{icon('ai')} Résumer les deux camps</button>
<button class="c-button c-button--ai c-button--small" type="button" data-ai-steelman hidden>{icon('scale')} Steelman du camp opposé</button>
<button class="c-button c-button--small" type="button" data-ai-stop hidden>{icon('stop')} Stop</button>
</div>
<div class="c-ai-progress" data-ai-progress hidden><label for="ai-progress-bar">Téléchargement du modèle</label><progress id="ai-progress-bar" max="1" value="0"></progress></div>
<div class="c-ai-output" aria-live="polite" aria-busy="false" data-ai-output></div>
<div class="c-ai-block">
<h3>Synthèse</h3>
<p class="c-summary" data-detail-summary>{escape(m['summary'])}</p>
</div>
</aside>
</div>
<div class="l-section l-split">
<section class="u-flow" aria-labelledby="sources-title">
<h2 id="sources-title">Sources</h2>
<ul class="c-sources" data-detail-sources>
{sources}
</ul>
</section>
<section class="u-flow" aria-labelledby="agir-title">
<h2 id="agir-title">Et maintenant ?</h2>
<div class="l-cluster">
<a class="c-button c-button--primary" href="proposer.html?motion={m['id']}" data-detail-propose>{icon('pen')} Proposer un argument</a>
<a class="c-button" href="arene.html?motion={m['id']}" data-detail-arena>{icon('chat')} Débattre dans l'Arène</a>
<button class="c-button u-js-only" type="button" popovertarget="partage">{icon('share')} Partager</button>
</div>
<div class="c-popover" id="partage" popover>
<h3 class="h4">Partager cette motion</h3>
<ul class="c-share-list" role="list">
<li><button class="c-button c-button--small" type="button" data-share-copy>{icon('copy')} Copier le lien</button></li>
<li><button class="c-button c-button--small" type="button" data-share-native hidden>{icon('share')} Partager…</button></li>
</ul>
</div>
</section>
</div>"""


def build_debat():
    m = MOTIONS[0]
    links = "\n".join(f'<li><a href="debat.html?id={x["id"]}">{escape(x["title"])}</a></li>' for x in MOTIONS)
    main = f"""<div class="c-progress" aria-hidden="true"></div>
<main id="contenu" class="l-main">
<div class="l-container">
<noscript>
<div class="c-noscript">
<p><strong>JavaScript est désactivé :</strong> la page affiche la motion d'exemple ci-dessous. Les autres motions :</p>
<ul>
{links}
</ul>
</div>
</noscript>
<article data-detail data-detail-id="{m['id']}">
{detail_body(m)}
</article>
</div>
</main>
"""
    page("debat.html", "debat", "Détail d'une motion · Agora", "Arguments Pour et Contre, sources et assistant IA local pour une motion d'Agora.", main)


# ---------------------------------------------------------------- arene
def build_arene():
    demo_m = BY_ID[DEMO["motion"]]
    options = "\n".join(f'<option value="{m["id"]}">{escape(m["title"])}</option>' for m in MOTIONS)
    bubbles = []
    for i, r in enumerate(DEMO["rounds"], 1):
        bubbles.append(f'<li class="c-bubble c-bubble--user"><span class="c-bubble__who">{icon("users")} Vous · manche {i}</span>{escape(r["user"])}</li>')
        bubbles.append(f'<li class="c-bubble c-bubble--ai"><span class="c-bubble__who">{icon("ai")} Adversaire IA</span>{escape(r["ai"])}</li>')
    v = DEMO["verdict"]
    rows = "\n".join(
        f'<li class="c-scorecard__row"><span>{label}</span><meter min="0" max="10" low="4" high="7" optimum="10" value="{v[k]}">{v[k]}/10</meter><span class="c-scorecard__value">{v[k]}/10</span></li>'
        for k, label in (("logique", "Logique"), ("preuves", "Preuves"), ("clarte", "Clarté"), ("respect", "Respect"))
    )
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
<header class="c-page-head">
<p class="u-eyebrow">Arène</p>
<h1>Entraînez-vous contre l'IA</h1>
<p class="u-lead">Trois manches pour défendre votre camp. L'adversaire IA répond en direct, puis un juge IA note votre performance.</p>
</header>
<form class="c-arena-setup u-js-only" data-arena-setup>
<div class="c-field">
<label class="c-field__label" for="arena-motion">Motion</label>
<select class="c-field__control" id="arena-motion" name="motion">
{options}
</select>
</div>
<fieldset class="c-choices">
<legend>Votre camp</legend>
<label class="c-choice"><input type="radio" name="side" value="pro" checked>{icon('pro')} Pour</label>
<label class="c-choice"><input type="radio" name="side" value="con">{icon('con')} Contre</label>
</fieldset>
<button class="c-button c-button--primary" type="submit" data-arena-start>{icon('ai')} Commencer</button>
<p class="c-ai-panel__unsupported" data-ai-unsupported>{icon('info')} <span>L'adversaire IA nécessite l'IA intégrée de Chrome. Sans elle, vous pouvez rejouer le match de démonstration.</span></p>
<div class="c-ai-progress" data-ai-progress hidden><label for="arena-progress">Téléchargement du modèle</label><progress id="arena-progress" max="1" value="0"></progress></div>
</form>
<div class="l-arena l-section">
<section aria-labelledby="fil-title">
<h2 id="fil-title" class="h3" data-arena-heading>Match de démonstration : {escape(demo_m['title'])}</h2>
<p class="u-muted" data-arena-sub>Vous défendez le camp Contre. Ce match a été écrit à la main pour montrer le déroulé d'une partie.</p>
<ol class="c-chat u-mt-4" aria-live="polite" aria-busy="false" data-arena-thread>
{chr(10).join(bubbles)}
</ol>
<form class="c-composer" data-arena-composer hidden>
<div class="c-field">
<label class="c-field__label" for="arena-input">Votre argument</label>
<textarea class="c-field__control" id="arena-input" name="message" rows="4" minlength="20" required aria-describedby="arena-hint"></textarea>
<p class="c-field__hint" id="arena-hint">Au moins 20 caractères. Restez respectueux : le juge note aussi le ton.</p>
</div>
<div class="c-composer__actions">
<button class="c-button" type="button" data-arena-stop hidden>{icon('stop')} Stop</button>
<button class="c-button c-button--primary" type="submit">{icon('send')} Envoyer</button>
</div>
</form>
<p class="c-ai-label">{icon('ai')} Généré par IA locale — peut contenir des erreurs</p>
</section>
<aside class="l-stack" aria-labelledby="score-title">
<div class="c-scoreboard-wrap">
<section class="c-scoreboard" aria-labelledby="score-title">
<h2 class="c-scoreboard__title" id="score-title">Tableau de score</h2>
<div class="c-stat"><span class="c-stat__label">Manche</span><span class="c-stat__value" data-arena-round>3/3</span></div>
<div class="c-stat"><span class="c-stat__label">Votre camp</span><span class="c-stat__value" data-arena-side>Contre</span></div>
<ol class="c-rounds" role="list" aria-label="Progression des manches" data-arena-rounds>
<li class="c-rounds__item" data-state="done">1</li><li class="c-rounds__item" data-state="done">2</li><li class="c-rounds__item" data-state="done">3</li>
</ol>
<button class="c-button c-button--ai u-js-only" type="button" data-arena-verdict>{icon('scale')} Voir la fiche du juge</button>
</section>
</div>
<section class="c-guidelines" aria-labelledby="demo-verdict-title">
<h2 class="h4" id="demo-verdict-title">Verdict du match de démo</h2>
<ul class="c-scorecard" role="list">
{rows}
</ul>
<p>{escape(v['feedback'])}</p>
</section>
<section class="c-guidelines" aria-labelledby="historique-title">
<h2 class="h4" id="historique-title">{icon('history')} Historique</h2>
<ol class="c-history" data-arena-history><li class="c-history__item">Aucun match enregistré sur cet appareil.</li></ol>
</section>
</aside>
</div>
</div>
<dialog class="c-dialog" aria-labelledby="juge-title" data-judge-dialog>
<div class="c-dialog__inner">
<div class="c-dialog__head"><h2 id="juge-title" class="h3">{icon('scale')} Fiche du juge</h2>
<form method="dialog"><button type="submit" class="c-button c-button--ghost c-button--icon" aria-label="Fermer la fiche">{icon('close')}</button></form></div>
<ul class="c-scorecard" role="list" data-judge-scores></ul>
<p data-judge-feedback></p>
<p class="c-ai-label" data-judge-label>{icon('ai')} Généré par IA locale — peut contenir des erreurs</p>
<form method="dialog" class="c-dialog__actions"><button type="submit" class="c-button c-button--primary">Fermer</button></form>
</div>
</dialog>
</main>
"""
    page("arene.html", "arene", "Arène · Agora", "Entraînez-vous au débat en 3 manches contre une IA locale, notée par un juge IA.", main)


# ---------------------------------------------------------------- proposer
def build_proposer():
    options = "\n".join(f'<option value="{m["id"]}">{escape(m["title"])}</option>' for m in MOTIONS)
    tick = f'<svg class="u-icon c-field__tick" aria-hidden="true" focusable="false"><use href="#i-check"></use></svg>'
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
<header class="c-page-head">
<p class="u-eyebrow">Contribuer</p>
<h1>Proposer un argument</h1>
<p class="u-lead">Un bon argument tient en une idée, s'appuie sur une source et respecte le camp d'en face.</p>
</header>
<div class="l-sidebar l-sidebar--end">
<form class="c-form" action="proposer.html" method="get" novalidate data-proposal-form>
<p class="c-status" role="status" data-form-status></p>
<fieldset class="c-fieldset">
<legend>Vous</legend>
<div class="c-field">
<label class="c-field__label" for="nom">Pseudonyme <span class="c-field__required" aria-hidden="true">*</span></label>
<input class="c-field__control" id="nom" name="nom" type="text" autocomplete="nickname" required minlength="2" maxlength="40" aria-describedby="nom-hint nom-error">
{tick}
<p class="c-field__hint" id="nom-hint">Affiché publiquement. Évitez votre nom complet.</p>
<p class="c-field__error" id="nom-error"></p>
</div>
<div class="c-field">
<label class="c-field__label" for="email">Email <span class="c-field__required" aria-hidden="true">*</span></label>
<input class="c-field__control" id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-hint email-error">
{tick}
<p class="c-field__hint" id="email-hint">Jamais affiché ni envoyé : il reste sur cet appareil.</p>
<p class="c-field__error" id="email-error"></p>
</div>
</fieldset>
<fieldset class="c-fieldset">
<legend>Votre argument</legend>
<div class="c-field">
<label class="c-field__label" for="motion">Motion <span class="c-field__required" aria-hidden="true">*</span></label>
<select class="c-field__control" id="motion" name="motion" required aria-describedby="motion-error">
<option value="">Choisir une motion…</option>
{options}
</select>
<p class="c-field__error" id="motion-error"></p>
</div>
<fieldset class="c-choices" aria-describedby="camp-error">
<legend>Camp <span class="c-field__required" aria-hidden="true">*</span></legend>
<label class="c-choice"><input type="radio" name="camp" value="pro" required>{icon('pro')} Pour</label>
<label class="c-choice"><input type="radio" name="camp" value="con">{icon('con')} Contre</label>
<p class="c-field__error" id="camp-error"></p>
</fieldset>
<div class="c-field">
<label class="c-field__label" for="argument">Argument <span class="c-field__required" aria-hidden="true">*</span></label>
<textarea class="c-field__control" id="argument" name="argument" rows="6" required minlength="80" maxlength="800" aria-describedby="argument-hint argument-count argument-error"></textarea>
{tick}
<p class="c-field__hint" id="argument-hint">Au moins 80 caractères : une idée, une justification, si possible un exemple.</p>
<p class="c-field__hint" id="argument-count" aria-live="polite" data-char-count></p>
<p class="c-field__error" id="argument-error"></p>
</div>
<div class="c-field">
<label class="c-field__label" for="source">Source (URL)</label>
<input class="c-field__control" id="source" name="source" type="url" placeholder="https://" aria-describedby="source-hint source-error">
{tick}
<p class="c-field__hint" id="source-hint">Facultatif mais recommandé : le juge valorise les preuves.</p>
<p class="c-field__error" id="source-error"></p>
</div>
</fieldset>
<section class="c-ai-panel" aria-labelledby="coach-title" data-coach hidden>
<div class="c-ai-panel__head"><h2 id="coach-title">{icon('ai')} Coach IA</h2></div>
<p class="u-muted">Vérifiez le ton et repérez d'éventuels sophismes avant d'envoyer. Rien ne quitte votre appareil.</p>
<div class="c-ai-panel__actions">
<button class="c-button c-button--ai c-button--small" type="button" data-coach-run>{icon('ai')} Analyser mon argument</button>
<button class="c-button c-button--small" type="button" data-coach-stop hidden>{icon('stop')} Stop</button>
</div>
<div class="c-ai-progress" data-ai-progress hidden><label for="coach-progress">Téléchargement du modèle</label><progress id="coach-progress" max="1" value="0"></progress></div>
<div class="c-ai-output" aria-live="polite" aria-busy="false" data-coach-output></div>
<div class="c-ai-panel__actions" data-coach-choice hidden>
<button class="c-button c-button--small c-button--primary" type="button" data-coach-accept>{icon('check')} Utiliser la suggestion</button>
<button class="c-button c-button--small" type="button" data-coach-ignore>Ignorer</button>
</div>
</section>
<label class="c-checkbox"><input type="checkbox" name="consentement" id="consentement" required aria-describedby="consentement-error"><span>J'accepte que mon argument soit enregistré sur cet appareil et je m'engage à rester respectueux. <span class="c-field__required" aria-hidden="true">*</span></span></label>
<p class="c-field__error" id="consentement-error"></p>
<p><button class="c-button c-button--primary" type="submit">{icon('send')} Envoyer l'argument</button></p>
<noscript><p class="u-muted">Sans JavaScript, le navigateur vérifie les champs mais l'argument n'est pas enregistré.</p></noscript>
</form>
<aside class="l-sidebar__aside l-stack" aria-labelledby="regles-title">
<section class="c-guidelines">
<h2 class="h4" id="regles-title">Règles du débat respectueux</h2>
<ol>
<li>Attaquez l'idée, jamais la personne.</li>
<li>Une idée par argument, justifiée.</li>
<li>Citez une source quand vous avancez un fait.</li>
<li>Évitez les généralisations (« tout le monde sait que… »).</li>
<li>Reconnaissez ce qui est juste dans le camp d'en face.</li>
</ol>
</section>
<details class="c-accordion">
<summary class="c-accordion__summary">Les sophismes les plus courants</summary>
<div class="c-accordion__body u-flow">
<p><strong>Homme de paille</strong> : déformer l'argument adverse pour le réfuter plus facilement.</p>
<p><strong>Ad hominem</strong> : attaquer la personne plutôt que son idée.</p>
<p><strong>Pente glissante</strong> : affirmer sans preuve qu'une mesure mènera à une catastrophe.</p>
<p><strong>Faux dilemme</strong> : présenter deux options comme les seules possibles.</p>
</div>
</details>
<section class="c-guidelines">
<h2 class="h4">Exemple d'argument</h2>
<blockquote><p>Les transports gratuits rendent la ville accessible aux ménages modestes : selon l'enquête de mobilité de ma ville, le coût est le premier frein cité par les jeunes.</p></blockquote>
</section>
</aside>
</div>
</div>
<dialog class="c-dialog" aria-labelledby="merci-title" data-confirm-dialog>
<div class="c-dialog__inner">
<h2 id="merci-title" class="h3">{icon('check')} Merci, argument enregistré</h2>
<p data-confirm-text>Votre argument est enregistré sur cet appareil.</p>
<form method="dialog" class="c-dialog__actions"><a class="c-button" href="debats.html">Voir les motions</a><button type="submit" class="c-button c-button--primary">Fermer</button></form>
</div>
</dialog>
</main>
"""
    page("proposer.html", "proposer", "Proposer un argument · Agora", "Proposez un argument sourcé et respectueux, vérifié par un coach IA local.", main)


# ---------------------------------------------------------------- a-propos
def build_apropos():
    faq = [
        ("Faut-il un compte ?", "Non. Agora n'a ni compte ni serveur. Vos votes, arguments et matchs sont stockés dans le localStorage de votre navigateur."),
        ("Pourquoi les boutons IA n'apparaissent-ils pas ?", "Votre navigateur ne propose pas encore les API d'IA intégrées, ou le modèle n'est pas disponible sur cet appareil. Le site reste entièrement utilisable : synthèses écrites à la main et match de démonstration."),
        ("Le premier usage est-il lent ?", "Au premier clic, Chrome peut télécharger le modèle. Une barre de progression l'indique ; ensuite, il est réutilisé sans téléchargement."),
        ("L'IA peut-elle se tromper ?", "Oui. Chaque réponse porte la mention « Généré par IA locale — peut contenir des erreurs ». Vérifiez les faits avec les sources."),
        ("Puis-je utiliser Agora hors ligne ?", "Oui, après une première visite : le service worker garde les pages et les données en cache."),
        ("Comment effacer mes données ?", "Effacez les données du site dans les réglages de votre navigateur : tout ce qu'Agora a enregistré disparaît."),
    ]
    items = "\n".join(
        f'<details class="c-accordion"><summary class="c-accordion__summary">{escape(q)}</summary><div class="c-accordion__body"><p>{escape(a)}</p></div></details>'
        for q, a in faq
    )
    main = f"""<main id="contenu" class="l-main">
<div class="l-container l-prose">
<header class="c-page-head">
<p class="u-eyebrow">À propos</p>
<h1>Une IA qui reste chez vous</h1>
<p class="u-lead">Agora est un projet d'intégration web : HTML, CSS et JavaScript natifs, sans framework ni serveur.</p>
</header>
{picture('about', '', '(width >= 48rem) 42rem, 100vw')}
<section class="l-section u-flow" id="ia" aria-labelledby="ia-title">
<h2 id="ia-title">Comment fonctionne l'IA locale</h2>
<p>Chrome intègre des modèles de langage qui tournent sur l'appareil. Agora utilise uniquement les API stables :</p>
<ul>
<li><strong>Summarizer</strong> : résumé des arguments de chaque camp ;</li>
<li><strong>LanguageModel</strong> (Prompt API) : steelman, adversaire de l'Arène, juge et coach ;</li>
<li><strong>LanguageDetector</strong> et <strong>Translator</strong> : traduction d'un argument en anglais ou en arabe.</li>
</ul>
<p>Le site vérifie d'abord que chaque API existe, puis sa disponibilité. Les boutons IA n'apparaissent que si le modèle peut fonctionner. Une session est créée au clic, la réponse s'affiche progressivement, un bouton Stop l'interrompt, puis la session est détruite.</p>
</section>
<section class="l-section u-flow" id="confidentialite" aria-labelledby="conf-title">
<h2 id="conf-title">Confidentialité</h2>
<p>Aucune requête n'est envoyée à un serveur d'IA. Aucune donnée personnelle ne quitte votre appareil : l'email du formulaire n'est jamais transmis. Pas de cookie, pas de mesure d'audience.</p>
</section>
<section class="l-section u-flow" aria-labelledby="compat-title">
<h2 id="compat-title">Compatibilité</h2>
<table>
<caption class="u-visually-hidden">Fonctions disponibles selon le navigateur</caption>
<thead><tr><th scope="col">Fonction</th><th scope="col">Chrome récent (ordinateur)</th><th scope="col">Autres navigateurs</th></tr></thead>
<tbody>
<tr><th scope="row">Lecture, filtres, vote, formulaire</th><td>Oui</td><td>Oui</td></tr>
<tr><th scope="row">IA locale</th><td>Selon l'appareil</td><td>Repli statique</td></tr>
<tr><th scope="row">Transitions de page</th><td>Oui</td><td>Navigation classique</td></tr>
<tr><th scope="row">Hors ligne (PWA)</th><td>Oui</td><td>Oui</td></tr>
</tbody>
</table>
</section>
<section class="l-section u-flow" aria-labelledby="faq-title">
<h2 id="faq-title">Questions fréquentes</h2>
{items}
</section>
<section class="l-section u-flow" id="accessibilite" aria-labelledby="a11y-title">
<h2 id="a11y-title">Déclaration d'accessibilité</h2>
<p>Agora vise le niveau AA des WCAG 2.2 : navigation complète au clavier, lien d'évitement, focus visible, contrastes d'au moins 4,5:1 dans les deux thèmes, cibles d'au moins 24 × 24 px, textes alternatifs, annonces <code>aria-live</code> pour les contenus dynamiques et respect de <code>prefers-reduced-motion</code>. Pour et Contre sont toujours signalés par une icône et un libellé, jamais par la couleur seule.</p>
</section>
<section class="l-section u-flow" aria-labelledby="credits-title">
<h2 id="credits-title">Crédits</h2>
<p>Conception et intégration : Mohamed Trigui, ESC Sfax, 2026–2027. Polices Fraunces et Inter (licence SIL OFL). Illustrations générées par script dans la palette du projet. Code produit avec l'aide de Claude (voir le rapport IA).</p>
</section>
</div>
</main>
"""
    page("a-propos.html", "a-propos", "À propos · Agora", "Fonctionnement de l'IA locale, confidentialité, compatibilité et accessibilité d'Agora.", main)


def build_offline():
    main = f"""<main id="contenu" class="l-main">
<div class="l-container c-offline">
{icon('offline')}
<h1>Vous êtes hors ligne</h1>
<p class="u-lead">Cette page n'est pas encore en cache. Les pages déjà visitées restent disponibles.</p>
<div class="l-cluster"><a class="c-button c-button--primary" href="index.html">Accueil</a><a class="c-button" href="debats.html">Motions</a></div>
</div>
</main>
"""
    page("offline.html", "offline", "Hors ligne · Agora", "Page affichée quand Agora est hors connexion.", main)


if __name__ == "__main__":
    for build in (build_index, build_debats, build_debat, build_arene, build_proposer, build_apropos, build_offline):
        build()
    print("7 pages built")

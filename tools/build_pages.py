"""Build the 10 static HTML pages from one shared shell + data/motions.json.

How it works: header, navigation, footer and the icon sprite are written once here and
inserted into every page. The starting debates from data/motions.json are copied into the
HTML (cards, fallback thread, demo match, leaderboard) so the whole site is readable
without JavaScript. The generated .html files are ordinary static HTML.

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
THEMES_ALL = {**THEMES, "culture": "Culture", "sport": "Sport", "health": "Health"}
MOTIONS = DATA["motions"]
BY_ID = {m["id"]: m for m in MOTIONS}
SEED_ARGS = [{**a, "side": s, "debate_id": m["id"], "debate_title": m["title"]} for m in MOTIONS for s in ("pro", "con") for a in m[s]]

NAV = [
    ("index.html", "Home", "home", "logo"),
    ("debats.html", "Debates", "debates", "chat"),
    ("proposer.html", "Start a debate", "start", "pen"),
    ("observatoire.html", "Observatory", "observatory", "scale"),
]
NAV_MORE = [
    ("arene.html", "Practice room", "arena", "trophy"),
    ("profil.html", "My profile", "profile", "users"),
    ("moderation.html", "Moderation", "moderation", "lock"),
    ("a-propos.html", "About", "about", "info"),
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


def banner(name):
    return picture(f"banner-{name}", "", "(width >= 75rem) 75rem, 100vw", w=1200, h=480, cls="c-page-banner")


def pct(m):
    t = m["votes"]["pro"] + m["votes"]["con"]
    return round(100 * m["votes"]["pro"] / t) if t else 50


def divided(m):
    t = m["votes"]["pro"] + m["votes"]["con"]
    return 1 - abs(m["votes"]["pro"] - m["votes"]["con"]) / t if t else 0


def meter(m):
    p = pct(m)
    return (
        f'<div class="c-meter" data-meter><div class="c-meter__bar" role="img" aria-label="For {p}%, Against {100 - p}%">'
        f'<span class="c-meter__fill" style="--pro: {p}%"></span></div><div class="c-meter__labels" aria-hidden="true">'
        f'<span class="c-meter__label c-meter__label--pro">{icon("pro")} For {p}%</span>'
        f'<span class="c-meter__label c-meter__label--con">{icon("con")} Against {100 - p}%</span></div></div>'
    )


def status_badge(m):
    if m["status"] == "open":
        return f'<span class="c-badge c-badge--open">{icon("chat")} Open</span>'
    return f'<span class="c-badge c-badge--closed">{icon("lock")} Closed</span>'


def avatar(pseudo, i=0, size="sm"):
    initials = "".join(w[0] for w in pseudo.replace("_", " ").replace(".", " ").split()[:2]).upper()
    return f'<span class="c-avatar c-avatar--{size}" style="--hue: {(i * 47) % 360}" aria-hidden="true">{escape(initials)}</span>'


def card(m, heading="h3"):
    n = len(m["pro"]) + len(m["con"])
    return f"""<li class="c-motion-card-wrap">
<article class="c-motion-card">
{picture('motion-' + m['id'], '', '(width >= 64rem) 22rem, (width >= 40rem) 50vw, 100vw')}
<div class="c-motion-card__body">
<div class="c-motion-card__meta"><span class="c-badge">{escape(THEMES[m['theme']])}</span>{status_badge(m)}</div>
<{heading} class="c-motion-card__title"><a href="debat.html?id={m['id']}" style="view-transition-name: motion-{m['id']}">{escape(m['title'])}</a></{heading}>
{meter(m)}
<p class="c-motion-card__count">{icon('users')} {n} arguments · {m['votes']['pro'] + m['votes']['con']} stances</p>
</div>
</article>
</li>"""


def head(title, desc, page):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="theme-color" content="#F8F6F1" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0E1520" media="(prefers-color-scheme: dark)">
<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/icons/icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="preload" href="assets/fonts/fraunces-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/main.css">
<script>
  if (location.protocol === 'file:') {{
    document.addEventListener('DOMContentLoaded', () => document.querySelector('[data-file-warning]')?.removeAttribute('hidden'));
  }} else {{
    document.documentElement.classList.add('js');
  }}
  try {{ const t = JSON.parse(localStorage.getItem('hiwar:theme')); if (t) document.documentElement.dataset.theme = t; if (JSON.parse(localStorage.getItem('hiwar:data-saver'))) document.documentElement.classList.add('is-data-saver'); }} catch (e) {{}}
</script>
<script type="module" src="js/main.js"></script>
</head>
<body class="l-page" data-page="{page}">
{SPRITE}
"""


def header(page):
    link = lambda href, label, key, ic: (f'<li{" class=\"c-nav__item--mobile\"" if key == "profile" else ""}><a class="c-nav__link" href="{href}"{" aria-current=\"page\"" if key == page else ""}>'
                                         f'{icon(ic)}<span>{label}</span></a></li>')
    items = "\n".join(link(*n) for n in NAV)
    more = "\n".join(link(*n) for n in NAV_MORE)
    return f"""<a class="c-skip-link" href="#contenu">Skip to content</a>
<header class="c-header">
<div class="l-container c-header__inner">
<a class="c-logo" href="index.html">{icon('logo')}<span>Hiwar <span class="c-logo__ar" lang="ar">حوار</span></span></a>
<nav class="c-nav" aria-label="Main navigation" data-nav>
<ul class="c-nav__list" role="list">
{items}
<li class="c-nav__toggle-item"><button class="c-nav__link c-nav__toggle" type="button" aria-expanded="false" aria-controls="nav-more" data-nav-toggle>{icon('menu')}<span data-nav-label>More</span></button></li>
</ul>
<ul class="c-nav__more" id="nav-more" role="list">
{more}
</ul>
</nav>
<a class="c-me-link u-js-only" href="profil.html" data-me-link><span class="c-avatar c-avatar--sm" aria-hidden="true">?</span><span class="c-me-link__name">My profile</span></a>
<button class="c-button c-button--ghost c-button--icon c-theme-toggle" type="button" aria-pressed="false" aria-label="Switch to dark theme" data-theme-toggle>
<svg class="u-icon c-theme-toggle__sun" aria-hidden="true" focusable="false"><use href="#i-sun"></use></svg>
<svg class="u-icon c-theme-toggle__moon" aria-hidden="true" focusable="false"><use href="#i-moon"></use></svg>
</button>
</div>
</header>
<div class="c-mode-banner" data-mode-banner hidden></div>
<div class="c-file-warning" data-file-warning hidden><div class="l-container">{icon('alert')} <span><strong>Opened as a file:</strong> interactive features are off. Run <code>python3 -m http.server 8000</code> in the project folder and open <a href="http://localhost:8000">localhost:8000</a>, or use the online version.</span></div></div>
"""


FOOTER = f"""<footer class="c-footer">
<div class="l-container">
<div class="c-footer__grid">
<div>
<p class="c-logo">{icon('logo')}<span>Hiwar <span class="c-logo__ar" lang="ar">حوار</span></span></p>
<p class="u-muted"><strong>Debate, don't fight.</strong> <span lang="ar" dir="rtl">نتناقشو، ما نتخاصموش</span></p><p class="u-muted">Tunisia's open debate square: argue with sources, in Derja, Arabic, French or English, without an account and without insults.</p>
<p><button class="c-button c-button--small c-button--ghost u-js-only" type="button" aria-pressed="false" data-saver>{icon('offline')} Data saver</button></p>
</div>
<div>
<h2 class="c-footer__title">Explore</h2>
<ul class="c-footer__list" role="list">
<li><a href="debats.html">All debates</a></li>
<li><a href="proposer.html">Start a debate</a></li>
<li><a href="observatoire.html">Observatory</a></li>
<li><a href="arene.html">Practice room</a></li>
</ul>
</div>
<div>
<h2 class="c-footer__title">Community</h2>
<ul class="c-footer__list" role="list">
<li><a href="profil.html">Profiles and leaderboard</a></li>
<li><a href="moderation.html">Moderation and public log</a></li>
<li><a href="a-propos.html#charter">Debate charter</a></li>
<li><a href="a-propos.html#privacy">Privacy</a></li>
</ul>
</div>
</div>
<p class="c-footer__legal">Made in Sfax · Web integration project: Mohamed Trigui, ESC Sfax, 2026–2027. Starting debates and usernames are fictional.</p>
</div>
</footer>
<div class="u-visually-hidden" aria-live="polite" data-announcer></div>
<div class="c-toasts" role="status" aria-live="polite" data-toasts></div>
</body>
</html>
"""


def page(name, key, title, desc, main):
    (ROOT / name).write_text(head(title, desc, key) + header(key) + main + FOOTER, encoding="utf-8")


def page_head(eyebrow, title, lead, banner_name=None):
    art = banner(banner_name) if banner_name else ""
    return f"""<header class="c-page-head">
{art}
<p class="u-eyebrow">{eyebrow}</p>
<h1>{title}</h1>
<p class="u-lead">{lead}</p>
</header>"""


def tabs():
    items = [("hot", "Trending", "ai"), ("new", "New", "history"), ("divided", "Divided", "scale"), ("active", "Active", "chat")]
    return '<fieldset class="c-tabs" data-sort-tabs><legend class="u-visually-hidden">Sort debates</legend>' + "".join(
        f'<label class="c-tabs__tab"><input type="radio" name="sort" value="{v}"{" checked" if v == "hot" else ""}>{icon(ic)} {label}</label>'
        for v, label, ic in items
    ) + "</fieldset>"


def leaderboard_items():
    totals = {}
    for a in SEED_ARGS:
        t = totals.setdefault(a["author"], {"pseudo": a["author"], "votes": 0})
        t["votes"] += a["votes"]
    rows = sorted(totals.values(), key=lambda t: -t["votes"])[:8]
    return "\n".join(
        f'<li class="c-leaderboard__item">{avatar(t["pseudo"], i)}<strong>{escape(t["pseudo"])}</strong><span class="u-muted">{t["votes"]} convinced</span></li>'
        for i, t in enumerate(rows)
    )


GEN_LABEL = {"genz": "Gen Z", "millennial": "Millennials", "genx": "Gen X", "senior": "58+"}


def generations(m):
    rows = []
    for k, (p, c) in m.get("breakdown", {}).items():
        v = round(100 * p / (p + c)) if p + c else 50
        rows.append(f'<li class="c-bars__row"><span class="c-bars__label"><span>{GEN_LABEL[k]}</span><span>For {v}%</span></span>'
                    f'<span class="c-meter__bar" aria-hidden="true"><span class="c-meter__fill" style="--pro: {v}%"></span></span></li>')
    return f'<ul class="c-bars" role="list">{"".join(rows)}</ul>'


def gap(m):
    b = m["breakdown"]
    genz = round(100 * b["genz"][0] / sum(b["genz"]))
    older = round(100 * (b["genx"][0] + b["senior"][0]) / (sum(b["genx"]) + sum(b["senior"])))
    return genz, older, abs(genz - older)


def build_index():
    trending = "\n".join(card(m) for m in MOTIONS if m.get("trending"))
    activity = "\n".join(
        f'<li class="c-activity__item">{avatar(a["author"], i)}<div class="u-flow" style="--flow-space: var(--space-1)">'
        f'<p class="c-activity__meta"><strong>{escape(a["author"])}</strong> <span class="c-badge c-badge--{a["side"]}">{icon(a["side"])} {"For" if a["side"] == "pro" else "Against"}</span> '
        f'<a href="debat.html?id={a["debate_id"]}">{escape(a["debate_title"])}</a></p><p>{escape(a["text"][:170])}…</p></div></li>'
        for i, a in enumerate(sorted(SEED_ARGS, key=lambda a: -a["votes"])[:4])
    )
    div_rows = "\n".join(
        f'<li class="c-bars__row"><span class="c-bars__label"><a href="debat.html?id={m["id"]}">{escape(m["title"])}</a><span>{round(divided(m) * 100)}%</span></span>'
        f'<span class="c-bars__track" aria-hidden="true"><span class="c-bars__fill" style="--value: {round(divided(m) * 100)}%"></span></span></li>'
        for m in sorted(MOTIONS, key=lambda m: -divided(m))[:3]
    )
    voices = "".join(avatar(n, i, "md") for i, n in enumerate(sorted(set(a['author'] for a in SEED_ARGS))))
    themes = "\n".join(
        f'<li><a class="c-theme-tile" href="debats.html?theme={k}">{picture("theme-" + k, "", "(width >= 64rem) 12rem, 45vw")}<span>{escape(v)}</span></a></li>'
        for k, v in THEMES_ALL.items()
    )
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
<section class="c-hero l-hero" aria-labelledby="hero-title">
<div>
<p class="u-eyebrow">Tunisia's debate square · <span lang="ar">ساحة الحوار</span></p>
<h1 id="hero-title">Debate, <em>don't fight.</em></h1>
<p class="c-hero__translation" lang="ar" dir="rtl">نتناقشو، ما نتخاصموش</p>
<p class="u-lead">From the bac to the price of water, from Sfax to Tataouine: open a debate, defend your side with sources, rebut, and say so when someone changed your mind. Every generation, every region, no account.</p>
<div class="c-hero__actions">
<a class="c-button c-button--primary" href="debats.html">See the debates {icon('arrow')}</a>
<a class="c-button" href="proposer.html">{icon('pen')} Start a debate</a>
</div>
</div>
{picture('hero', 'A blue studded Sidi Bou Said door in a whitewashed wall under pink bougainvillea', '(width >= 64rem) 34rem, 100vw', eager=True)}
</section>
<section class="c-voices l-section" aria-label="Voices" style="margin-block-start: var(--space-6)">
<span class="c-voices__stack">{voices}</span>
<p><strong>{len(set(a['author'] for a in SEED_ARGS))} voices</strong> from every generation are debating right now. <a href="debats.html">Join them</a>.</p>
</section>
<section class="l-section" aria-labelledby="trending-title" data-reveal>
<div class="l-section__head"><h2 id="trending-title">What Tunisia is debating</h2><a href="debats.html">All debates {icon('arrow')}</a></div>
<ul class="l-grid l-grid--3" role="list" data-home-trending>
{trending}
</ul>
</section>
<div class="l-section l-sidebar l-sidebar--end">
<section aria-labelledby="live-title" data-reveal>
<div class="l-section__head"><h2 id="live-title">Happening now</h2></div>
<ul class="c-activity" role="list" data-home-activity aria-live="polite">
{activity}
</ul>
</section>
<aside class="l-stack" aria-labelledby="divided-title" data-reveal>
<section class="c-guidelines">
<h2 class="h4" id="divided-title">{icon('scale')} Most divided</h2>
<p class="u-muted">100% means a perfect tie between For and Against.</p>
<ul class="c-bars" role="list" data-home-divided>
{div_rows}
</ul>
</section>
<section class="c-guidelines">
{picture('banner-observatory', '', '20rem', w=1200, h=480, cls='c-aside-art')}
<h2 class="h4">{icon('history')} The Observatory</h2>
<p>How Gen Z and their parents disagree, coast versus interior, and which arguments really change minds.</p>
<p><a class="c-button c-button--small" href="observatoire.html">Explore the data {icon('arrow')}</a></p>
</section>
</aside>
</div>
<section class="l-section" aria-labelledby="themes-title" data-reveal>
<div class="l-section__head"><h2 id="themes-title">Browse by theme</h2></div>
<ul class="c-theme-grid" role="list">
{themes}
</ul>
</section>
<section class="l-section" aria-labelledby="how-title" data-reveal>
<div class="l-section__head"><h2 id="how-title">How it works</h2></div>
<ol class="l-steps" role="list">
<li class="c-step"><h3>Take a stance</h3><p>Pick For or Against. Your stance is anonymous; you may add your generation and governorate to show how Tunisia thinks.</p></li>
<li class="c-step"><h3>Argue, rebut</h3><p>In Derja, Arabic, French or English. At least 80 characters, a source if you can. Reply to a specific argument to rebut it.</p></li>
<li class="c-step"><h3>Change your mind</h3><p>Convinced? Say “Changed my mind”. Here, changing your mind is a sign of strength, not weakness.</p></li>
</ol>
</section>
<section class="l-section c-band l-split" aria-labelledby="arena-title" data-reveal>
<div class="u-flow">
<p class="u-eyebrow">Practice room</p>
<h2 id="arena-title">Shy to post? Rehearse first.</h2>
<p>Practise privately before facing real people: three rounds against a sparring partner that runs on your device, then tips to sharpen your arguments. Nothing is published.</p>
<p><a class="c-button" href="arene.html">Open the practice room {icon('arrow')}</a></p>
</div>
{picture('arena', '', '(width >= 64rem) 26rem, 100vw')}
</section>
<section class="l-section c-promise" aria-labelledby="promise-title" data-reveal>
{icon('lock')}
<div>
<h2 id="promise-title">Speak freely, respect everyone</h2>
<p>No account, no email, no phone number, no ads: a username created on your device is enough. Debate ideas and policies, never named individuals.</p>
<ul role="list">
<li>{icon('check')} No sign-up</li>
<li>{icon('check')} Public moderation log</li>
<li>{icon('check')} Open, anonymous data</li>
<li>{icon('check')} Light on mobile data</li>
</ul>
</div>
</section>
</div>
</main>
"""
    page("index.html", "home", "Hiwar حوار: Tunisia's debate square",
         "Hiwar, the open Tunisian platform for debating ideas across generations and regions: no account, sourced arguments, transparent moderation.", main)


def filters_form(prefix):
    themes = "\n".join(f'<label class="c-choice"><input type="radio" name="theme" value="{k}">{escape(v)}</label>' for k, v in THEMES_ALL.items())
    return f"""<form class="c-filters__form l-stack" action="debats.html" method="get" role="search" data-filters>
<div class="c-field">
<label class="c-field__label" for="{prefix}-q">Search debates</label>
<input class="c-field__control" id="{prefix}-q" name="q" type="search" placeholder="e.g. nuclear" autocomplete="off">
</div>
<fieldset class="c-choices">
<legend>Theme</legend>
<label class="c-choice"><input type="radio" name="theme" value="" checked>All</label>
{themes}
</fieldset>
<button class="c-button c-button--primary" type="submit">{icon('filter')} Apply</button>
</form>"""


def build_debats():
    cards = "\n".join(card(m, "h2") for m in MOTIONS)
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
{page_head("Debates", "All debates", "Motions opened by the community. Sort by trending, newest, most divided or most active; filter by theme; start your own.", "debates")}
<div class="c-explore-bar">
{tabs()}
<p class="u-js-only"><a class="c-button c-button--primary" href="proposer.html">{icon('pen')} Start a debate</a></p>
</div>
<div class="l-sidebar">
<aside class="l-sidebar__aside" aria-labelledby="filters-title">
<h2 id="filters-title" class="u-visually-hidden">Filters</h2>
<button class="c-button c-filters__toggle u-js-only" type="button" popovertarget="filters-popover">{icon('filter')} Filters</button>
<div class="c-filters c-filters--inline">{filters_form('f')}</div>
<div class="c-popover c-popover--sheet" id="filters-popover" popover>
<div class="c-dialog__head"><h2 class="h3">Filters</h2><button class="c-button c-button--ghost c-button--icon" type="button" popovertarget="filters-popover" popovertargetaction="hide" aria-label="Close filters">{icon('close')}</button></div>
{filters_form('p')}
</div>
</aside>
<section aria-labelledby="results-title">
<h2 id="results-title" class="u-visually-hidden">Results</h2>
<p class="c-results-count" data-results-count aria-live="polite">{len(MOTIONS)} debates</p>
<ul class="l-grid" role="list" data-motion-list>
{cards}
</ul>
<p class="c-empty" data-empty hidden>No debate matches. <a href="proposer.html">Start it!</a></p>
</section>
</div>
</div>
</main>
"""
    page("debats.html", "debates", "Debates · Hiwar", "All Hiwar debates: trending, new, divided, by theme.", main)


def argument(a, side, i=0):
    return f"""<li class="c-argument c-argument--{side}" data-argument-id="{a['id']}">
<div class="c-argument__head"><span class="c-byline">{avatar(a['author'], i)}{escape(a['author'])}</span></div>
<p class="c-argument__text">{escape(a['text'])}</p>
<div class="c-argument__footer"><span>{icon('thumb')} {a['votes']} convinced</span></div>
</li>"""


def build_debat():
    m = MOTIONS[0]
    links = "\n".join(f'<li><a href="debat.html?id={x["id"]}">{escape(x["title"])}</a></li>' for x in MOTIONS)
    pro = "\n".join(argument(a, "pro", i) for i, a in enumerate(m["pro"]))
    con = "\n".join(argument(a, "con", i + 4) for i, a in enumerate(m["con"]))
    sources = "\n".join(f'<li><a href="{s["url"]}" rel="noopener">{escape(s["title"])}</a></li>' for s in m["sources"])
    main = f"""<div class="c-progress" aria-hidden="true"></div>
<main id="contenu" class="l-main">
<div class="l-container">
<noscript>
<div class="c-noscript">
<p><strong>JavaScript is off:</strong> this page shows the sample debate below, read-only. Other debates:</p>
<ul>
{links}
</ul>
</div>
</noscript>
<article data-detail data-detail-id="{m['id']}">
<nav class="c-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="index.html">Home</a></li><li><a href="debats.html">Debates</a></li><li aria-current="page" data-crumb>{escape(m['title'])}</li></ol></nav>
<header class="c-detail-head">
<div class="l-stack">
<div class="c-motion-card__meta" data-detail-meta><span class="c-badge">{escape(THEMES[m['theme']])}</span>{status_badge(m)}</div>
<h1 data-detail-title style="view-transition-name: motion-{m['id']}">{escape(m['title'])}</h1>
<p class="u-muted" data-detail-byline>Starting debate from the Hiwar team.</p>
</div>
<section class="c-vote c-stance" aria-labelledby="stance-title" data-stance>
<h2 id="stance-title" class="h4">Where do you stand?</h2>
<div data-detail-meter>{meter(m)}</div>
<div class="c-stance__buttons u-js-only">
<button class="c-button c-button--small" type="button" aria-pressed="false" data-side="pro">{icon('pro')} For</button>
<button class="c-button c-button--small" type="button" aria-pressed="false" data-side="con">{icon('con')} Against</button>
</div>
<p class="u-muted" data-stance-status>Your stance is anonymous.</p>
<div class="c-spark u-js-only" data-spark></div>
<p class="u-no-js-only u-muted">Taking a stance requires JavaScript.</p>
</section>
</header>
<div data-detail-image>{picture('motion-' + m['id'], '', '(width >= 75rem) 75rem, 100vw', cls='c-detail-hero')}</div>
<p class="c-note c-sensitive" data-sensitive-note hidden>{icon('alert')} <span><strong>Sensitive topic.</strong> Opinions here touch values and identities. Debate the idea, never a person, a region or a religion.</span></p>
<div class="l-split">
<section class="u-flow" aria-labelledby="context-title">
<h2 id="context-title">Context</h2>
<p data-detail-context>{escape(m['context'])}</p>
<h3 class="h4">Moderators' summary</h3>
<p class="c-summary" data-detail-summary>{escape(m['summary'])}</p>
</section>
<section class="c-guidelines" aria-labelledby="gen-title">
<h2 class="h4" id="gen-title">{icon('users')} How generations stand</h2>
<div data-breakdown>{generations(m)}</div>
</section>
</div>
<div class="c-note u-mt-6" data-mod-bar hidden></div>
<div class="l-debate l-debate--two l-section">
<section class="c-side c-side--pro" aria-labelledby="for-title">
<h2 class="c-side__title" id="for-title">{icon('pro')} For <span class="c-badge" data-count="pro">{len(m['pro'])}</span></h2>
<ul class="l-stack" role="list" data-side-list="pro">
{pro}
</ul>
</section>
<section class="c-side c-side--con" aria-labelledby="against-title">
<h2 class="c-side__title" id="against-title">{icon('con')} Against <span class="c-badge" data-count="con">{len(m['con'])}</span></h2>
<ul class="l-stack" role="list" data-side-list="con">
{con}
</ul>
</section>
</div>
<details class="c-accordion c-ai-tools l-section" data-ai-details>
<summary class="c-accordion__summary">Optional helpers: summary and the other side's best case (on-device AI)</summary>
<div class="c-accordion__body">
<section class="c-ai-panel" aria-labelledby="ai-title" data-ai-panel>
<div class="c-ai-panel__head">
<h3 id="ai-title" class="h4">{icon('ai')} Helpers</h3>
<button class="c-button c-button--ghost c-button--icon u-js-only" type="button" popovertarget="why-ai" aria-label="Why AI?">{icon('info')}</button>
</div>
<div class="c-popover" id="why-ai" popover>
<h3 class="h4">Why AI?</h3>
<p>A small model runs in Chrome, on your device. It can summarise a long thread or state the other side's best case. It never votes, never posts, and never decides who is right: people do.</p>
</div>
<p class="c-ai-panel__unsupported" data-ai-unsupported>{icon('info')} <span>AI features turn on in a recent Chrome with built-in AI. Meanwhile, here is the summary.</span></p>
<div class="c-ai-panel__actions" data-ai-actions hidden>
<button class="c-button c-button--ai c-button--small" type="button" data-ai-summarize hidden>{icon('ai')} Summarise both sides</button>
<button class="c-button c-button--ai c-button--small" type="button" data-ai-steelman hidden>{icon('scale')} Steelman the other side</button>
<button class="c-button c-button--small" type="button" data-ai-stop hidden>{icon('stop')} Stop</button>
</div>
<div class="c-ai-progress" data-ai-progress hidden><label for="ai-progress-bar">Downloading the model</label><progress id="ai-progress-bar" max="1" value="0"></progress></div>
<div class="c-ai-output" aria-live="polite" aria-busy="false" data-ai-output></div>
</section>
</div>
</details>
<section class="c-composer-card l-section u-js-only" aria-labelledby="composer-title" data-composer>
<h2 id="composer-title" class="h3">{icon('pen')} Add an argument</h2>
<form class="c-form" novalidate data-argument-form>
<fieldset class="c-choices">
<legend>Your side</legend>
<label class="c-choice"><input type="radio" name="side" value="pro" required>{icon('pro')} For</label>
<label class="c-choice"><input type="radio" name="side" value="con">{icon('con')} Against</label>
</fieldset>
<div class="c-field">
<label class="c-field__label" for="composer-body">Your argument</label>
<textarea class="c-field__control" id="composer-body" name="body" rows="4" required minlength="80" maxlength="1200" aria-describedby="composer-hint composer-error"></textarea>
<p class="c-field__hint" id="composer-hint" data-char-count>At least 80 characters: one idea, a justification, an example if possible.</p>
<p class="c-field__error" id="composer-error"></p>
</div>
<div class="c-field">
<label class="c-field__label" for="composer-source">Source (URL, optional)</label>
<input class="c-field__control" id="composer-source" name="source" type="url" placeholder="https://">
</div>
<div class="c-composer__actions">
<button class="c-button c-button--ai c-button--small" type="button" data-coach-inline hidden>{icon('ai')} Check my tone</button>
<button class="c-button c-button--primary" type="submit">{icon('send')} Post</button>
</div>
<div class="c-ai-output" aria-live="polite" aria-busy="false" data-coach-inline-output></div>
</form>
</section>
<div class="l-section l-split">
<section class="u-flow" aria-labelledby="sources-title">
<h2 id="sources-title">Sources</h2>
<ul class="c-sources" data-detail-sources>
{sources}
</ul>
</section>
<section class="u-flow" aria-labelledby="next-title">
<h2 id="next-title">What next?</h2>
<div class="l-cluster">
<a class="c-button" href="arene.html?motion={m['id']}" data-detail-arena>{icon('chat')} Train in the Arena</a>
<button class="c-button u-js-only" type="button" popovertarget="share">{icon('share')} Share</button>
<button class="c-button c-button--ghost u-js-only" type="button" data-report-debate>{icon('alert')} Report this debate</button>
</div>
<div class="c-popover" id="share" popover>
<h3 class="h4">Share this debate</h3>
<ul class="c-share-list" role="list">
<li><button class="c-button c-button--small" type="button" data-share-copy>{icon('copy')} Copy link</button></li>
<li><button class="c-button c-button--small" type="button" data-share-native hidden>{icon('share')} Share…</button></li>
</ul>
</div>
</section>
</div>
</article>
</div>
<dialog class="c-dialog" aria-labelledby="report-title" data-report-dialog>
<form class="c-dialog__inner" method="dialog" data-report-form>
<div class="c-dialog__head"><h2 id="report-title" class="h3">{icon('alert')} Report</h2>
<button type="submit" value="cancel" class="c-button c-button--ghost c-button--icon" aria-label="Cancel">{icon('close')}</button></div>
<p>Only report what breaks the <a href="a-propos.html#charter">charter</a>. Disagreement is not a reason.</p>
<fieldset class="c-choices">
<legend>Reason</legend>
<label class="c-choice"><input type="radio" name="reason" value="Insult or personal attack" checked>Insult</label>
<label class="c-choice"><input type="radio" name="reason" value="Spam or advertising">Spam</label>
<label class="c-choice"><input type="radio" name="reason" value="Seriously false information">False information</label>
<label class="c-choice"><input type="radio" name="reason" value="Off topic">Off topic</label>
</fieldset>
<div class="c-dialog__actions"><button type="submit" value="cancel" class="c-button">Cancel</button><button type="submit" value="confirm" class="c-button c-button--primary">Report</button></div>
</form>
</dialog>
<dialog class="c-dialog" aria-labelledby="summary-title" data-summary-dialog>
<form class="c-dialog__inner" method="dialog" data-summary-form>
<div class="c-dialog__head"><h2 id="summary-title" class="h3">Official summary</h2>
<button type="submit" value="cancel" class="c-button c-button--ghost c-button--icon" aria-label="Cancel">{icon('close')}</button></div>
<div class="c-field"><label class="c-field__label" for="summary-text">Summary text (neutral, both sides)</label>
<textarea class="c-field__control" id="summary-text" name="summary" rows="6" maxlength="1500"></textarea></div>
<div class="c-dialog__actions"><button type="submit" value="cancel" class="c-button">Cancel</button><button type="submit" value="confirm" class="c-button c-button--primary">Publish summary</button></div>
</form>
</dialog>
</main>
"""
    page("debat.html", "debate", "Debate · Hiwar", "An Hiwar debate: For and Against arguments, rebuttals, opinion curve and on-device AI assistant.", main)


def build_arene():
    demo_m = BY_ID[DEMO["motion"]]
    options = "\n".join(f'<option value="{m["id"]}">{escape(m["title"])}</option>' for m in MOTIONS)
    bubbles = []
    for i, r in enumerate(DEMO["rounds"], 1):
        bubbles.append(f'<li class="c-bubble c-bubble--user"><span class="c-bubble__who">{icon("users")} You · round {i}</span>{escape(r["user"])}</li>')
        bubbles.append(f'<li class="c-bubble c-bubble--ai"><span class="c-bubble__who">{icon("ai")} AI opponent</span>{escape(r["ai"])}</li>')
    v = DEMO["verdict"]
    rows = "\n".join(
        f'<li class="c-scorecard__row"><span>{label}</span><meter min="0" max="10" low="4" high="7" optimum="10" value="{v[k]}">{v[k]}/10</meter><span class="c-scorecard__value">{v[k]}/10</span></li>'
        for k, label in (("logic", "Logic"), ("evidence", "Evidence"), ("clarity", "Clarity"), ("respect", "Respect"))
    )
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
{page_head("Practice room", "Rehearse before you post", "A private sparring session for shy debaters: three rounds against an on-device partner, then tips. Nothing is published; real debates happen between people.")}
<form class="c-arena-setup u-js-only" data-arena-setup>
<div class="c-field">
<label class="c-field__label" for="arena-motion">Motion</label>
<select class="c-field__control" id="arena-motion" name="motion">
{options}
</select>
</div>
<fieldset class="c-choices">
<legend>Your side</legend>
<label class="c-choice"><input type="radio" name="side" value="pro" checked>{icon('pro')} For</label>
<label class="c-choice"><input type="radio" name="side" value="con">{icon('con')} Against</label>
</fieldset>
<button class="c-button c-button--primary" type="submit" data-arena-start>{icon('ai')} Start</button>
<p class="c-ai-panel__unsupported" data-ai-unsupported>{icon('info')} <span>The AI opponent needs Chrome's built-in AI. Without it, you can replay the demo match.</span></p>
<div class="c-ai-progress" data-ai-progress hidden><label for="arena-progress">Downloading the model</label><progress id="arena-progress" max="1" value="0"></progress></div>
</form>
<div class="l-arena l-section">
<section aria-labelledby="thread-title">
<h2 id="thread-title" class="h3" data-arena-heading>Demo match: {escape(demo_m['title'])}</h2>
<p class="u-muted" data-arena-sub>You defend the Against side. This match was written by hand to show how a game unfolds.</p>
<ol class="c-chat u-mt-4" aria-live="polite" aria-busy="false" data-arena-thread>
{chr(10).join(bubbles)}
</ol>
<form class="c-composer" data-arena-composer hidden>
<div class="c-field">
<label class="c-field__label" for="arena-input">Your argument</label>
<textarea class="c-field__control" id="arena-input" name="message" rows="4" minlength="20" required aria-describedby="arena-hint"></textarea>
<p class="c-field__hint" id="arena-hint">At least 20 characters. Stay respectful: the judge also scores tone.</p>
</div>
<div class="c-composer__actions">
<button class="c-button" type="button" data-arena-stop hidden>{icon('stop')} Stop</button>
<button class="c-button c-button--primary" type="submit">{icon('send')} Send</button>
</div>
</form>
<p class="c-ai-label">{icon('ai')} Generated by on-device AI — may contain mistakes</p>
</section>
<aside class="l-stack" aria-labelledby="score-title">
<div class="c-scoreboard-wrap">
<section class="c-scoreboard" aria-labelledby="score-title">
<h2 class="c-scoreboard__title" id="score-title">Scoreboard</h2>
<div class="c-stat"><span class="c-stat__label">Round</span><span class="c-stat__value" data-arena-round>3/3</span></div>
<div class="c-stat"><span class="c-stat__label">Your side</span><span class="c-stat__value" data-arena-side>Against</span></div>
<ol class="c-rounds" role="list" aria-label="Round progress" data-arena-rounds>
<li class="c-rounds__item" data-state="done">1</li><li class="c-rounds__item" data-state="done">2</li><li class="c-rounds__item" data-state="done">3</li>
</ol>
<button class="c-button c-button--ai u-js-only" type="button" data-arena-verdict>{icon('scale')} See the judge's scorecard</button>
</section>
</div>
<section class="c-guidelines" aria-labelledby="demo-verdict-title">
<h2 class="h4" id="demo-verdict-title">Demo match verdict</h2>
<ul class="c-scorecard" role="list">
{rows}
</ul>
<p>{escape(v['feedback'])}</p>
</section>
<section class="c-guidelines" aria-labelledby="history-title">
<h2 class="h4" id="history-title">{icon('history')} History</h2>
<ol class="c-history" data-arena-history><li class="c-history__item">No match saved on this device yet.</li></ol>
</section>
</aside>
</div>
</div>
<dialog class="c-dialog" aria-labelledby="judge-title" data-judge-dialog>
<div class="c-dialog__inner">
<div class="c-dialog__head"><h2 id="judge-title" class="h3">{icon('scale')} Judge's scorecard</h2>
<form method="dialog"><button type="submit" class="c-button c-button--ghost c-button--icon" aria-label="Close the scorecard">{icon('close')}</button></form></div>
<ul class="c-scorecard" role="list" data-judge-scores></ul>
<p data-judge-feedback></p>
<p class="c-ai-label" data-judge-label>{icon('ai')} Generated by on-device AI — may contain mistakes</p>
<form method="dialog" class="c-dialog__actions"><button type="submit" class="c-button c-button--primary">Close</button></form>
</div>
</dialog>
</main>
"""
    page("arene.html", "arena", "Practice room · Hiwar", "Rehearse privately in 3 rounds against an on-device sparring partner before debating real people.", main)


def build_proposer():
    themes = "\n".join(f'<option value="{k}">{escape(v)}</option>' for k, v in THEMES_ALL.items())
    tick = '<svg class="u-icon c-field__tick" aria-hidden="true" focusable="false"><use href="#i-check"></use></svg>'
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
{page_head("Contribute", "Start a debate", "A good motion is a closed, clear and arguable question. Open the floor with your first argument.", "start")}
<div class="l-sidebar l-sidebar--end">
<form class="c-form" action="proposer.html" method="get" novalidate data-proposal-form>
<p class="c-status" role="status" data-form-status></p>
<p class="c-note u-js-only" data-identity-note>{icon('users')} <span>You will post under your username. <a href="profil.html">Change it</a></span></p>
<fieldset class="c-fieldset">
<legend>The motion</legend>
<div class="c-field">
<label class="c-field__label" for="title">Question <span class="c-field__required" aria-hidden="true">*</span></label>
<input class="c-field__control" id="title" name="title" type="text" required minlength="10" maxlength="160" pattern=".*\\?\\s*$" aria-describedby="title-hint title-error" placeholder="Should we… ?">
{tick}
<p class="c-field__hint" id="title-hint">10 to 160 characters, ending with “?”.</p>
<p class="c-field__error" id="title-error"></p>
</div>
<div class="c-field">
<label class="c-field__label" for="theme">Theme <span class="c-field__required" aria-hidden="true">*</span></label>
<select class="c-field__control" id="theme" name="theme" required aria-describedby="theme-error">
<option value="">Choose a theme…</option>
{themes}
</select>
<p class="c-field__error" id="theme-error"></p>
</div>
<div class="c-field">
<label class="c-field__label" for="context">Context</label>
<textarea class="c-field__control" id="context" name="context" rows="3" maxlength="1500" aria-describedby="context-hint"></textarea>
<p class="c-field__hint" id="context-hint">Optional: what is it about, why now?</p>
</div>
</fieldset>
<fieldset class="c-fieldset">
<legend>Your opening argument</legend>
<fieldset class="c-choices" aria-describedby="side-error">
<legend>Side <span class="c-field__required" aria-hidden="true">*</span></legend>
<label class="c-choice"><input type="radio" name="side" value="pro" required>{icon('pro')} For</label>
<label class="c-choice"><input type="radio" name="side" value="con">{icon('con')} Against</label>
<p class="c-field__error" id="side-error"></p>
</fieldset>
<div class="c-field">
<label class="c-field__label" for="argument">Argument <span class="c-field__required" aria-hidden="true">*</span></label>
<textarea class="c-field__control" id="argument" name="argument" rows="6" required minlength="80" maxlength="1200" aria-describedby="argument-hint argument-count argument-error"></textarea>
{tick}
<p class="c-field__hint" id="argument-hint">At least 80 characters: one idea, a justification, an example if possible.</p>
<p class="c-field__hint" id="argument-count" aria-live="polite" data-char-count></p>
<p class="c-field__error" id="argument-error"></p>
</div>
<div class="c-field">
<label class="c-field__label" for="source">Source (URL)</label>
<input class="c-field__control" id="source" name="source" type="url" placeholder="https://" aria-describedby="source-hint source-error">
{tick}
<p class="c-field__hint" id="source-hint">Optional but recommended: sourced arguments convince more.</p>
<p class="c-field__error" id="source-error"></p>
</div>
</fieldset>
<section class="c-ai-panel" aria-labelledby="coach-title" data-coach hidden>
<div class="c-ai-panel__head"><h2 id="coach-title">{icon('ai')} AI coach</h2></div>
<p class="u-muted">Check your tone and spot possible fallacies before posting. The analysis runs on your device.</p>
<div class="c-ai-panel__actions">
<button class="c-button c-button--ai c-button--small" type="button" data-coach-run>{icon('ai')} Analyse my argument</button>
<button class="c-button c-button--small" type="button" data-coach-stop hidden>{icon('stop')} Stop</button>
</div>
<div class="c-ai-progress" data-ai-progress hidden><label for="coach-progress">Downloading the model</label><progress id="coach-progress" max="1" value="0"></progress></div>
<div class="c-ai-output" aria-live="polite" aria-busy="false" data-coach-output></div>
<div class="c-ai-panel__actions" data-coach-choice hidden>
<button class="c-button c-button--small c-button--primary" type="button" data-coach-accept>{icon('check')} Use the suggestion</button>
<button class="c-button c-button--small" type="button" data-coach-ignore>Ignore</button>
</div>
</section>
<label class="c-checkbox"><input type="checkbox" name="sensitive" id="sensitive"><span>This topic touches values, religion or identity: show a <strong>sensitive topic</strong> notice.</span></label>
<label class="c-checkbox"><input type="checkbox" name="consent" id="consent" required aria-describedby="consent-error"><span>I follow the <a href="a-propos.html#charter">debate charter</a> and agree that my contribution is published under my username. <span class="c-field__required" aria-hidden="true">*</span></span></label>
<p class="c-field__error" id="consent-error"></p>
<p><button class="c-button c-button--primary" type="submit">{icon('send')} Publish the debate</button></p>
<noscript><p class="u-muted">Without JavaScript, the browser checks the fields but nothing is published.</p></noscript>
</form>
<aside class="l-sidebar__aside l-stack" aria-labelledby="rules-title">
<section class="c-guidelines">
<h2 class="h4" id="rules-title">A good motion</h2>
<ol>
<li>A closed question: you can answer For or Against.</li>
<li>One topic, phrased neutrally.</li>
<li>Check it does not already exist (Debates page).</li>
<li>Attack ideas, never people.</li>
<li>Cite sources when you state a fact.</li>
</ol>
</section>
<section class="c-guidelines c-sensitive">
<h2 class="h4">{icon('alert')} Red lines</h2>
<ul>
<li>No named individuals: debate policies, not people.</li>
<li>No regionalism (jihawiya): no region is better or worse.</li>
<li>No attacks on anyone's religion or beliefs.</li>
<li>No defamation or unverified accusations.</li>
</ul>
</section>
<details class="c-accordion">
<summary class="c-accordion__summary">The most common fallacies</summary>
<div class="c-accordion__body u-flow">
<p><strong>Straw man</strong>: distorting the other side's argument to refute it more easily.</p>
<p><strong>Ad hominem</strong>: attacking the person instead of the idea.</p>
<p><strong>Slippery slope</strong>: claiming without evidence that a measure will lead to disaster.</p>
<p><strong>False dilemma</strong>: presenting two options as the only ones possible.</p>
</div>
</details>
<section class="c-guidelines">
<h2 class="h4">Example motions</h2>
<ul>
<li>Should Ramadan working hours apply all year?</li>
<li>Should cafés reserve non-smoking spaces?</li>
<li>Should students get cheaper mobile data?</li>
</ul>
</section>
</aside>
</div>
</div>
</main>
"""
    page("proposer.html", "start", "Start a debate · Hiwar", "Open a new debate on Hiwar with your first argument, checked by an on-device AI coach.", main)


def build_profil():
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
<div data-profile-head>
{page_head("Profile", "Profiles and leaderboard", "No account on Hiwar: your profile is a username created on this device. It counts your arguments, the “Convincing” votes and the minds you changed.", "profile")}
</div>
<noscript><p class="c-noscript">Your personal profile requires JavaScript. Here is the leaderboard of the starting debates.</p></noscript>
<div class="l-sidebar l-sidebar--end">
<div class="l-stack" style="--stack-gap: var(--space-6)">
<section class="c-guidelines u-js-only" data-profile-edit hidden aria-labelledby="edit-title">
<h2 class="h4" id="edit-title">Edit my profile</h2>
<form class="c-form" novalidate data-profile-form>
<div class="c-field"><label class="c-field__label" for="pseudo">Username</label>
<input class="c-field__control" id="pseudo" name="pseudo" type="text" required minlength="2" maxlength="32" autocomplete="nickname" aria-describedby="pseudo-hint"><p class="c-field__hint" id="pseudo-hint">2 to 32 characters. Avoid your real name.</p></div>
<div class="c-field"><label class="c-field__label" for="bio">Bio</label>
<textarea class="c-field__control" id="bio" name="bio" rows="3" maxlength="280"></textarea></div>
<div class="c-field"><label class="c-field__label" for="generation">Generation (optional)</label>
<select class="c-field__control" id="generation" name="generation" aria-describedby="demo-hint"><option value="">Prefer not to say</option></select></div>
<div class="c-field"><label class="c-field__label" for="region">Governorate (optional)</label>
<select class="c-field__control" id="region" name="region" aria-describedby="demo-hint"><option value="">Prefer not to say</option></select>
<p class="c-field__hint" id="demo-hint">Only used in anonymous totals (“How generations stand”, Observatory). Never shown next to your stances.</p></div>
<p><button class="c-button c-button--primary" type="submit">{icon('check')} Save</button></p>
</form>
</section>
<section aria-labelledby="args-title" data-profile-args-section hidden>
<h2 class="h3" id="args-title">Arguments</h2>
<ul class="c-activity" role="list" data-profile-args></ul>
</section>
</div>
<aside class="l-stack" aria-labelledby="board-title">
<section class="c-guidelines">
<h2 class="h4" id="board-title">{icon('trophy')} Leaderboard</h2>
<p class="u-muted">By minds changed, then “Convincing” votes.</p>
<ol class="c-leaderboard" data-leaderboard>
{leaderboard_items()}
</ol>
</section>
</aside>
</div>
</div>
</main>
"""
    page("profil.html", "profile", "Profile · Hiwar", "Pseudonymous profiles and the leaderboard of Hiwar debaters.", main)


def build_observatoire():
    themes = {}
    for m in MOTIONS:
        t = themes.setdefault(m["theme"], {"pro": 0, "con": 0, "debates": 0})
        t["pro"] += m["votes"]["pro"]
        t["con"] += m["votes"]["con"]
        t["debates"] += 1
    rows = "\n".join(
        f'<li class="c-bars__row"><span class="c-bars__label"><span>{escape(THEMES[k])} ({v["debates"]})</span><span>For {round(100 * v["pro"] / (v["pro"] + v["con"]))}%</span></span>'
        f'<span class="c-meter__bar" aria-hidden="true"><span class="c-meter__fill" style="--pro: {round(100 * v["pro"] / (v["pro"] + v["con"]))}%"></span></span></li>'
        for k, v in sorted(themes.items())
    )
    top = "\n".join(
        f'<li class="c-quote-card"><p>{escape(a["text"][:200])}…</p><p class="c-activity__meta"><strong>{escape(a["author"])}</strong> · {a["votes"]} convinced · <a href="debat.html?id={a["debate_id"]}">{escape(a["debate_title"])}</a></p></li>'
        for a in sorted(SEED_ARGS, key=lambda a: -a["votes"])[:4]
    )
    opinions = sum(m["votes"]["pro"] + m["votes"]["con"] for m in MOTIONS)
    gap_items = "\n".join(
        f'<li class="c-gap"><a href="debat.html?id={m["id"]}">{escape(m["title"])}</a><span class="c-gap__bars">'
        f'<span class="c-gap__row"><span>Gen Z</span><span class="c-bars__track" aria-hidden="true"><span class="c-bars__fill c-bars__fill--genz" style="--value: {g[0]}%"></span></span><strong>{g[0]}%</strong></span>'
        f'<span class="c-gap__row"><span>42+</span><span class="c-bars__track" aria-hidden="true"><span class="c-bars__fill" style="--value: {g[1]}%"></span></span><strong>{g[1]}%</strong></span></span>'
        f'<span class="u-muted">Gap: {g[2]} points (share For)</span></li>'
        for m, g in sorted(((m, gap(m)) for m in MOTIONS), key=lambda x: -x[1][2])[:6]
    )
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
{page_head("Observatory", "How Tunisia thinks", "Hiwar's open data, aggregated and anonymous: where opinion leans, what divides, and above all which arguments actually change minds.", "observatory")}
<section aria-labelledby="figures-title">
<h2 id="figures-title" class="u-visually-hidden">Key figures</h2>
<div class="c-stats" data-obs-totals>
<div class="c-stat"><span class="c-stat__label">Debates</span><span class="c-stat__value">{len(MOTIONS)}</span></div>
<div class="c-stat"><span class="c-stat__label">Arguments</span><span class="c-stat__value">{len(SEED_ARGS)}</span></div>
<div class="c-stat"><span class="c-stat__label">Stances taken</span><span class="c-stat__value">{opinions}</span></div>
<div class="c-stat"><span class="c-stat__label">Minds changed</span><span class="c-stat__value">0</span></div>
</div>
</section>
<div class="l-section l-split">
<section class="c-guidelines" aria-labelledby="by-theme-title">
<h2 class="h3" id="by-theme-title">{icon('scale')} Opinion by theme</h2>
<ul class="c-bars" role="list" data-obs-themes>
{rows}
</ul>
</section>
<section class="c-guidelines" aria-labelledby="shifts-title">
<h2 class="h3" id="shifts-title">{icon('history')} Where minds change</h2>
<p class="u-muted">Conversion rate = minds changed ÷ stances taken.</p>
<ol class="c-bars" data-obs-shifts><li class="u-muted">Live data requires JavaScript.</li></ol>
</section>
</div>
<section class="l-section" aria-labelledby="gap-title">
<div class="l-section__head"><h2 id="gap-title">The generation gap</h2></div>
<p class="u-lead">Share of “For” among Gen Z versus people aged 42 and over, on the most divisive debates.</p>
<ul class="l-grid u-mt-4" role="list" data-obs-gap>{gap_items}</ul>
</section>
<section class="l-section" aria-labelledby="convincing-title">
<div class="l-section__head"><h2 id="convincing-title">The most convincing arguments</h2></div>
<ol class="l-grid" data-obs-convincing>
{top}
</ol>
</section>
<section class="l-section c-promise" aria-labelledby="open-title">
{icon('book')}
<div class="u-flow">
<h2 id="open-title">Open data</h2>
<p>Download the aggregated debates (stances, arguments, division scores) for your presentations or theses. No personal data: only usernames and totals.</p>
<div class="l-cluster u-js-only"><button class="c-button c-button--primary" type="button" data-export="csv">{icon('copy')} Export CSV</button><button class="c-button" type="button" data-export="json">{icon('copy')} Export JSON</button></div>
<p class="u-muted" data-obs-updated></p>
</div>
</section>
</div>
</main>
"""
    page("observatoire.html", "observatory", "Observatory · Hiwar", "Open, anonymous data on how opinions move in Hiwar debates.", main)


def build_moderation():
    main = f"""<main id="contenu" class="l-main">
<div class="l-container">
{page_head("Moderation", "Moderation in full view", "Three reports automatically hide a post. Volunteer moderators review, restore or confirm, and every decision is published in the log below.", "moderation")}
<div class="l-sidebar l-sidebar--end">
<div class="l-stack" style="--stack-gap: var(--space-6)">
<section class="c-guidelines u-js-only" aria-labelledby="join-title" data-mod-join hidden>
<h2 class="h4" id="join-title">{icon('lock')} Moderator area</h2>
<p>Debate clubs and teachers receive a moderator code. Enter it to get the role on this device.</p>
<form class="c-form" novalidate data-mod-form>
<div class="c-field"><label class="c-field__label" for="mod-code">Moderator code</label>
<input class="c-field__control" id="mod-code" name="code" type="text" required autocomplete="off" spellcheck="false" aria-describedby="mod-code-hint">
<p class="c-field__hint" id="mod-code-hint">For the project demo: <code>HIWAR-MOD-2026</code>.</p></div>
<p><button class="c-button c-button--primary" type="submit">Become a moderator</button></p>
</form>
</section>
<section aria-labelledby="queue-title" data-mod-queue-section hidden>
<div class="l-section__head"><h2 id="queue-title" class="h3">{icon('alert')} Report queue</h2><button class="c-button c-button--small" type="button" data-mod-refresh>{icon('history')} Refresh</button></div>
<ul class="l-stack" role="list" data-mod-queue></ul>
</section>
<section aria-labelledby="log-title">
<h2 id="log-title" class="h3">{icon('book')} Public moderation log</h2>
<ol class="c-log u-mt-4" data-mod-log><li class="c-log__item"><span></span><span class="u-muted">The log loads with JavaScript.</span></li></ol>
</section>
</div>
<aside class="l-sidebar__aside l-stack" aria-labelledby="mod-rules-title">
<section class="c-guidelines">
<h2 class="h4" id="mod-rules-title">What moderators do</h2>
<ul>
<li>Hide or restore reported content.</li>
<li>Dismiss abusive reports.</li>
<li>Close, reopen or pin a debate.</li>
<li>Write the neutral official summary.</li>
<li>Block a spamming device (read-only).</li>
</ul>
</section>
<section class="c-guidelines">
<h2 class="h4">What they never do</h2>
<ul>
<li>Remove an opinion because they disagree.</li>
<li>Edit a participant's text.</li>
<li>Act without leaving a trace in the log.</li>
</ul>
</section>
</aside>
</div>
</div>
</main>
"""
    page("moderation.html", "moderation", "Moderation · Hiwar", "Moderator area and public moderation log of Hiwar.", main)


def build_apropos():
    faq = [
        ("Do I need an account?", "No. On your first visit, your device creates a username and a secret key kept in the browser. Clearing the site's data starts you over with a new username."),
        ("Who can read my contributions?", "In this prototype, only people using the same browser: there is no server. Your username and texts are shown; your For/Against stances stay anonymous and only count in totals."),
        ("How does moderation work?", "Three reports hide a post. Volunteer moderators (clubs, teachers) review and decide; every decision is published in the moderation log."),
        ("What does “Changed my mind” mean?", "It is Hiwar's strongest signal: you declare that an argument made you switch sides. Your stance flips and the author is credited on the leaderboard."),
        ("Does the AI read my texts?", "The AI assistants (summary, steelman, tone coach, Arena) run in Chrome, on your device. No text is sent to an AI service."),
        ("Does the site work offline?", "Yes, after a first visit: pages, data and your contributions are stored on your device."),
    ]
    items = "\n".join(f'<details class="c-accordion"><summary class="c-accordion__summary">{escape(q)}</summary><div class="c-accordion__body"><p>{escape(a)}</p></div></details>' for q, a in faq)
    main = f"""<main id="contenu" class="l-main">
<div class="l-container l-prose">
{page_head("About", "A Tunisian square for ideas", "Hiwar (حوار, “dialogue”) is an open platform where Tunisians of every generation and region debate with arguments and sources. Web integration project: native HTML, CSS and JavaScript, no framework.")}
{picture('about', '', '(width >= 48rem) 42rem, 100vw')}
<section class="l-section u-flow" id="charter" aria-labelledby="charter-title">
<h2 id="charter-title">The debate charter</h2>
<ol>
<li>Attack the idea, never the person.</li>
<li>One idea per argument, justified; a source when you state a fact.</li>
<li>Answer what was written, not a caricature (no straw man).</li>
<li>Acknowledge a good argument, even from the other side: “Changed my mind” is an honour, not a defeat.</li>
<li>No insults, harassment, spam or illegal content.</li>
<li>No named individuals, no regionalism (jihawiya), no attacks on religion, no defamation.</li>
</ol>
</section>
<section class="l-section u-flow" id="tunisia" aria-labelledby="tunisia-title">
<h2 id="tunisia-title">Built for Tunisia</h2>
<ul>
<li><strong>Every language we speak:</strong> write in Derja (Arabic or Latin letters, 3 7 9 included), Standard Arabic, French or English. Right-to-left text is handled automatically.</li>
<li><strong>Every generation:</strong> Gen Z, Millennials, Gen X and elders can declare their generation anonymously, so each debate shows where generations agree and where they part.</li>
<li><strong>Every region:</strong> the optional governorate field shows how the coast and the interior see things, without ever exposing anyone.</li>
<li><strong>Safety first:</strong> no account, no phone number, no email, no server. Tunisian law punishes defamation and false information online (including Decree-Law 2022-54), so the charter asks you to debate ideas and policies, not people, and to cite sources.</li>
<li><strong>Light on data:</strong> mobile-first pages and a <em>Data saver</em> switch (footer) that hides decorative images.</li>
</ul>
</section>
<section class="l-section u-flow" id="how" aria-labelledby="how-title">
<h2 id="how-title">How it works</h2>
<p>Hiwar has no server. Pages are static HTML, readable without JavaScript. With JavaScript, the starting debates are loaded from a JSON file with <code>fetch()</code> and saved in your browser (<code>localStorage</code>); every new debate, argument, vote, report and moderation action updates that local copy, with the same rules a server would enforce: length, banned words, posting limits, closed debates. This prototype shows the full experience on one device; sharing debates between users would need a server, which the course excludes.</p>
</section>
<section class="l-section u-flow" id="ai" aria-labelledby="ai-title">
<h2 id="ai-title">People first, AI in the background</h2>
<p>Hiwar is about people talking to people. A few optional helpers run on your device and stay folded away: a thread summary (<strong>Summarizer</strong>), the other side's best case and a tone check before you post (<strong>LanguageModel</strong>), translation into French or Arabic (<strong>LanguageDetector</strong>, <strong>Translator</strong>), and a private practice room. They never vote, never post and never judge public debates.</p>
</section>
<section class="l-section u-flow" id="privacy" aria-labelledby="privacy-title">
<h2 id="privacy-title">Privacy</h2>
<p>No email, no password, no cookie, no analytics, no server: everything you write stays in your browser until you clear the site's data or press <em>Reset data</em>. The Observatory only shows totals.</p>
</section>
<section class="l-section u-flow" aria-labelledby="compat-title">
<h2 id="compat-title">Compatibility</h2>
<table>
<caption class="u-visually-hidden">Features by browser</caption>
<thead><tr><th scope="col">Feature</th><th scope="col">Recent Chrome (desktop)</th><th scope="col">Other browsers</th></tr></thead>
<tbody>
<tr><th scope="row">Debate, vote, report, moderate</th><td>Yes</td><td>Yes</td></tr>
<tr><th scope="row">On-device AI assistants</th><td>Depends on device</td><td>Hidden</td></tr>
<tr><th scope="row">Page transitions</th><td>Yes</td><td>Classic navigation</td></tr>
<tr><th scope="row">Offline reading (PWA)</th><td>Yes</td><td>Yes</td></tr>
</tbody>
</table>
</section>
<section class="l-section u-flow" aria-labelledby="faq-title">
<h2 id="faq-title">Frequently asked questions</h2>
{items}
</section>
<section class="l-section u-flow" id="accessibility" aria-labelledby="a11y-title">
<h2 id="a11y-title">Accessibility statement</h2>
<p>Hiwar targets WCAG 2.2 level AA: full keyboard navigation, skip link, visible focus, contrast of at least 4.5:1 in both themes, targets of at least 24 × 24 px, alt text, <code>aria-live</code> announcements for new content and respect for <code>prefers-reduced-motion</code>. For and Against always come with an icon and a label, never colour alone.</p>
</section>
<section class="l-section u-flow" aria-labelledby="credits-title">
<h2 id="credits-title">Credits</h2>
<p>Design and development: Mohamed Trigui, ESC Sfax, 2026–2027. Fraunces and Inter fonts (SIL OFL). Artwork generated by script in the project palette. Code produced with Claude's help (see the AI report).</p>
</section>
</div>
</main>
"""
    page("a-propos.html", "about", "About · Hiwar", "Charter, how it works, privacy, AI and accessibility of Hiwar.", main)


def build_offline():
    main = f"""<main id="contenu" class="l-main">
<div class="l-container c-offline">
{icon('offline')}
<h1>You are offline</h1>
<p class="u-lead">This page is not cached yet. Pages you already visited remain available.</p>
<div class="l-cluster"><a class="c-button c-button--primary" href="index.html">Home</a><a class="c-button" href="debats.html">Debates</a></div>
</div>
</main>
"""
    page("offline.html", "offline", "Offline · Hiwar", "Page shown when Hiwar is offline.", main)


if __name__ == "__main__":
    for build in (build_index, build_debats, build_debat, build_arene, build_proposer, build_profil,
                  build_observatoire, build_moderation, build_apropos, build_offline):
        build()
    print("10 pages built")

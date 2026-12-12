"""Generate the zoning wireframes (docs/maquettes/*.svg).

Comment ça marche : chaque page est décrite comme une pile de rangées.
Une rangée = (hauteur, [colonnes]). Une colonne = (libellé, fraction de largeur)
ou (liste de (libellé, hauteur), fraction) pour empiler plusieurs zones dans
une même colonne (ex. barre latérale de filtres). Le script dessine des boîtes
grises étiquetées, sans style, pour le cahier des charges.

Run: python3 tools/generate_maquettes.py
"""
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parent.parent / "docs" / "maquettes"
GAP = 12
PAD = 16

HEADER_M = (56, [("Header : logo · bouton menu · thème", 1)])
HEADER_D = (64, [("Header : logo · navigation (6 liens) · bouton thème", 1)])
FOOTER_M = (96, [("Footer : liens · confidentialité · crédits", 1)])
FOOTER_D = (80, [("Footer : liens · confidentialité · crédits", 1)])

PAGES = {
    "accueil": {
        "title": "Accueil (index.html)",
        "mobile": [
            HEADER_M,
            (220, [("Hero : h1 « Débattre mieux, pas plus fort » · accroche · 2 CTA", 1)]),
            (140, [("Image hero (LCP, fetchpriority=high)", 1)]),
            (40, [("h2 Débats tendance", 1)]),
            (150, [("Carte motion 1", 1)]),
            (150, [("Carte motion 2", 1)]),
            (150, [("Carte motion 3", 1)]),
            (230, [("Comment ça marche : 3 étapes empilées", 1)]),
            (150, [("Appel à l'Arène (bandeau + CTA)", 1)]),
            (120, [("Promesse confidentialité (IA locale)", 1)]),
            FOOTER_M,
        ],
        "desktop": [
            HEADER_D,
            (320, [("Hero texte : h1 · accroche · 2 CTA", 0.55), ("Image hero (LCP)", 0.45)]),
            (40, [("h2 Débats tendance", 1)]),
            (190, [("Carte motion 1", 1 / 3), ("Carte motion 2", 1 / 3), ("Carte motion 3", 1 / 3)]),
            (170, [("Étape 1 : Choisir", 1 / 3), ("Étape 2 : Argumenter", 1 / 3), ("Étape 3 : Progresser", 1 / 3)]),
            (160, [("Appel à l'Arène : texte + CTA", 0.6), ("Illustration", 0.4)]),
            (120, [("Promesse confidentialité", 1)]),
            FOOTER_D,
        ],
    },
    "debats": {
        "title": "Motions (debats.html)",
        "mobile": [
            HEADER_M,
            (90, [("h1 Motions · intro", 1)]),
            (56, [("Bouton « Filtres » (ouvre un popover)", 1)]),
            (48, [("Recherche (formulaire GET ?q=)", 1)]),
            (30, [("Compteur de résultats (aria-live)", 1)]),
            (170, [("Carte : titre · badge thème · jauge Pour/Contre · nb arguments", 1)]),
            (170, [("Carte motion", 1)]),
            (170, [("Carte motion", 1)]),
            (60, [("… 8 cartes au total", 1)]),
            FOOTER_M,
        ],
        "desktop": [
            HEADER_D,
            (90, [("h1 Motions · intro", 1)]),
            (520, [([("Filtres (aside)", 40), ("Recherche", 56), ("Thème : boutons radio", 180),
                      ("Statut : ouvert / clos", 110), ("Bouton Appliquer (sans JS)", 56)], 0.25),
                    ([("Compteur de résultats", 30), ("Grille de cartes 3 colonnes (auto-fill minmax 18rem)", 200),
                      ("Rangée 2", 120), ("Rangée 3", 100)], 0.75)]),
            FOOTER_D,
        ],
    },
    "debat": {
        "title": "Détail (debat.html?id=)",
        "mobile": [
            (8, [("", 1)]),
            HEADER_M,
            (36, [("Fil d'Ariane", 1)]),
            (120, [("h1 Motion · badge thème · statut · jauge", 1)]),
            (110, [("Contexte", 1)]),
            (150, [("Panneau IA : résumer · steelman · traduire (si dispo)", 1)]),
            (40, [("h2 Pour (icône + libellé)", 1)]),
            (200, [("Arguments Pour (pseudo · votes)", 1)]),
            (40, [("h2 Contre (icône + libellé)", 1)]),
            (200, [("Arguments Contre", 1)]),
            (90, [("Vote local Pour / Contre", 1)]),
            (90, [("Sources · partager (popover)", 1)]),
            FOOTER_M,
        ],
        "desktop": [
            (8, [("Barre de progression de lecture (scroll-driven)", 1)]),
            HEADER_D,
            (36, [("Fil d'Ariane", 1)]),
            (130, [("h1 Motion · badge · statut · jauge", 0.7), ("Vote local", 0.3)]),
            (100, [("Contexte", 1)]),
            (340, [([("h2 Pour", 40), ("Arguments Pour", 280)], 0.36),
                   ([("h2 Contre", 40), ("Arguments Contre", 280)], 0.36),
                   ([("Panneau IA (aside)", 40), ("Résumé · steelman · traduction", 280)], 0.28)]),
            (110, [("Synthèse rédigée", 0.6), ("Sources · partager", 0.4)]),
            FOOTER_D,
        ],
    },
    "arene": {
        "title": "Arène (arene.html)",
        "mobile": [
            HEADER_M,
            (80, [("h1 Arène · intro", 1)]),
            (150, [("Réglages : motion · camp · bouton Commencer", 1)]),
            (90, [("Tableau de score : manche 1/3 · camp", 1)]),
            (300, [("Fil de discussion (aria-live) : toi ↔ adversaire IA", 1)]),
            (110, [("Zone de saisie + Envoyer + Stop", 1)]),
            (120, [("Historique des matchs (localStorage)", 1)]),
            (60, [("<dialog> Fiche du juge IA (scores 0–10)", 1)]),
            FOOTER_M,
        ],
        "desktop": [
            HEADER_D,
            (80, [("h1 Arène · intro", 1)]),
            (520, [([("Réglages", 120), ("Fil de discussion", 260), ("Zone de saisie", 100)], 0.66),
                   ([("Tableau de score (container query)", 180), ("Historique", 180), ("Démo enregistrée", 120)], 0.34)]),
            (60, [("<dialog> Fiche du juge IA", 1)]),
            FOOTER_D,
        ],
    },
    "proposer": {
        "title": "Proposer (proposer.html)",
        "mobile": [
            HEADER_M,
            (80, [("h1 Proposer un argument", 1)]),
            (60, [("Règles (details repliable)", 1)]),
            (420, [("Formulaire : nom · email · motion · camp · argument ≥ 80 car. · source · consentement", 1)]),
            (130, [("Coach IA : ton + sophismes (si dispo)", 1)]),
            (56, [("Bouton Envoyer", 1)]),
            (40, [("Statut (aria-live)", 1)]),
            FOOTER_M,
        ],
        "desktop": [
            HEADER_D,
            (80, [("h1 Proposer un argument", 1)]),
            (560, [([("Formulaire (fieldsets)", 400), ("Coach IA", 100)], 0.62),
                   ([("Aside : règles du débat respectueux", 260), ("Exemple d'argument", 160)], 0.38)]),
            (60, [("<dialog> Confirmation d'envoi", 1)]),
            FOOTER_D,
        ],
    },
    "a-propos": {
        "title": "À propos (a-propos.html)",
        "mobile": [
            HEADER_M,
            (80, [("h1 À propos", 1)]),
            (160, [("Comment fonctionne l'IA locale", 1)]),
            (110, [("Confidentialité", 1)]),
            (110, [("Compatibilité navigateurs (tableau)", 1)]),
            (220, [("FAQ : <details> × 6", 1)]),
            (100, [("Déclaration d'accessibilité", 1)]),
            (80, [("Crédits", 1)]),
            FOOTER_M,
        ],
        "desktop": [
            HEADER_D,
            (80, [("h1 À propos (colonne unique ≈ 70ch)", 1)]),
            (140, [("", 0.15), ("Comment fonctionne l'IA locale", 0.7), ("", 0.15)]),
            (110, [("", 0.15), ("Confidentialité · compatibilité", 0.7), ("", 0.15)]),
            (200, [("", 0.15), ("FAQ <details>", 0.7), ("", 0.15)]),
            (110, [("", 0.15), ("Accessibilité · crédits", 0.7), ("", 0.15)]),
            FOOTER_D,
        ],
    },
    "profil": {
        "title": "Profil (profil.html)",
        "mobile": [HEADER_M, (240, [("En-tête profil : avatar · pseudo · badges · 4 statistiques", 1)]),
                   (280, [("Modifier : pseudo · bio · génération · gouvernorat (facultatifs)", 1)]),
                   (220, [("Mes arguments", 1)]), (220, [("Classement", 1)]), FOOTER_M],
        "desktop": [HEADER_D, (200, [("En-tête profil : avatar · pseudo · badges · statistiques", 1)]),
                    (420, [([("Modifier le profil", 220), ("Mes arguments", 180)], 0.66), ("Classement (aside)", 0.34)]), FOOTER_D],
    },
    "observatoire": {
        "title": "Observatoire (observatoire.html)",
        "mobile": [HEADER_M, (120, [("Bannière + h1 « How Tunisia thinks »", 1)]), (150, [("Chiffres clés (grille)", 1)]),
                   (200, [("Opinion par thème", 1)]), (200, [("Où l'on change d'avis", 1)]), (240, [("Fossé générationnel", 1)]),
                   (200, [("Arguments les plus convaincants", 1)]), (100, [("Données ouvertes : CSV / JSON", 1)]), FOOTER_M],
        "desktop": [HEADER_D, (140, [("Bannière + h1", 1)]), (100, [("Chiffres clés", 1)]),
                    (220, [("Opinion par thème", 0.5), ("Où l'on change d'avis", 0.5)]), (220, [("Fossé générationnel (cartes)", 1)]),
                    (200, [("Arguments les plus convaincants", 1)]), (90, [("Données ouvertes", 1)]), FOOTER_D],
    },
    "moderation": {
        "title": "Modération (moderation.html)",
        "mobile": [HEADER_M, (120, [("Bannière + h1", 1)]), (160, [("Code modérateur (si membre)", 1)]),
                   (260, [("File de signalements (si modérateur)", 1)]), (220, [("Journal public", 1)]), (160, [("Règles", 1)]), FOOTER_M],
        "desktop": [HEADER_D, (140, [("Bannière + h1", 1)]),
                    (480, [([("Code / file de signalements", 260), ("Journal public", 200)], 0.66), ("Règles des modérateurs (aside)", 0.34)]), FOOTER_D],
    },
    "offline": {
        "title": "Hors ligne (offline.html)",
        "mobile": [
            HEADER_M,
            (220, [("h1 Vous êtes hors ligne · explication · liens en cache", 1)]),
            FOOTER_M,
        ],
        "desktop": [
            HEADER_D,
            (240, [("", 0.2), ("h1 Hors ligne · explication · liens en cache", 0.6), ("", 0.2)]),
            FOOTER_D,
        ],
    },
}


def box(x, y, w, h, label):
    if not label:
        return ""
    fs = 12 if w > 140 else 10
    max_chars = max(8, int((w - 12) / (fs * 0.55)))
    lines, line = [], ""
    for word in label.split(" "):
        if len(line) + len(word) + 1 > max_chars and line:
            lines.append(line)
            line = word
        else:
            line = f"{line} {word}".strip()
    lines.append(line)
    top = y + h / 2 - (len(lines) - 1) * fs * 0.6 + 4
    spans = "".join(
        f'<tspan x="{x + w / 2:.0f}" y="{top + i * fs * 1.2:.0f}">{escape(t)}</tspan>' for i, t in enumerate(lines)
    )
    return (
        f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" fill="#eee" stroke="#555" />'
        f'<text font-size="{fs}" text-anchor="middle" font-family="sans-serif" fill="#222">{spans}</text>'
    )


def render(rows, width, title):
    parts, y = [], PAD + 24
    inner = width - 2 * PAD
    for height, cols in rows:
        x = PAD
        n = len(cols)
        usable = inner - GAP * (n - 1)
        for label, frac in cols:
            w = usable * frac
            if isinstance(label, list):
                sy = y
                for sub_label, sub_h in label:
                    parts.append(box(x, sy, w, sub_h, sub_label))
                    sy += sub_h + GAP
                height = max(height, sy - y - GAP)
            else:
                parts.append(box(x, y, w, height, label))
            x += w + GAP
        y += height + GAP
    total = y + PAD
    head = f'<text x="{PAD}" y="{PAD + 10}" font-size="14" font-family="sans-serif" font-weight="bold">{escape(title)}</text>'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {total:.0f}" width="{width}" '
        f'height="{total:.0f}" role="img" aria-label="{escape(title)}">'
        f'<rect width="100%" height="100%" fill="#fff" />{head}{"".join(parts)}</svg>\n'
    )


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, page in PAGES.items():
        for device, width in (("mobile", 390), ("desktop", 1200)):
            svg = render(page[device], width, f"{page['title']} : {device}")
            (OUT / f"{slug}-{device}.svg").write_text(svg, encoding="utf-8")
    print(f"{len(PAGES) * 2} wireframes written to {OUT}")


if __name__ == "__main__":
    main()

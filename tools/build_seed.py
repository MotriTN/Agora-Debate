"""Generate supabase/seed.sql from data/motions.json (the 8 starting debates).

Comment ça marche : chaque pseudonyme des données devient un profil de démonstration
(sans secret, donc impossible à usurper), chaque motion un débat et chaque argument une
ligne, avec ses votes de départ. Les dates sont étalées sur les derniers jours pour que
les tendances aient l'air vivantes.
Run: python3 tools/build_seed.py
"""
import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data/motions.json").read_text(encoding="utf-8"))


def q(text):
    return "'" + str(text).replace("'", "''") + "'"


authors = sorted({a["author"] for m in data["motions"] for a in m["pro"] + m["con"]})
pid = {name: uuid.uuid5(uuid.NAMESPACE_URL, f"hiwar:{name}") for name in authors}
lines = ["-- Starting data generated par tools/build_seed.py. Run after schema.sql.", "begin;"]
for i, name in enumerate(authors):
    lines.append(f"insert into public.profiles (id, pseudo, hue) values ('{pid[name]}', {q(name)}, {(i * 47) % 360}) on conflict do nothing;")
for d, m in enumerate(data["motions"]):
    age = f"interval '{d * 19 + 6} hours'"
    lines.append(
        "insert into public.debates (id, title, context, theme, status, summary, sources, seed_pro, seed_con, seed_breakdown, created_at) values "
        f"({q(m['id'])}, {q(m['title'])}, {q(m['context'])}, {q(m['theme'])}, {q(m['status'])}, {q(m['summary'])}, "
        f"{q(json.dumps(m['sources'], ensure_ascii=False))}::jsonb, {m['votes']['pro']}, {m['votes']['con']}, {q(json.dumps(m.get('breakdown', {})))}::jsonb, now() - {age}) on conflict do nothing;"
    )
    for side in ("pro", "con"):
        for k, a in enumerate(m[side]):
            lines.append(
                "insert into public.arguments (debate_id, side, body, author, seed_votes, created_at) values "
                f"({q(m['id'])}, '{side}', {q(a['text'])}, '{pid[a['author']]}', {a['votes']}, now() - {age} + interval '{k * 40 + (7 if side == 'con' else 0)} minutes');"
            )
lines.append("commit;")
(ROOT / "supabase/seed.sql").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("seed.sql written")

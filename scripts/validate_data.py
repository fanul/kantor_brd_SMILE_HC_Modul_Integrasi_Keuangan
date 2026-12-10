"""Validasi data BRD: halaman, kebutuhan, pertanyaan, alur, dan tautan antar halaman.

Memeriksa folder sumber/ (teks asli, tidak ikut repo). Buka dulu dengan node scripts/kunci.mjs buka bila belum ada.
Pemakaian: python3 scripts/validate_data.py
"""
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "sumber")
SPECIAL = {"beranda", "alur", "mockup"}
errors = []


def load(name):
    with open(os.path.join(ROOT, "data", name), encoding="utf-8") as f:
        return json.load(f)


def err(msg):
    errors.append(msg)


def main():
    halaman, req, pert, alur = (load(n) for n in ("halaman.json", "kebutuhan.json", "pertanyaan.json", "alur.json"))
    slugs = {p["slug"] for p in halaman}
    if len(slugs) != len(halaman):
        err("slug halaman ganda")
    text = {}
    for p in halaman:
        parts = []
        for f in p["fragmen"]:
            path = os.path.join(ROOT, "halaman", p["slug"], f)
            if not os.path.exists(path):
                err(f"fragmen hilang: {p['slug']}/{f}")
                continue
            parts.append(open(path, encoding="utf-8").read())
        text[p["slug"]] = "\n".join(parts)
    ids = [r["id"] for r in req]
    if len(set(ids)) != len(ids):
        err("id kebutuhan ganda")
    for r in req:
        if r["prio"] not in ("must", "should", "could"):
            err(f"{r['id']}: prio {r['prio']}")
        if r["halaman"] not in slugs:
            err(f"{r['id']}: halaman {r['halaman']} tidak ada")
    placed = [i for t in text.values() for m in re.findall(r'data-ids="([^"]+)"', t) for i in m.split(",")]
    for i in set(ids) - set(placed):
        err(f"{i}: tidak dipasang di halaman mana pun")
    for i in set(placed) - set(ids):
        err(f"{i}: dipasang tetapi tidak ada di kebutuhan.json")
    qids = {q["id"] for q in pert}
    if len(qids) != len(pert):
        err("id pertanyaan ganda")
    for q in pert:
        if q["status"] not in ("terjawab", "sebagian", "terbuka"):
            err(f"{q['id']}: status {q['status']}")
    for r in req:
        for q in r["q"]:
            if q not in qids:
                err(f"{r['id']}: merujuk {q} yang tidak ada")
    for f in alur:
        for s in f["langkah"]:
            for i in s["aturan"]:
                if i not in ids:
                    err(f"alur '{f['judul']}': {i} tidak ada")
    anchors = {s: set(re.findall(r'id="([^"]+)"', t)) | set(ids) | qids for s, t in text.items()}
    for s, t in text.items():
        for slug, a in re.findall(r'href="#/([a-z]+)(?:/([^"]*))?"', t):
            if slug not in slugs | SPECIAL:
                err(f"{s}: tautan ke halaman {slug} yang tidak ada")
            elif a and slug in anchors and a not in anchors[slug]:
                err(f"{s}: tautan #{slug}/{a} tidak punya tujuan")
        for d in re.findall(r'href="(data/[^"]+)"', t):
            if not os.path.exists(os.path.join(ROOT, d)):
                err(f"{s}: berkas {d} tidak ada")
    for e in errors:
        print("x", e)
    print(f"{len(halaman)} halaman, {len(req)} kebutuhan, {len(pert)} pertanyaan, {len(errors)} galat")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())

"""Validasi data BRD: halaman, kebutuhan, pertanyaan, rujukan, use case, sketsa, dan tautan antar halaman.

Memeriksa folder sumber/ (teks asli, tidak ikut repo). Buka dulu dengan node scripts/kunci.mjs buka bila belum ada.
Pemakaian: python3 scripts/validate_data.py

Aturan kebutuhan (struktur redesain):
- Tabel ID hanya di halaman artefak 'kebutuhan': tiap ID di kebutuhan.json dipasang tepat sekali lewat data-ids di sana.
- Halaman modul tidak lagi punya req-slot; tiap ID wajib disebut (mis. "(SPD-14)") minimal sekali di halaman modulnya,
  yaitu halaman pada field "halaman".
"""
import json
import os
import re
import sys

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.environ.get("BRD_SUMBER") or os.path.join(AKAR, "sumber")  # BRD_SUMBER: folder lain untuk uji
SPECIAL = {"beranda", "preview-remunerasi", "preview-sppd", "preview-pelatihan", "audit"}
DAFTAR = "kebutuhan"  # halaman artefak berisi tabel kebutuhan per ID
errors = []


def load(name):
    with open(os.path.join(ROOT, "data", name), encoding="utf-8") as f:
        return json.load(f)


def err(msg):
    errors.append(msg)


def grup_menu():
    """Daftar GROUPS dari js/pages.js, supaya urutan menu hanya ditulis di satu tempat."""
    t = open(os.path.join(AKAR, "js", "pages.js"), encoding="utf-8").read()
    m = re.search(r"export const GROUPS = \[([^\]]*)\]", t)
    return re.findall(r'"([^"]+)"', m.group(1)) if m else []


def polos(html):
    return re.sub(r"<[^>]+>", " ", html)


def cek_halaman(halaman):
    slugs = {p["slug"] for p in halaman}
    if len(slugs) != len(halaman):
        err("slug halaman ganda")
    for s in slugs & SPECIAL:
        err(f"slug {s} bentrok dengan halaman buatan kode")
    grup = grup_menu()
    text = {}
    for p in halaman:
        if grup and p.get("grup") not in grup:
            err(f"{p['slug']}: grup {p.get('grup')} tidak ada di GROUPS (js/pages.js)")
        parts = []
        for f in p["fragmen"]:
            path = os.path.join(ROOT, "halaman", p["slug"], f)
            if not os.path.exists(path):
                err(f"fragmen hilang: {p['slug']}/{f}")
                continue
            parts.append(open(path, encoding="utf-8").read())
        text[p["slug"]] = "\n".join(parts)
    return slugs, text


def cek_kebutuhan(req, slugs, text):
    ids = [r["id"] for r in req]
    if len(set(ids)) != len(ids):
        err("id kebutuhan ganda")
    for r in req:
        if r["prio"] not in ("must", "should", "could"):
            err(f"{r['id']}: prio {r['prio']}")
        if r["halaman"] not in slugs:
            err(f"{r['id']}: halaman {r['halaman']} tidak ada")
    if DAFTAR not in text:
        err(f"halaman {DAFTAR} (daftar kebutuhan per ID) tidak ada di halaman.json")
    placed = [i.strip() for m in re.findall(r'data-ids="([^"]+)"', text.get(DAFTAR, "")) for i in m.split(",") if i.strip()]
    for i in sorted(set(ids) - set(placed)) if DAFTAR in text else []:
        err(f"{i}: tidak dipasang di halaman {DAFTAR}")
    for i in sorted(set(placed) - set(ids)):
        err(f"{i}: dipasang di halaman {DAFTAR} tetapi tidak ada di kebutuhan.json")
    for i in sorted({i for i in placed if placed.count(i) > 1}):
        err(f"{i}: dipasang {placed.count(i)} kali di halaman {DAFTAR}")
    for s, t in text.items():
        if s != DAFTAR and "req-slot" in t:
            err(f"{s}: masih memuat req-slot; tabel ID hanya di halaman {DAFTAR}")
    teks = {s: polos(t) for s, t in text.items()}
    hilang = {}
    for r in req:
        h = r["halaman"]
        if h == DAFTAR or h not in teks:
            continue
        if not re.search(r"\b" + re.escape(r["id"]) + r"\b", teks[h]):
            hilang.setdefault(h, []).append(r["id"])
    for h, xs in hilang.items():
        for i in xs:
            err(f"{i}: tidak disebut di halaman modul {h}")
    return ids


def cek_pertanyaan(pert, req, text):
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
    for s, t in text.items():
        for q in re.findall(r'data-q="([^"]+)"', t):
            if q not in qids:
                err(f"{s}: rujukan pertanyaan {q} tidak ada di pertanyaan.json")
    return qids


def cek_figure(s, t):
    """figure.usecase minimal 3 fungsi dan punya data-kiri; img[data-gb] merujuk PNG yang ada di sumber/gambar/."""
    for attr, isi in re.findall(r'<figure\b([^>]*\bclass="[^"]*\busecase\b[^"]*"[^>]*)>(.*?)</figure>', t, re.S):
        nama = (re.search(r'data-kiri="([^"]*)"', attr) or [None, ""])[1]
        n = len(re.findall(r"<li\b", isi))
        if not nama:
            err(f"{s}: figure.usecase tanpa data-kiri")
        if "uc-kiri" not in isi:
            err(f"{s}: figure.usecase {nama} tanpa ul.uc-kiri")
        if n < 3:
            err(f"{s}: figure.usecase {nama} hanya {n} fungsi (minimal 3)")
        if "data-kanan" in attr and "uc-kanan" not in isi:
            err(f"{s}: figure.usecase {nama} punya data-kanan tanpa ul.uc-kanan")
    for gb in re.findall(r'<img\b[^>]*\bdata-gb="([^"]*)"', t):
        if not re.fullmatch(r"gambar/[a-z0-9-]+\.png", gb):
            err(f"{s}: data-gb {gb} harus berbentuk gambar/<nama>.png")
        elif not os.path.exists(os.path.join(ROOT, gb)):
            err(f"{s}: sketsa {gb} tidak ada di sumber/ (jalankan python3 scripts/ekspor_gambar.py)")
    for isi in re.findall(r'<figure\b[^>]*\bclass="[^"]*\bwf\b[^"]*"[^>]*>(.*?)</figure>', t, re.S):
        if "data-gb=" not in isi:
            err(f"{s}: figure.wf tanpa img[data-gb]")


def cek_tautan(slugs, text, ids, qids):
    anchors = {s: set(re.findall(r'id="([^"]+)"', t)) | set(ids) | qids for s, t in text.items()}
    for s, t in text.items():
        for slug, a in re.findall(r'href="#/([a-z-]+)(?:/([^"]*))?"', t):
            if slug not in slugs | SPECIAL:
                err(f"{s}: tautan ke halaman {slug} yang tidak ada")
            elif a and slug in anchors and a not in anchors[slug]:
                err(f"{s}: tautan #{slug}/{a} tidak punya tujuan")
        for d in re.findall(r'href="(data/[^"]+)"', t):
            if not os.path.exists(os.path.join(ROOT, d)):
                err(f"{s}: berkas {d} tidak ada")
        cek_figure(s, t)


def main():
    halaman, req, pert = (load(n) for n in ("halaman.json", "kebutuhan.json", "pertanyaan.json"))
    slugs, text = cek_halaman(halaman)
    ids = cek_kebutuhan(req, slugs, text)
    qids = cek_pertanyaan(pert, req, text)
    cek_tautan(slugs, text, ids, qids)
    for e in errors:
        print("x", e)
    print(f"{len(halaman)} halaman, {len(req)} kebutuhan, {len(pert)} pertanyaan, {len(errors)} error")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())

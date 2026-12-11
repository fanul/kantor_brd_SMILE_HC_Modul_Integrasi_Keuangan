#!/usr/bin/env python3
"""Memeriksa sumber/data/preview.json dan backend.json: rujukan antar bagian, rumus, dan langkah tur."""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
errors = []
BAD = re.compile(r"[{};`\\]|=>|\b(constructor|prototype|this|function|window|document|globalThis|import|eval|Function)\b|__")
AKSI = {"klik", "isi", "lihat", "tunggu"}


def load(name):
    with open(os.path.join(ROOT, "sumber", "data", name), encoding="utf-8") as f:
        return json.load(f)


def err(m):
    errors.append(m)


def rumus(where, r):
    if isinstance(r, str) and BAD.search(r):
        err(f"{where}: rumus tidak diizinkan: {r}")


def check_modul(k, m):
    jenis = {j["k"] for j in m["jenis"]}
    for j in m["jenis"]:
        for kk in ("layak", "pajak"):
            rumus(f"{k}/{j['k']}/{kk}", j.get(kk))
        for x in j.get("vars", []) + j["komponen"] + j.get("potong", []):
            rumus(f"{k}/{j['k']}/{x['k']}", x["rumus"])
    for c in m["kolom"]:
        rumus(f"{k}/kolom/{c['k']}", c.get("src"))
        for u in c.get("untuk", []):
            if u not in jenis:
                err(f"{k}/kolom/{c['k']}: jenis {u} tidak ada")
    for c in m["cek"]:
        rumus(f"{k}/cek", c["rumus"])
    for f in m.get("edit", []) + [f for j in m["jenis"] for f in j.get("edit", [])]:
        rumus(f"{k}/edit/{f['k']}", f.get("jika"))
    for s in m["seed"]:
        if s["jenis"] not in jenis or s["status"] not in m["status"]:
            err(f"{k}/seed {s['id']}: jenis atau status tidak dikenal")
    for st in m["wizard"]:
        for f in st.get("f", []):
            rumus(f"{k}/wizard/{f['k']}", f.get("def"))
            rumus(f"{k}/wizard/{f['k']}", f.get("jika"))
    for e in m["header"]:
        rumus(f"{k}/header", e[1])
    if not m.get("tur"):
        err(f"{k}: tidak ada tur")
    for t in m.get("tur", []):
        for i, s in enumerate(t["langkah"]):
            if s.get("a") not in AKSI:
                err(f"{k}/tur '{t['judul']}' langkah {i + 1}: aksi {s.get('a')} tidak dikenal")
            if s.get("a") != "tunggu" and not s.get("t"):
                err(f"{k}/tur '{t['judul']}' langkah {i + 1}: tanpa target")
    if len(m.get("rek", [])) < 4:
        err(f"{k}: rekomendasi kurang dari 4")


def check_be(k, m):
    for s in m["skenario"]:
        lanes = {p["id"] for p in s["pelaku"]}
        for i, t in enumerate(s["langkah"]):
            w = f"backend {k}/{s['id']} langkah {i + 1}"
            if t["dari"] not in lanes or t["ke"] not in lanes:
                err(f"{w}: pelaku tidak dikenal")
            if any(b >= len(s["kode"]) for b in t["baris"]):
                err(f"{w}: baris di luar kode")
            if not (t.get("kv") or t.get("tabel") or t.get("cat")) and t["dari"] != t["ke"] and not t.get("tulis"):
                pass


SKETSA = {"rem": ("hp", "unggah"), "sppd": ("hp", "unggah", "sarana", "alasanBatal"), "pel": ("hp", "unggah")}  # data yang dibaca scripts/ekspor_gambar.py


def check_rek_sketsa(k, m, ids):
    for r in m.get("rek", []):
        for i in re.findall(r"\b(?:REM|SPD|PEL|NFR|ARS|INT)-\d{2,3}\b", r[-1] if isinstance(r, list) else ""):
            if i not in ids:
                err(f"{k}/rek: kebutuhan {i} tidak ada di kebutuhan.json")
    for kunci in SKETSA[k]:
        if kunci not in m:
            err(f"{k}: tanpa '{kunci}', sketsa {k} untuk figure.wf tidak bisa dibuat")


def main():
    pv, be = load("preview.json"), load("backend.json")
    ids = {r["id"] for r in load("kebutuhan.json")}
    for k in ("rem", "sppd", "pel"):
        check_modul(k, pv[k])
        check_be(k, be[k])
        check_rek_sketsa(k, pv[k], ids)
    for e in errors:
        print("x", e)
    print(f"preview: 3 modul, backend: {sum(len(s['langkah']) for m in be.values() for s in m['skenario'])} langkah, {len(errors)} error")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())

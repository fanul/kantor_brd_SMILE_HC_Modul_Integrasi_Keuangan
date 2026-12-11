#!/usr/bin/env python3
"""Menomori ulang keterangan gambar ("Gambar N.") secara berurutan di seluruh dokumen utama, dan memperbarui rujukan di halaman yang sama.

Urutan mengikuti sumber/data/halaman.json lalu urutan fragmen. Halaman grup Artefak tidak ikut dihitung.
Pakai setelah menulis atau menggeser gambar:  python3 scripts/nomori_gambar.py
"""
import json
import re
from pathlib import Path

SUMBER = Path(__file__).resolve().parent.parent / "sumber"
TOKEN = r"\d+(?:[.\-]\d+)*[a-z]?"
CAP = re.compile(r"(<figcaption>\s*)Gambar\s+(" + TOKEN + r")(?=[.\s:])")
REF = re.compile(r"Gambar\s+(" + TOKEN + r")(?![\d.\-]*\d)")


def main():
    n = 0
    for h in json.loads((SUMBER / "data" / "halaman.json").read_text(encoding="utf-8")):
        if h["grup"] == "Artefak": continue
        berkas = [SUMBER / "halaman" / h["slug"] / f for f in h["fragmen"]]
        teks = [b.read_text(encoding="utf-8") for b in berkas]
        peta = {}
        for t in teks:
            for m in CAP.finditer(t):
                if m.group(2) not in peta: n += 1; peta[m.group(2)] = str(n)
        for b, t in zip(berkas, teks):
            baru = REF.sub(lambda m: "Gambar " + peta.get(m.group(1), m.group(1)), t)
            if baru != t: b.write_text(baru, encoding="utf-8")
    print(f"{n} gambar dinomori ulang")


if __name__ == "__main__":
    main()

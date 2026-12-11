#!/usr/bin/env python3
"""Ekspor BRD (situs statis) menjadi dokumen Word.

Pakai:  BRD_SANDI=... python3 scripts/ekspor_docx.py [--keluar ekspor/BRD-Modul-Keuangan-SMILE-HC.docx]
BRD_SANDI (password situs) dicetak di halaman akses dokumen. Tanpa env itu, halaman akses menyuruh menghubungi pemilik dokumen.

Sumbernya `sumber/` (teks asli, tidak ikut git). Bila belum ada:
  BRD_SANDI=... node scripts/kunci.mjs buka
Hasilnya berisi teks asli, jadi folder `ekspor/` ada di .gitignore dan tidak boleh di-commit.
Tanpa pustaka luar: .docx ditulis langsung (zipfile). Diagram digambar dengan PIL bila tersedia, bila tidak menjadi tabel keterangan.
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ekspor.blok import Konversi, _rapikan, inline  # noqa: E402
from ekspor.docx_xml import Dokumen  # noqa: E402
from ekspor.pohon import urai  # noqa: E402
from ekspor.sketsa import nomor_berikut, tambah as sketsa  # noqa: E402

AKAR = Path(__file__).resolve().parent.parent
MODUL = {"remunerasi": ("rem", "2.2"), "sppd": ("sppd", "2.3"), "pelatihan": ("pel", "2.4")}  # halaman modul yang mendapat sketsa layar
URUT = ["Dokumen", "Bab 1", "Bab 2 Kebutuhan Operasional", "Bab 3", "Lampiran"]


def muat(sumber):
    j = lambda n: json.loads((sumber / "data" / f"{n}.json").read_text(encoding="utf-8"))
    return j("halaman"), j("kebutuhan"), j("pertanyaan")


def versi(sumber):
    t = (sumber / "halaman/dokumen/01-riwayat-perubahan.html").read_text(encoding="utf-8")
    m = re.search(r"<tr><td>([^<]*)</td><td>([^<]*)</td>", t.split("<tbody>")[1])
    return (m.group(1), m.group(2)) if m else ("draft", "")


ALAMAT = "https://fanul.github.io/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan/"


def akses(d, alamat, sandi):
    """Halaman akses ke situs BRD. Sandi dibaca dari env BRD_SANDI saat ekspor dan tidak pernah ditulis di kode atau repo."""
    d.judul_h(1, "Akses ke Sistem BRD")
    d.paragraf([("BRD ini juga tersedia sebagai situs interaktif yang berisi dokumen yang sama, ditambah Preview Remunerasi, SPPD, dan Pelatihan yang bisa dicoba langsung.", {})])
    cel = lambda t, b=False: [d.para_xml([(t, {"b": b})])]
    d.tambah(d.tabel_xml([[cel("Alamat", True), [d.para_xml([(alamat, {"url": alamat})])]],
                          [cel("Password", True), cel(sandi or "Hubungi pemilik dokumen untuk mendapatkan password.")]], [2, 8], header=False))
    d.paragraf([("Cara masuk", {"b": True})], jarak=(200, 60))
    for i, t in enumerate(["Buka alamat di atas lewat browser (Chrome, Edge, atau Safari).", "Masukkan password pada kotak yang muncul.", "Pilih bagian dari menu di sisi kiri. Menu Preview berisi simulasi alur yang bisa diputar atau dicoba sendiri."], 1):
        d.paragraf([(f"{i}. {t}", {})])
    d.paragraf([("Dokumen ini memuat password, jadi jangan disebarkan di luar pemilik dokumen dan pihak yang berwenang.", {"i": True, "warna": "B0302F"})], jarak=(200, 0))


def sampul(d, ver, tgl, alamat, sandi):
    d.paragraf([("BRD Modul Keuangan SMILE-HC", {})], gaya_p="Title")
    d.paragraf([("Remunerasi, Perjalanan Dinas (SPPD), dan Pelatihan", {"b": True, "warna": "5B45C9"})], rata="center", jarak=(0, 400))
    d.paragraf([(f"Versi {ver}", {})], rata="center")
    d.paragraf([(tgl, {})], rata="center", jarak=(0, 1600))
    d.paragraf([("Bukan dokumen resmi sampai ditandatangani tiga pemilik dokumen.", {"i": True, "warna": "7A7399"})], rata="center")
    akses(d, alamat, sandi)
    d.paragraf([("Daftar Isi", {})], gaya_p="JudulIsi")
    d.toc()


def main():
    ap = argparse.ArgumentParser(description="Ekspor BRD menjadi .docx")
    ap.add_argument("--sumber", default=str(AKAR / "sumber"))
    ap.add_argument("--alamat", default=ALAMAT, help="alamat situs BRD yang dicantumkan di dokumen")
    ap.add_argument("--keluar", default=str(AKAR / "ekspor" / "BRD-Modul-Keuangan-SMILE-HC.docx"))
    a = ap.parse_args()
    sumber = Path(a.sumber)
    if not (sumber / "data" / "halaman.json").exists():
        sys.exit("sumber/ tidak ditemukan. Jalankan dulu: BRD_SANDI=... node scripts/kunci.mjs buka")
    halaman, keb, pert = muat(sumber)
    ver, tgl = versi(sumber)
    d = Dokumen("BRD Modul Keuangan SMILE-HC", f"BRD Modul Keuangan SMILE-HC · {ver} · bukan dokumen resmi sampai ditandatangani")
    sampul(d, ver, tgl, a.alamat, os.environ.get("BRD_SANDI"))
    k = Konversi(d, keb, pert)
    pv = sumber / "data" / "preview.json"
    preview = json.loads(pv.read_text(encoding="utf-8")) if pv.exists() else None
    jumlah = 0
    for grup in URUT:
        for h in [x for x in halaman if x["grup"] == grup]:
            frag = sorted((sumber / "halaman" / h["slug"]).glob("*.html"))
            if h["slug"] == "dokumen": frag = [f for f in frag if "riwayat" in f.name]
            if not frag: continue
            d.judul_h(1, "Riwayat Perubahan" if h["slug"] == "dokumen" else h["judul"])
            for f in frag:
                pohon = urai(f.read_text(encoding="utf-8"))
                if h["slug"] == "dokumen": pohon.anak = [x for x in pohon.anak if not (hasattr(x, "tag") and x.tag == "h2")]
                for x in k.xml(pohon):
                    d.tambah(x)
            if h["slug"] in MODUL and preview:
                kunci, prefix = MODUL[h["slug"]]
                sketsa(d, kunci, preview[kunci], nomor_berikut(sumber, h["slug"], prefix), preview["peg"])
            jumlah += 1
    Path(a.keluar).parent.mkdir(parents=True, exist_ok=True)
    d.simpan(a.keluar)
    print(f"{jumlah} halaman diekspor, {len(d.media)} diagram, ke {a.keluar}")


if __name__ == "__main__":
    main()

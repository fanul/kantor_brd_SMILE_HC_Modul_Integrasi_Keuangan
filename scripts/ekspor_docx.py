#!/usr/bin/env python3
"""Ekspor BRD (situs statis) menjadi dokumen Word: dokumen utama dan tiga artefak.

Pakai:  BRD_SANDI=... python3 scripts/ekspor_docx.py [--folder ekspor] [--tanpa-artefak] [--sketsa-otomatis]
Hasil di ekspor/: BRD-SMILE-HC-Modul-Payment.docx dan SMILE-HC-Modul-Payment-Artefak-{Daftar-Kebutuhan,Pertanyaan-Terbuka,Keterlacakan-dan-Sumber}.docx.
BRD_SANDI (password situs) dicetak di halaman Akses ke Sistem dokumen utama. Tanpa env itu, halaman akses menyuruh menghubungi pemilik dokumen.

Sumbernya `sumber/` (teks asli, tidak ikut git). Bila belum ada:
  BRD_SANDI=... node scripts/kunci.mjs buka
Hasilnya berisi teks asli, jadi folder `ekspor/` ada di .gitignore dan tidak boleh di-commit.
Tanpa pustaka luar: .docx ditulis langsung (zipfile). Diagram, use case, dan sketsa digambar dengan PIL.
"""
import argparse
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ekspor import artefak, gambar_nama, sampul as sp, sketsa  # noqa: E402
from ekspor.blok import Konversi  # noqa: E402
from ekspor.docx_xml import Dokumen  # noqa: E402
from ekspor.susun import KETERLACAKAN_LAMA, bab_induk, fragmen, tulis  # noqa: E402
from ekspor.susun import artefak as is_artefak  # noqa: E402

AKAR = Path(__file__).resolve().parent.parent
MODUL = {"remunerasi": ("rem", "2.1.1"), "sppd": ("sppd", "2.1.2"), "pelatihan": ("pel", "2.1.3")}  # untuk sketsa otomatis (nonaktif)
ALAMAT = "https://fanul.github.io/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan/"
UTAMA = artefak.UTAMA


def muat(sumber):
    j = lambda n: json.loads((sumber / "data" / f"{n}.json").read_text(encoding="utf-8"))
    pv = sumber / "data" / "preview.json"
    return j("halaman"), j("kebutuhan"), j("pertanyaan"), (json.loads(pv.read_text(encoding="utf-8")) if pv.exists() else None)


def _files(sumber, h):
    files = fragmen(sumber, h["slug"])
    if h["slug"] == "lampiran":  # isi keterlacakan lama pindah ke artefak
        files = [f for f in files if not any(p in f.name for p in KETERLACAKAN_LAMA)]
    return files


def utama(sumber, halaman, keb, pert, preview, sketsa_png, ver, tgl, alamat, sandi, sketsa_otomatis):
    """Urutan seperti template: sampul + Daftar Isi, Riwayat Perubahan, Akses ke Sistem, lalu bab-bab."""
    d = Dokumen(sp.JUDUL)
    sp.sampul(d, ver, tgl)
    k = Konversi(d, keb, pert, sketsa_png, artefak=False)
    files = [f for f in fragmen(sumber, "dokumen") if "riwayat" in f.name]
    if files:  # halaman tanpa nomor, tidak masuk daftar isi
        sp.judul_isi(d, "Riwayat Perubahan")
        _isi_tanpa_judul(d, k, files)
    sp.akses(d, alamat, sandi)
    jumlah, bab = 0, set()
    for h in halaman:
        if is_artefak(h) or h["slug"] == "dokumen": continue
        files = _files(sumber, h)
        if not files: continue
        induk = bab_induk(h, bab)
        if induk: d.judul_h(1, induk)
        tulis(d, k, h["judul"], files)
        jumlah += 1
        if sketsa_otomatis and h["slug"] in MODUL and preview:
            kunci, prefix = MODUL[h["slug"]]
            sketsa.tambah(d, kunci, preview[kunci], sketsa.nomor_berikut(sumber, h["slug"], prefix), preview["peg"])
        if h["slug"] == "penutup" and not any("Dokumen pendukung" in f.read_text(encoding="utf-8") for f in files): sp.pendukung(d, alamat)
    return d, jumlah


def _isi_tanpa_judul(d, k, files):
    from ekspor.pohon import urai
    for f in files:
        pohon = urai(f.read_text(encoding="utf-8"))
        pohon.anak = [x for x in pohon.anak if not (hasattr(x, "tag") and x.tag == "h2")]
        for x in k.xml(pohon): d.tambah(x)


def main():
    ap = argparse.ArgumentParser(description="Ekspor BRD menjadi .docx (dokumen utama dan tiga artefak)")
    ap.add_argument("--sumber", default=str(AKAR / "sumber"))
    ap.add_argument("--alamat", default=ALAMAT, help="alamat situs BRD yang dicantumkan di dokumen")
    ap.add_argument("--folder", default=str(AKAR / "ekspor"), help="folder hasil")
    ap.add_argument("--keluar", help="jalur dokumen utama (bawaan: <folder>/" + UTAMA + ")")
    ap.add_argument("--tanpa-artefak", action="store_true", help="hanya dokumen utama")
    ap.add_argument("--sketsa-otomatis", action="store_true", help="tambahkan subbagian Sketsa Layar dan Komponen UI lama di halaman modul")
    a = ap.parse_args()
    sumber = Path(a.sumber)
    if not (sumber / "data" / "halaman.json").exists():
        sys.exit("sumber/ tidak ditemukan. Jalankan dulu: BRD_SANDI=... node scripts/kunci.mjs buka")
    halaman, keb, pert, preview = muat(sumber)
    ver, tgl = sp.versi(sumber)
    png = gambar_nama.semua(preview, monokrom=True) if preview else {}
    d, jumlah = utama(sumber, halaman, keb, pert, preview, png, ver, tgl, a.alamat, os.environ.get("BRD_SANDI"), a.sketsa_otomatis or sketsa.AKTIF)
    keluar = Path(a.keluar or Path(a.folder) / UTAMA)
    keluar.parent.mkdir(parents=True, exist_ok=True)
    d.simpan(str(keluar))
    print(f"{jumlah} halaman, {len(d.media)} gambar: {keluar}")
    if a.tanpa_artefak: return
    for jalur, n in artefak.buat_semua(keluar.parent, sumber, halaman, keb, pert, png, ver, tgl):
        print(f"artefak, {n} gambar: {jalur}")


if __name__ == "__main__":
    main()

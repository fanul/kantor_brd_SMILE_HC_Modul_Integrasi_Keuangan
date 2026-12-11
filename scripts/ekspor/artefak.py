"""Tiga artefak BRD sebagai file Word terpisah: Daftar Kebutuhan, Pertanyaan Terbuka, serta Keterlacakan dan Sumber.

Memakai penulis docx yang sama dengan dokumen utama, dengan sampul sendiri. Di artefak req-slot dan pert-slot dirender.
"""
from pathlib import Path

from . import sampul as sp
from .blok import Konversi
from .docx_xml import Dokumen
from .susun import KETERLACAKAN_LAMA, berisi, fragmen, tulis

UTAMA = "BRD-SMILE-HC-Modul-Payment.docx"
KELOMPOK = [("REM", "Remunerasi"), ("SPD", "Perjalanan Dinas"), ("PEL", "Pelatihan"),
            ("ARS", "Arsitektur"), ("INT", "Integrasi"), ("NFR", "Kebutuhan Non-Operasional")]


def _dok(judul, ver, tgl):
    """Sampul bergaya sama dengan dokumen utama (Daftar Isi di halaman yang sama), lalu halaman Tentang artefak ini."""
    d = Dokumen(f"{sp.JUDUL} · Artefak {judul}")
    sp.sampul(d, ver, tgl, sub=f"Artefak: {judul}")
    sp.judul_isi(d, "Tentang artefak ini")
    d.paragraf([(f"Artefak ini adalah dokumen pendukung BRD {sp.JUDUL} (file {UTAMA}) dengan versi yang sama. "
                 "Situs BRD merujuk ke artefak ini lewat ID kebutuhan, misalnya SPD-14, dan ID pertanyaan, misalnya Q30.", {})])
    return d


def _judul(halaman, slug, cadangan):
    return next((h["judul"] for h in halaman if h["slug"] == slug), cadangan)


def kebutuhan(d, k, sumber, halaman, keb):
    files = fragmen(sumber, "kebutuhan")
    judul = _judul(halaman, "kebutuhan", "Daftar Kebutuhan")
    if files and berisi(files, "req-slot"):
        tulis(d, k, judul, files)
        return
    if not tulis(d, k, judul, files): d.judul_h(1, judul)
    d.paragraf([("Prioritas: must wajib ada saat rilis, should sebaiknya ada, could boleh menyusul. "
                 "Kolom Kebutuhan memuat sumber aturan dan pertanyaan terkait bila ada.", {})])
    ada = {r["id"].split("-")[0] for r in keb}
    for pre, nama in KELOMPOK + [(p, p) for p in sorted(ada - {p for p, _ in KELOMPOK})]:
        ids = [r["id"] for r in keb if r["id"].split("-")[0] == pre]
        if not ids: continue
        d.judul_h(2, f"{nama} ({pre})")
        for x in k.kebutuhan_tabel(ids): d.tambah(x)


def pertanyaan(d, k, sumber, halaman):
    files = fragmen(sumber, "pertanyaan")
    judul = _judul(halaman, "pertanyaan", "Pertanyaan Terbuka")
    if not tulis(d, k, judul, files): d.judul_h(1, judul)
    if not (files and berisi(files, "pert-slot")):
        for x in k.pertanyaan_blok(): d.tambah(x)


def keterlacakan(d, k, sumber, halaman):
    files = fragmen(sumber, "keterlacakan") or [f for f in fragmen(sumber, "lampiran") if any(p in f.name for p in KETERLACAKAN_LAMA)]
    tulis(d, k, _judul(halaman, "keterlacakan", "Keterlacakan dan Sumber Dokumen"), files)
    tulis(d, k, _judul(halaman, "template", "Template Parameter HCP"), fragmen(sumber, "template"))


def buat_semua(folder, sumber, halaman, keb, pert, sketsa, ver, tgl):
    """Menulis tiga file artefak ke folder. Mengembalikan daftar (jalur, jumlah gambar)."""
    hasil = []
    for (nama, judul, _), isi in zip(sp.ARTEFAK, ("keb", "pert", "jejak")):
        d = _dok(judul, ver, tgl)
        k = Konversi(d, keb, pert, sketsa, artefak=True)
        if isi == "keb": kebutuhan(d, k, sumber, halaman, keb)
        elif isi == "pert": pertanyaan(d, k, sumber, halaman)
        else: keterlacakan(d, k, sumber, halaman)
        jalur = Path(folder) / nama
        d.simpan(str(jalur))
        hasil.append((jalur, len(d.media)))
    return hasil

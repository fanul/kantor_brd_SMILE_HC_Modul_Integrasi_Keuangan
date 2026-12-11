"""Menyisipkan sketsa layar (wireframe) beserta tabel keterangan komponen di akhir halaman modul."""
import re

from . import wireframe, wireframe_pop as pop
from .legenda import SKETSA
from .legenda_pop import POPUP

# Subbagian "Sketsa Layar dan Komponen UI" otomatis di akhir halaman modul. Mati sejak redesain: fragmen memuat sketsa
# lewat figure.wf (lihat gambar_nama.py). Nyalakan dengan ekspor_docx.py --sketsa-otomatis atau ubah ke True.
AKTIF = False
POPUP_TIPE = {"detail", "picker", "upload", "konfirmasi", "sarana", "ta", "batal", "pendamping"}


def nomor_berikut(sumber, slug, prefix):
    """Nomor subbagian berikutnya, mis. 2.2.10, dari heading terakhir pada halaman modul."""
    angka = []
    for f in (sumber / "halaman" / slug).glob("*.html"):
        angka += [int(m.group(1)) for m in re.finditer(r'<h2[^>]*>\s*' + re.escape(prefix) + r"\.(\d+)", f.read_text(encoding="utf-8"))]
    return f"{prefix}.{max(angka or [0]) + 1}"


def _isian(cfg):
    for e in [cfg.get("edit")] + [j.get("edit") for j in cfg["jenis"]]:
        if e: return [f["l"] for f in e]
    return []


def _popup(tipe, cfg, peg):
    if tipe == "detail":
        j = cfg["jenis"][0]
        return pop.detail(cfg, peg, _isian(cfg), [(c["l"].split(" (")[0], c["rumus"], c.get("dasar", "")) for c in j["komponen"]])
    return getattr(pop, tipe)(cfg, peg)


def _gambar(tipe, cfg, spec):
    if tipe == "daftar": return wireframe.daftar(cfg)
    if tipe == "wizard": return wireframe.wizard(cfg)
    if tipe == "editor": return wireframe.editor(cfg, spec[0])
    return wireframe.ponsel(cfg["hp"]["judul"], spec[0], spec[1], spec[2])


def tambah(d, kunci, cfg, nomor, peg):
    s = SKETSA[kunci]
    d.judul_h(2, f"{nomor} Sketsa Layar dan Komponen UI")
    d.paragraf([(s["pengantar"], {})])
    d.paragraf([("Setelah empat layar utama, sketsa juga memperlihatkan layar detail karyawan dan popup yang muncul dari tombol di layar editor.", {})])
    d.paragraf([("Gambar di bawah adalah sketsa kasar, bukan desain akhir: kotak abu-abu mewakili komponen, dan nomor merah menunjuk komponen yang dijelaskan di tabel.", {"i": True, "warna": "7A7399"})])
    for judul, tipe, baris, *sisa in s["layar"] + POPUP[kunci]:
        d.judul_h(3, judul)
        lebar, tinggi = (None, None)
        png, w, h = _popup(tipe, cfg, peg) if tipe in POPUP_TIPE else _gambar(tipe, cfg, sisa)
        d.tambah(d.gambar_xml(png, w, h, maks_lebar_in=2.7 if tipe == "hp" else 6.3))
        kep = [[d.para_xml([(x, {"b": True})])] for x in ("No", "Komponen", "Yang terjadi saat dipakai", "Kebutuhan")]
        isi = [[[d.para_xml([(str(n), {"b": True, "warna": "D6336C"})])], [d.para_xml([(k, {"b": True})])], [d.para_xml([(a, {})])], [d.para_xml([(r, {"kecil": True})])]] for n, k, a, r in baris]
        d.tambah(d.tabel_xml([kep] + isi, [0.7, 2.6, 7, 1.7]))
        d.paragraf([], jarak=(0, 80))

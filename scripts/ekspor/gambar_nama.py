"""Sketsa layar bernama untuk figure.wf: <img data-gb="gambar/sppd-editor.png">.

semua(preview) -> {"sppd-editor": png_bytes, ...}. Dipakai ekspor Word dan scripts/ekspor_gambar.py (situs).
Nama: {rem|sppd|pel}-{daftar|wizard|editor|hp|detail|picker|upload|konfirmasi}, ditambah sppd-sarana, sppd-ta, sppd-batal, pel-pendamping.
"""
import io
import re
import struct

from . import wireframe, wireframe_pop as pop
from .legenda import SKETSA
from .legenda_pop import POPUP

MODUL = ("rem", "sppd", "pel")
LAYAR = ("daftar", "wizard", "editor", "hp", "detail", "picker", "upload", "konfirmasi")
EKSTRA = {"sppd": ("sarana", "ta", "batal"), "pel": ("pendamping",)}
POLA = re.compile(r"^(rem|sppd|pel)-([a-z]+)$")


def nama_valid():
    return [f"{m}-{t}" for m in MODUL for t in LAYAR + EKSTRA.get(m, ())]


def _isian(cfg):
    for e in [cfg.get("edit")] + [j.get("edit") for j in cfg["jenis"]]:
        if e: return [f["l"] for f in e]
    return []


def _spek(kunci, tipe):
    """Argumen tambahan layar utama dari legenda.SKETSA (tombol ekstra editor, kartu dan rincian ponsel)."""
    for _, t, _, *sisa in SKETSA[kunci]["layar"]:
        if t == tipe: return sisa
    return []


def satu(nama, preview):
    """Satu sketsa: (png_bytes, lebar, tinggi). ValueError bila nama tidak dikenal."""
    m = POLA.match(nama or "")
    if not m or nama not in nama_valid(): raise ValueError(f"nama sketsa tidak dikenal: {nama}")
    kunci, tipe = m.groups()
    cfg, peg = preview[kunci], preview.get("peg", [])
    if tipe == "daftar": return wireframe.daftar(cfg)
    if tipe == "wizard": return wireframe.wizard(cfg)
    if tipe == "editor": return wireframe.editor(cfg, (_spek(kunci, "editor") or [()])[0])
    if tipe == "hp":
        s = _spek(kunci, "hp")
        return wireframe.ponsel(cfg["hp"]["judul"], s[0], s[1], s[2])
    if tipe == "detail":
        j = cfg["jenis"][0]
        return pop.detail(cfg, peg, _isian(cfg), [(c["l"].split(" (")[0], c["rumus"], c.get("dasar", "")) for c in j["komponen"]])
    return getattr(pop, tipe)(cfg, peg)


def semua(preview, monokrom=False):
    """Semua sketsa yang bisa dibuat dari preview.json. Nama yang gagal (data preview kurang) dilewati.
    monokrom=True (ekspor Word): warna ungu tema situs diganti abu, seperti gambar template; nomor tanda tetap merah."""
    hasil = {}
    for n in nama_valid():
        try: hasil[n] = satu(n, preview)[0]
        except (KeyError, IndexError, TypeError, AttributeError): continue
        if monokrom: hasil[n] = tanpa_ungu(hasil[n])
    return hasil


def tanpa_ungu(png):
    """Piksel bernada ungu (hue sekitar 225 sampai 305 derajat) diganti abu dengan kecerahan yang sama. wireframe*.py tidak diubah."""
    from PIL import Image, ImageChops
    im = Image.open(io.BytesIO(png)).convert("RGB")
    h, s, _ = im.convert("HSV").split()
    topeng = ImageChops.multiply(h.point(lambda x: 255 if 160 <= x <= 216 else 0), s.point(lambda x: 255 if x > 18 else 0))
    abu = im.convert("L").convert("RGB")
    b = io.BytesIO(); Image.composite(abu, im, topeng).save(b, "PNG", dpi=(150, 150))
    return b.getvalue()


def ukuran(png):
    """(lebar, tinggi) dari kepala PNG."""
    return struct.unpack(">II", png[16:24])


def legenda(nama):
    """Baris tabel Komponen (No, Komponen, Yang terjadi saat dipakai, Kebutuhan) untuk sketsa itu, bila ada."""
    m = POLA.match(nama or "")
    if not m: return []
    kunci, tipe = m.groups()
    for _, t, baris, *_ in SKETSA.get(kunci, {}).get("layar", []) + POPUP.get(kunci, []):
        if t == tipe: return baris
    return []

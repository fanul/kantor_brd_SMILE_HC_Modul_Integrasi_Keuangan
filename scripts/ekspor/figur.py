"""Figure khusus konvensi redesain: figure.usecase (digambar PIL) dan figure.wf (sketsa bernama dari gambar_nama)."""
import re

from . import gambar_nama, usecase

GB = re.compile(r"(?:^|/)([a-z]+-[a-z]+)\.png$")


def _catatan(d, teks):
    return d.para_xml([(teks, {"i": True, "warna": "7A7399"})], rata="center")


def figur_usecase(d, a):
    kiri, fk, kanan, fn = usecase.dari_simpul(a)
    if not fk and not fn: return [_catatan(d, "Use case belum diisi.")]
    png, w, h = usecase.gambar(kiri, fk, kanan, fn)
    return [d.gambar_xml(png, w, h)]


def figur_wf(d, a, sketsa):
    """sketsa: dict nama -> png_bytes (hasil gambar_nama.semua), boleh kosong bila preview.json tidak ada."""
    img = next(a.cari("img"), None)
    src = (img.attrs.get("data-gb") or img.attrs.get("src") or "") if img is not None else ""
    m = GB.search(src)
    png = (sketsa or {}).get(m.group(1)) if m else None
    if not png:
        alt = (img.attrs.get("alt") if img is not None else "") or src or "sketsa layar"
        return [_catatan(d, f"[Sketsa tidak tersedia: {alt}]")]
    w, h = gambar_nama.ukuran(png)
    return [d.gambar_xml(png, w, h, maks_lebar_in=2.7 if m.group(1).endswith("-hp") else 6.3)]

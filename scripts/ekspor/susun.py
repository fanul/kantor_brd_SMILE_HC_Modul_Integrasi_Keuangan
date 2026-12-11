"""Menyusun satu halaman situs menjadi bab Word: judul halaman sebagai Heading 1, lalu isi tiap fragmen."""
import re

from .pohon import Simpul, urai

NOMOR = re.compile(r"^\s*(\d+(?:\.\d+)*)\.?\s")


def tingkat_nomor(teks):
    """Kedalaman nomor judul: "1. Kebutuhan" -> 1, "2.1.2 SPPD" -> 3, tanpa nomor -> 0."""
    m = NOMOR.match(teks or "")
    return len(m.group(1).split(".")) if m else 0

ARTEFAK_SLUG = {"kebutuhan", "pertanyaan", "keterlacakan", "template"}
# fragmen lampiran lama yang isinya pindah ke artefak Keterlacakan dan Sumber
KETERLACAKAN_LAMA = ("dokumen-sumber", "keterlacakan", "metode-ekstraksi")


def artefak(h):
    return h.get("grup") == "Artefak" or h["slug"] in ARTEFAK_SLUG


def fragmen(sumber, slug):
    return sorted((sumber / "halaman" / slug).glob("*.html"))


def _norm(s):
    s = re.sub(r"^[\d.\s]+|^lampiran\s+[a-z]\.?\s+", "", s.strip().lower())
    return re.sub(r"\W+", " ", s).strip()


def _h2_awal(pohon):
    for a in pohon.anak:
        if isinstance(a, Simpul): return a if a.tag == "h2" else None
        if a.strip(): return None
    return None


def bab_induk(h, sudah):
    """Judul Heading 1 bab yang belum punya halaman sendiri, mis. grup "Bab 2 Kebutuhan Operasional" -> "2. Kebutuhan Operasional".

    Dipakai bila judul halaman pertama grup itu bernomor lebih dalam (2.1 ...). sudah: himpunan nomor bab yang sudah ditulis."""
    m = re.match(r"^Bab\s+(\d+)\s+(.+)$", h.get("grup") or "")
    if not m or m.group(1) in sudah: return None
    sudah.add(m.group(1))
    return None if tingkat_nomor(h["judul"]) <= 1 else f"{m.group(1)}. {m.group(2)}"


def tulis(d, k, judul, files, buang_h2=False):
    """Judul halaman sebagai heading menurut nomornya (1. = H1, 2.1 = H2, 2.1.2 = H3; tanpa nomor = H1), lalu isi fragmen.
    h2 pertama yang sama dengan judul halaman tidak diulang."""
    if not files: return False
    n = tingkat_nomor(judul) or 1
    d.judul_h(n, judul)
    k.atur_judul(n, 1)
    for i, f in enumerate(files):
        pohon = urai(f.read_text(encoding="utf-8"))
        h2 = _h2_awal(pohon)
        if h2 is not None and (buang_h2 or (i == 0 and _norm(h2.teks()) == _norm(judul))):
            pohon.anak = [x for x in pohon.anak if x is not h2]
        for x in k.xml(pohon): d.tambah(x)
    return True


def berisi(files, kelas):
    """Apakah salah satu fragmen memuat penampung (req-slot, pert-slot)."""
    return any(kelas in f.read_text(encoding="utf-8") for f in files)

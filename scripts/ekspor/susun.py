"""Menyusun satu halaman situs menjadi bab Word: judul halaman sebagai Heading 1, lalu isi tiap fragmen."""
import re

from .pohon import Simpul, urai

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


def tulis(d, k, judul, files, buang_h2=False):
    """Heading 1 = judul, lalu isi fragmen. h2 pertama yang sama dengan judul halaman tidak diulang."""
    if not files: return False
    d.judul_h(1, judul)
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

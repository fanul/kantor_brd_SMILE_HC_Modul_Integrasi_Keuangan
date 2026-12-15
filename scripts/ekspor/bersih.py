"""Penyaring teks untuk Word.

1. Kode sumber "PD-26 Ps.27" dituliskan lengkap: "Perdir 26 Pasal 27". Tambahan: "Ps.8(3)" menjadi "Pasal 8 ayat (3)" dan
   "Ps.17(3)h" menjadi "Pasal 17 ayat (3) huruf h". Huruf yang menempel langsung pada nomor pasal ("Ps.20a") dibiarkan.
2. Dokumen utama tidak memuat keluhan mutu OCR (mis. "hasil OCR terbukti memuat kesalahan angka"). Satu kalimat dibuang
   bila menyebut OCR sekaligus menyebut masalahnya. Kalimat metode yang netral dibiarkan, dan artefak Keterlacakan tetap utuh.
Kalimat yang dibuang dicatat di DIBUANG supaya penyunting bisa memeriksanya setelah ekspor.
"""
import re

DIBUANG = []

_PD = re.compile(r"(?<![A-Za-z0-9])PD-(\d+)\b")
_PS = re.compile(r"\bPs\.\s*(\d+)(?:\((\d+[a-z]?)\)(?:([a-z])\b)?)?")
_OCR = re.compile(r"\bOCR\b|pembacaan teks otomatis", re.I)
_MASALAH = re.compile(r"kesalahan|salah|tidak (?:terbaca|dapat dipercaya|memadai|andal|boleh diimpor)|terpotong|rusak|berderau|meragukan", re.I)
_SINGKAT = {"mis", "dst", "dll", "dsb", "hal", "no", "ps", "spt", "lamp", "rp", "yg", "dgn", "tsb", "cth", "dsj"}
_AKHIR = re.compile(r"[.!?]+(?=\s+[A-Z0-9(\[\"“])")


def _pasal(m):
    s = f"Pasal {m.group(1)}"
    if m.group(2): s += f" ayat ({m.group(2)})"
    if m.group(3): s += f" huruf {m.group(3)}"
    return s


def perdir(s):
    """Tulis lengkap kode Perdir dan pasal di satu potongan teks."""
    if "PD-" not in s and "Ps." not in s: return s
    return _PS.sub(_pasal, _PD.sub(r"Perdir \1", s))


def potongan_perdir(pot):
    return [(perdir(t), f) for t, f in pot]


def _batas(pot, teks):
    """Posisi awal tiap kalimat: sesudah tanda akhir kalimat, dan sesudah run tebal pembuka paragraf (judul sel) yang disusul teks biasa."""
    b = {0}
    for m in _AKHIR.finditer(teks):
        kata = re.search(r"(\w+)\W*$", teks[:m.start()])
        if kata and kata.group(1).lower() in _SINGKAT: continue
        b.add(m.end())
    pos = 0
    for i, (t, f) in enumerate(pot):
        pos += len(t)
        if i == 0 and len(pot) > 1 and f.get("b") and not pot[1][1].get("b"): b.add(pos)
    return sorted(b | {len(teks)})


def _potong(pot, rentang):
    hasil, pos = [], 0
    for t, f in pot:
        sisa, k = [], pos
        for ch in t:
            if not any(a <= k < z for a, z in rentang): sisa.append(ch)
            k += 1
        pos += len(t)
        if sisa: hasil.append(("".join(sisa), f))
    return hasil


def buang_keluhan_ocr(pot):
    """Buang kalimat yang menyebut OCR beserta masalahnya dari daftar (teks, format) satu paragraf."""
    teks = "".join(t for t, _ in pot)
    if not _OCR.search(teks): return pot
    b, buang = _batas(pot, teks), []
    for a, z in zip(b, b[1:]):
        k = teks[a:z]
        if _OCR.search(k) and _MASALAH.search(k):
            buang.append((a, z)); DIBUANG.append(" ".join(k.split())[:140])
    if not buang: return pot
    sisa = _potong(pot, buang)
    if sisa: sisa[0], sisa[-1] = (sisa[0][0].lstrip(), sisa[0][1]), (sisa[-1][0].rstrip(), sisa[-1][1])
    return [x for x in sisa if x[0]]

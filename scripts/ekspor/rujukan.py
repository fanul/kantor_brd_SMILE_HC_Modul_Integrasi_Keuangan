"""Membuang rujukan ID kebutuhan (SPD-14, REM-20, ...) dari teks dokumen utama Word.

Situs menampilkan ID sebagai tombol, tetapi dokumen utama mengikuti template: kalimat tanpa kode. Artefak tetap memuat ID.
Yang dibuang: kurung yang hanya berisi ID "(SPD-14)", "(REM-20, REM-26)", "(SPD-32 sampai SPD-36)" beserta spasi di depannya;
ID di dalam kurung campuran "(PD-36 Ps.15, PEL-18)" -> "(PD-36 Ps.15)"; dan ID telanjang di kalimat.
Rujukan pertanyaan (Q30) tidak disentuh.
"""
import re


def pola(prefiks):
    """Regex daftar ID untuk prefiks kebutuhan yang dikenal, mis. {"REM", "SPD"}."""
    pf = "|".join(sorted(re.escape(p) for p in prefiks if p)) or "[A-Z]{3}"
    satu = rf"(?<![\w-])(?:{pf})-\d+(?:/\d+)?(?![\w-])"
    sambung = r"\s*(?:,\s*(?:dan\s+)?|/|\s+dan\s+|\s+sampai\s+|\s+s\.d\.?\s+|\s+s/d\s+|\s*[–-]\s*)"
    return f"{satu}(?:{sambung}{satu})*"


class Pembuang:
    def __init__(self, prefiks):
        ids = pola(prefiks)
        self.kurung = re.compile(rf"\s*\(\s*{ids}\s*\)")  # "(SPD-14)" utuh
        self.ekor = re.compile(rf"\s*[,;]\s*{ids}(?=\s*\))")  # "(..., REM-11)"
        self.kepala = re.compile(rf"(?<=\()\s*{ids}\s*[,;]\s*")  # "(SPD-11, ...)"
        self.telanjang = re.compile(rf"(?:\s*[,;]\s*|\s+|^){ids}")  # ID di tengah kalimat
        self.cek = re.compile(ids)

    def teks(self, s):
        if not self.cek.search(s): return s
        awal = bool(self.cek.match(s.lstrip()))
        for r, ganti in ((self.kurung, ""), (self.ekor, ""), (self.kepala, ""), (self.telanjang, "")):
            s = r.sub(ganti, s)
        s = re.sub(r"\(\s*\)", "", s)
        s = re.sub(r"\s+([.,;:)])", r"\1", s)
        if awal: s = re.sub(r"^[,;]\s*", "", s)
        return re.sub(r"[ \t]{2,}", " ", s)

    def potongan(self, pot):
        """Terapkan pada daftar (teks, format) satu paragraf, lalu rapikan spasi di batas antar-run."""
        hasil = [(self.teks(t) if t not in ("\n", "\t") else t, f) for t, f in pot]
        for i in range(1, len(hasil)):
            t, f = hasil[i]
            if t[:1] in ".,;:)" and hasil[i - 1][0].endswith(" "):
                hasil[i - 1] = (hasil[i - 1][0].rstrip(), hasil[i - 1][1])
            if t.startswith(")") and hasil[i - 1][0].endswith("("):  # kurung kosong yang terbelah run
                hasil[i - 1] = (hasil[i - 1][0][:-1].rstrip(), hasil[i - 1][1]); hasil[i] = (t[1:], f)
        return [x for x in hasil if x[0]]

"""Mengubah fragmen HTML menjadi pohon sederhana (tanpa pustaka luar)."""
from html.parser import HTMLParser

KOSONG = {"br", "hr", "img", "input", "meta", "link"}


class Simpul:
    def __init__(self, tag, attrs=None, induk=None):
        self.tag, self.attrs, self.anak, self.induk = tag, dict(attrs or {}), [], induk

    @property
    def kelas(self): return (self.attrs.get("class") or "").split()

    def teks(self, mentah=False):
        """Teks gabungan. mentah=True mempertahankan <br/> apa adanya (untuk sumber diagram, yang memakainya di dalam label)."""
        return "".join(a if isinstance(a, str) else (("<br/>" if mentah else "\n") if a.tag == "br" else a.teks(mentah)) for a in self.anak)

    def cari(self, tag, kelas=None):
        for a in self.anak:
            if isinstance(a, Simpul):
                if a.tag == tag and (kelas is None or kelas in a.kelas): yield a
                yield from a.cari(tag, kelas)


class _P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.akar = self.kini = Simpul("akar")

    def handle_starttag(self, tag, attrs):
        s = Simpul(tag, attrs, self.kini); self.kini.anak.append(s)
        if tag not in KOSONG: self.kini = s

    def handle_startendtag(self, tag, attrs): self.kini.anak.append(Simpul(tag, attrs, self.kini))

    def handle_endtag(self, tag):
        n = self.kini
        while n is not self.akar and n.tag != tag: n = n.induk
        if n is not self.akar: self.kini = n.induk

    def handle_data(self, d): self.kini.anak.append(d)


def urai(html):
    p = _P(); p.feed(html); return p.akar

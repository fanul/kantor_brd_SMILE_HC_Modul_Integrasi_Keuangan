"""Tabel kebutuhan per ID dan blok pertanyaan dari sumber/data/*.json (hanya di file artefak), serta penyaring mockup."""
from .pohon import Simpul, urai


def _rapikan(p):
    p = [x for x in p if x[0]]
    if p: p[0] = (p[0][0].lstrip(), p[0][1]); p[-1] = (p[-1][0].rstrip(), p[-1][1])
    return [x for x in p if x[0]]


def tanpa_mock(anak):
    """Buang penampung mockup beserta judul "Coba ..." dan paragraf pengantarnya: mockup hanya ada di situs, bukan di dokumen."""
    hasil = []
    for a in anak:
        if isinstance(a, Simpul) and "mock-slot" in a.kelas:
            ruas = [x for x in hasil if isinstance(x, Simpul)]
            if len(ruas) >= 2 and ruas[-1].tag == "p" and ruas[-2].tag == "h3" and ruas[-2].teks().strip().startswith("Coba"):
                while hasil and hasil[-1] is not ruas[-2]: hasil.pop()
                hasil.pop()
            elif ruas and ruas[-1].tag == "h3" and ruas[-1].teks().strip().startswith("Coba"):
                while hasil and hasil[-1] is not ruas[-1]: hasil.pop()
                hasil.pop()
            continue
        hasil.append(a)
    return hasil


class DataBlok:
    """Campuran untuk Konversi: butuh self.d, self.keb, self.pert, self.sp, self.jeda."""

    def _inline_html(self, html):
        from .blok import inline
        sem = Simpul("x"); sem.anak = urai(html).anak
        return _rapikan(inline(sem))

    def kebutuhan_tabel(self, ids):
        d = self.d
        baris = [[[self.sp(h, {"b": True})] for h in ("ID", "Prioritas", "Kebutuhan")]]
        for i in [x.strip() for x in ids if x.strip()]:
            r = self.keb.get(i)
            if not r: continue
            ket = []
            if r.get("sumber"): ket.append(("Sumber: " + "; ".join(r["sumber"]), {"kecil": True}))
            if r.get("q"): ket.append((("  " if ket else "") + "Pertanyaan: " + ", ".join(r["q"]), {"kecil": True}))
            baris.append([[self.sp(i, {"b": True})], [self.sp(r["prio"])],
                          [d.para_xml(self._inline_html(r["teks"]), gaya_p="Sel")] + ([d.para_xml(ket, gaya_p="Sel")] if ket else [])])
        return [d.tabel_xml(baris, [1.1, 1, 8]), self.jeda()]

    def pertanyaan_blok(self):
        d, out = self.d, []
        for q in self.pert:
            out.append(d.para_xml([(f"{q['id']} · {q['judul']}", {})], gaya_p="Heading4"))
            out.append(d.para_xml([(f"Status: {q['status']}" + (f" · Prioritas: {q['prio']}" if q.get("prio") else ""), {"i": True})]))
            out.append(d.para_xml(self._inline_html(q["tanya"])))
            if q.get("dl"):
                baris = [[[self.sp(k, {"b": True})], [d.para_xml(self._inline_html(str(v)), gaya_p="Sel")]] for k, v in q["dl"].items()]
                kep = "c9daf8"
                out += [d.tabel_xml(baris, [2, 7], header=False, warna=[[kep, None] for _ in baris]), self.jeda()]
        return out

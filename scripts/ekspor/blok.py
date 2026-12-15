"""Mengubah pohon HTML BRD menjadi paragraf, daftar, tabel, kotak catatan, dan gambar di dokumen Word (format template Kehadiran)."""
import re

from . import bersih, diagram, er, gaya
from .data_blok import DataBlok, tanpa_mock as _tanpa_mock
from .figur import figur_usecase, figur_wf
from .pohon import Simpul
from .rujukan import Pembuang
from .susun import tingkat_nomor

BLOK = {"p", "div", "ul", "ol", "table", "figure", "h2", "h3", "h4", "pre", "section", "li", "dl", "details"}


def inline(n, f=None, hasil=None):
    """Daftar (teks, format) dari simpul inline."""
    f, hasil = f or {}, [] if hasil is None else hasil
    for a in n.anak:
        if isinstance(a, str):
            t = re.sub(r"\s+", " ", a)
            if t: hasil.append((t, f))
        elif a.tag == "br": hasil.append(("\n", {}))
        elif a.tag in BLOK: continue
        elif "q" in a.kelas and a.tag == "a": hasil.append((a.teks().strip(), f))  # rujukan pertanyaan tetap sebagai teks biasa
        elif "ttl" in a.kelas: inline(a, {**f, "b": True}, hasil)
        elif "src" in a.kelas: hasil.append((f"[{a.teks().strip()}]", f))
        elif a.tag in ("strong", "b"): inline(a, {**f, "b": True}, hasil)
        elif a.tag in ("em", "i"): inline(a, {**f, "i": True}, hasil)
        elif a.tag == "u": inline(a, {**f, "u": True}, hasil)
        elif a.tag == "code": inline(a, {**f, "kode": True, "sz": 20}, hasil)
        elif a.tag == "a" and (a.attrs.get("href") or "").startswith("http"): inline(a, {**f, "url": a.attrs["href"]}, hasil)
        else: inline(a, f, hasil)
    return hasil


def _rapikan(p):
    p = [x for x in p if x[0]]
    if p: p[0] = (p[0][0].lstrip(), p[0][1]); p[-1] = (p[-1][0].rstrip(), p[-1][1])
    return [x for x in p if x[0]]


class Konversi(DataBlok):
    def __init__(self, dok, kebutuhan, pertanyaan, sketsa=None, artefak=False):
        """sketsa: nama -> png (gambar_nama.semua). artefak=False: dokumen utama, req-slot dan pert-slot tidak dirender dan ID kebutuhan dibuang."""
        self.d, self.keb, self.pert = dok, {k["id"]: k for k in kebutuhan}, pertanyaan
        self.sketsa, self.artefak = sketsa or {}, artefak
        self.buang = None if artefak else Pembuang(())  # pola umum [A-Z]{3}-nn: INT dan MPA tidak ada di kebutuhan.json
        self.sel, self.ttd, self.geser = 0, False, 0  # kedalaman sel tabel, mode tabel tanda tangan, geser tingkat heading
        self.atur_judul(1, 1)

    # ---- tingkat heading mengikuti nomor judul, seperti template (1. = H1, 1.1 = H2, 2.1.1 = H3, ...) ----
    # geser (diatur susun.tulis per halaman): 1 di halaman modul bernomor 2.1.N.M, sehingga 2.1.N.M = H3
    def atur_judul(self, tingkat, tag): self.h_tingkat, self.h_tag = tingkat, tag

    def tingkat(self, teks, tag):
        n = tingkat_nomor(teks)
        if n:
            n -= self.geser
            self.atur_judul(n, tag)
            return max(2, min(n, 5))
        return max(2, min(self.h_tingkat + tag - self.h_tag, 5))

    # ---- paragraf: buang ID (dokumen utama), lalu gaya sesuai konteks (badan, sel, tanda tangan) ----
    def p(self, pot, gaya_p=None, **kw):
        if self.buang: pot = bersih.buang_keluhan_ocr(self.buang.potongan(pot))  # dokumen utama: tanpa ID kebutuhan dan tanpa keluhan OCR
        pot = _rapikan(pot)
        if not pot: return None
        if gaya_p is None and self.sel: gaya_p = "Ttd" if self.ttd else "Sel"
        return self.d.para_xml(pot, gaya_p=gaya_p, **kw)

    def sp(self, teks, f=None): return self.d.para_xml([(teks, f or {})], gaya_p="Sel")  # satu paragraf sel tabel

    def jeda(self): return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:rPr><w:sz w:val="12"/><w:szCs w:val="12"/></w:rPr></w:pPr></w:p>'

    # ---- satu simpul menjadi daftar XML paragraf/tabel (dipakai di dalam sel juga) ----
    def xml(self, n, num=None, tebal=False):
        out, pot, f = [], [], {"b": True} if tebal else {}

        def sisa():
            nonlocal pot
            x = self.p(pot, num=num)
            if x: out.append(x)
            pot = []

        for a in _tanpa_mock(n.anak):
            if isinstance(a, str) or a.tag not in BLOK:
                sem = Simpul("x"); sem.anak = [a]; pot += inline(sem, f)
                continue
            sisa()
            out += self.blok(a, num)
        sisa()
        return out

    def blok(self, a, num=None):
        t, k = a.tag, a.kelas
        if "req-slot" in k: return self.kebutuhan_tabel((a.attrs.get("data-ids") or "").split(",")) if self.artefak else []
        if "pert-slot" in k: return self.pertanyaan_blok() if self.artefak else []
        if "mock-slot" in k: return []
        if t in ("h2", "h3", "h4"):
            x = self.p(inline(a), gaya_p=f"Heading{self.tingkat(a.teks().strip(), int(t[1]))}")
            return [x] if x else []
        if t in ("p", "li"):
            x = self.p(inline(a), num=num)
            return [x] if x else []
        if t in ("ul", "ol"): return self.daftar(a, t == "ol", num)
        if t == "table": return [self.jeda(), self.tabel(a), self.jeda()]
        if t == "pre": return [self.d.para_xml([(a.teks().strip(), {"kode": True, "sz": 20})], gaya_p="Sel")]
        if t == "figure": return self.gambar(a)
        if "callout" in k or "card" in k: return self.kotak(a)
        if "grid2" in k: return [x for c in a.anak if isinstance(c, Simpul) for x in self.kotak(c)]
        return self.xml(a, num)

    def daftar(self, a, urut, tingkat):
        sel = bool(self.sel)
        nid = self.d.daftar_baru(sel) if urut else (2 if sel else 1)
        out = []
        for li in a.anak:
            if not isinstance(li, Simpul) or li.tag != "li": continue
            lvl = 0 if not isinstance(tingkat, tuple) else min(tingkat[1] + 1, 1)
            nid2 = nid if not isinstance(tingkat, tuple) or urut else tingkat[0]
            teks = Simpul("li"); teks.anak = [c for c in li.anak if isinstance(c, str) or c.tag not in ("ul", "ol")]
            x = self.p(inline(teks), num=(nid2, lvl))
            if x: out.append(x)
            for c in li.anak:
                if isinstance(c, Simpul) and c.tag in ("ul", "ol"): out += self.daftar(c, c.tag == "ol", (nid, lvl))
        return out

    def kotak(self, a):
        """Callout: kotak satu sel berlatar abu muda dengan garis hitam tipis."""
        self.sel += 1
        isi = self.xml(a)
        self.sel -= 1
        return [self.jeda(), self.d.tabel_xml([[isi or ['<w:p/>']]], [1], header=False, sorot_sel=gaya.KOTAK, garis=(4, 4)), self.jeda()]

    def tabel(self, a):
        """Tabel bergaris hitam; sel th berlatar biru muda dan tebal. Kelas "ttd": tanda tangan tanpa garis, teks di tengah."""
        ttd = "ttd" in a.kelas
        baris, warna, lebar, trs = [], [], [], list(a.cari("tr"))
        lama = self.ttd; self.sel += 1; self.ttd = ttd
        for i, tr in enumerate(trs):
            sel = [c for c in tr.anak if isinstance(c, Simpul) and c.tag in ("td", "th")]
            baris.append([self.xml(c, tebal=c.tag == "th" and not ttd) or ["<w:p/>"] for c in sel])
            warna.append([gaya.KEPALA_TABEL if c.tag == "th" and not ttd else None for c in sel])
            if i == 0:
                for c in sel:
                    m = re.search(r"width:\s*(\d+)%", c.attrs.get("style") or "")
                    lebar.append(int(m.group(1)) if m else 0)
        self.sel -= 1; self.ttd = lama
        if not baris: return self.jeda()
        # kolom tanpa lebar eksplisit dibagi menurut panjang isinya: kolom pendek (Create, Read) sempit, kolom keterangan lebar
        n = max(len(r) for r in baris)
        lebar = (lebar + [0] * n)[:n]
        pj = [[len(c.teks()) for tr in trs for c in [x for x in tr.anak if isinstance(x, Simpul) and x.tag in ("td", "th")][j:j + 1]] for j in range(n)]
        auto = [min(max(sum(p) / max(len(p), 1), 14), 90) for p in pj]
        if self.buang and len(baris) > 1:  # kolom ID/Kebutuhan yang kosong setelah ID dibuang tidak ditampilkan
            buang = {j for j in range(n) if all(j >= len(r) or "<w:t" not in "".join(r[j]) for r in baris[1:])}
            if buang and len(buang) < n:
                saring = lambda xs: [x for j, x in enumerate(xs) if j not in buang]
                baris, warna, lebar, auto = [saring(r) for r in baris], [saring(r) for r in warna], saring(lebar), saring(auto)
                n -= len(buang)
        sisa = max(100 - sum(lebar), 20)
        bobot = sum(a for a, w in zip(auto, lebar) if not w) or 1
        lebar = [w or sisa * a / bobot for a, w in zip(auto, lebar)]
        if ttd: lebar = [1] * n
        kepala = bool(warna) and bool(warna[0]) and all(warna[0])
        return self.d.tabel_xml(baris, lebar, header=kepala, warna=warna, garis=(0, 0) if ttd else gaya.GARIS_TABEL)

    def gambar(self, a):
        d, out = self.d, []
        if "usecase" in a.kelas: return figur_usecase(d, a) + self._caption(a)
        if "wf" in a.kelas: return figur_wf(d, a, self.sketsa) + self._caption(a)
        pre = next(a.cari("pre"), None)
        if pre is not None:
            src = pre.teks(mentah=True)
            if src.strip().startswith("erDiagram"): return out + self.er(src) + self._caption(a)
            g = diagram.gambar(src)
            if g: out.append(d.gambar_xml(*g))
            else:
                baris = diagram.tabel_sisi(src)
                if baris: out.append(d.tabel_xml([[[self.sp(h, {"b": True})] for h in ("Dari", "Ke", "Keterangan")]] + [[[self.sp(x)] for x in r] for r in baris], [3, 3, 2]))
                else: out.append(d.para_xml([(src.strip(), {"kode": True})], gaya_p="Sel"))
        return out + self._caption(a)

    def _caption(self, a):
        """Tajuk "Gambar N. ..." di bawah gambar: rata tengah, Arial 10, tidak miring."""
        cap = next(a.cari("figcaption"), None)
        x = self.p(inline(cap), gaya_p="Tajuk") if cap is not None else None
        return [x] if x else []

    def er(self, src):
        _, simpul, sisi, _ = diagram.urai(src)
        return er.tabel(self.d, simpul, sisi)

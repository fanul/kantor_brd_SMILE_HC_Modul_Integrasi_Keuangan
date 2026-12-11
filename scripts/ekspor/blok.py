"""Mengubah pohon HTML BRD menjadi paragraf, daftar, tabel, kotak catatan, dan gambar di dokumen Word."""
import re

from . import diagram, er
from .figur import figur_usecase, figur_wf
from .pohon import Simpul

BLOK = {"p", "div", "ul", "ol", "table", "figure", "h2", "h3", "h4", "pre", "section", "li", "dl", "details"}
WARNA = {"warn": "FFF1CF", "q": "E6F1FF", "": "F3EFFF"}


def inline(n, f=None, hasil=None):
    """Daftar (teks, format) dari simpul inline."""
    f, hasil = f or {}, [] if hasil is None else hasil
    for a in n.anak:
        if isinstance(a, str):
            t = re.sub(r"\s+", " ", a)
            if t: hasil.append((t, f))
        elif a.tag == "br": hasil.append(("\n", {}))
        elif a.tag in BLOK: continue
        elif "q" in a.kelas and a.tag == "a": hasil.append((f"({a.teks().strip()})", {**f, "warna": "1F5FBF", "kecil": True}))
        elif "ttl" in a.kelas: inline(a, {**f, "b": True}, hasil)
        elif "src" in a.kelas: hasil.append((f"[{a.teks().strip()}]", {**f, "warna": "7A7399", "kecil": True}))
        elif a.tag in ("strong", "b"): inline(a, {**f, "b": True}, hasil)
        elif a.tag in ("em", "i"): inline(a, {**f, "i": True}, hasil)
        elif a.tag == "u": inline(a, {**f, "u": True}, hasil)
        elif a.tag == "code": inline(a, {**f, "kode": True}, hasil)
        elif a.tag == "a" and (a.attrs.get("href") or "").startswith("http"): inline(a, {**f, "url": a.attrs["href"]}, hasil)
        else: inline(a, f, hasil)
    return hasil


def _rapikan(p):
    if p: p[0] = (p[0][0].lstrip(), p[0][1]); p[-1] = (p[-1][0].rstrip(), p[-1][1])
    return [x for x in p if x[0]]


def _tanpa_mock(anak):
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


class Konversi:
    def __init__(self, dok, kebutuhan, pertanyaan, sketsa=None, artefak=False):
        """sketsa: nama -> png (gambar_nama.semua). artefak=False: req-slot dan pert-slot tidak dirender (dokumen utama)."""
        self.d, self.keb, self.pert = dok, {k["id"]: k for k in kebutuhan}, pertanyaan
        self.sketsa, self.artefak = sketsa or {}, artefak

    # ---- satu simpul menjadi daftar XML paragraf/tabel (dipakai di dalam sel juga) ----
    def xml(self, n, num=None, tebal=False):
        d, out = self.d, []
        pot, f = [], {"b": True} if tebal else {}

        def sisa():
            nonlocal pot
            p = _rapikan(pot)
            if p: out.append(d.para_xml(p, num=num, gaya_p="Kecil" if tebal is None else None))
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
        d, t, k = self.d, a.tag, a.kelas
        if "req-slot" in k: return self.kebutuhan_tabel((a.attrs.get("data-ids") or "").split(",")) if self.artefak else []
        if "pert-slot" in k: return self.pertanyaan_blok() if self.artefak else []
        if "mock-slot" in k: return []
        if t in ("h2", "h3", "h4"): return [d.para_xml(_rapikan(inline(a)), gaya_p={"h2": "Heading2", "h3": "Heading3", "h4": "Heading4"}[t])]
        if t == "p": return [d.para_xml(_rapikan(inline(a)), num=num)] if _rapikan(inline(a)) else []
        if t in ("ul", "ol"): return self.daftar(a, t == "ol", num)
        if t == "table": return [self.tabel(a), d.para_xml([], jarak=(0, 60))]
        if t == "pre": return [d.para_xml([(a.teks().strip(), {"kode": True})])]
        if t == "figure": return self.gambar(a)
        if t == "li": return [d.para_xml(_rapikan(inline(a)), num=num)]
        if "callout" in k: return self.kotak(a, WARNA.get("warn" if "warn" in k else "q" if "q" in k else "", "F3EFFF"))
        if "grid2" in k: return [x for c in a.anak if isinstance(c, Simpul) for x in self.kotak(c, "F3EFFF")]
        if "card" in k: return self.kotak(a, "F3EFFF")
        return self.xml(a, num)

    def daftar(self, a, urut, tingkat):
        d = self.d
        nid = d.daftar_baru() if urut else 1
        out = []
        for li in a.anak:
            if not isinstance(li, Simpul) or li.tag != "li": continue
            lvl = 0 if not isinstance(tingkat, tuple) else min(tingkat[1] + 1, 1)
            nid2 = nid if not isinstance(tingkat, tuple) or urut else tingkat[0]
            teks = Simpul("li"); teks.anak = [c for c in li.anak if isinstance(c, str) or c.tag not in ("ul", "ol")]
            p = _rapikan(inline(teks))
            if p: out.append(d.para_xml(p, num=(nid2, lvl)))
            for c in li.anak:
                if isinstance(c, Simpul) and c.tag in ("ul", "ol"): out += self.daftar(c, c.tag == "ol", (nid, lvl))
        return out

    def kotak(self, a, warna):
        d = self.d
        isi = self.xml(a)
        return [d.tabel_xml([[isi or ['<w:p/>']]], [1], header=False, sorot_sel=warna), d.para_xml([], jarak=(0, 60))]

    def tabel(self, a):
        d, baris, lebar = self.d, [], []
        trs = list(a.cari("tr"))
        for i, tr in enumerate(trs):
            sel = [c for c in tr.anak if isinstance(c, Simpul) and c.tag in ("td", "th")]
            baris.append([self.xml(c, tebal=True if c.tag == "th" else None) or ["<w:p/>"] for c in sel])
            if i == 0:
                for c in sel:
                    m = re.search(r"width:\s*(\d+)%", c.attrs.get("style") or "")
                    lebar.append(int(m.group(1)) if m else 0)
        # kolom tanpa lebar eksplisit dibagi menurut panjang isinya: kolom pendek (Create, Read) sempit, kolom keterangan lebar
        n = max(len(r) for r in baris)
        lebar = (lebar + [0] * n)[:n]
        pj = [[len(c.teks()) for tr in trs for c in [x for x in tr.anak if isinstance(x, Simpul) and x.tag in ("td", "th")][j:j + 1]] for j in range(n)]
        auto = [min(max(sum(p) / max(len(p), 1), 14), 90) for p in pj]
        sisa = max(100 - sum(lebar), 20)
        bobot = sum(a for a, w in zip(auto, lebar) if not w) or 1
        lebar = [w or sisa * a / bobot for a, w in zip(auto, lebar)]
        return d.tabel_xml(baris, lebar, header=bool(a.cari("th") and next(iter(a.cari("th")), None) is not None))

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
                if baris: out.append(d.tabel_xml([[[d.para_xml([(h, {"b": True})])] for h in ("Dari", "Ke", "Keterangan")]] + [[[d.para_xml([(x, {})])] for x in r] for r in baris], [3, 3, 2]))
                else: out.append(d.para_xml([(src.strip(), {"kode": True})]))
        return out + self._caption(a)

    def _caption(self, a):
        cap = next(a.cari("figcaption"), None)
        return [self.d.para_xml(_rapikan(inline(cap, {"i": True, "kecil": True})), rata="center")] if cap is not None else []

    def er(self, src):
        _, simpul, sisi, _ = diagram.urai(src)
        return er.tabel(self.d, simpul, sisi)

    # ---- data kebutuhan dan pertanyaan ----
    def kebutuhan_tabel(self, ids):
        d = self.d
        baris = [[[d.para_xml([(h, {"b": True})])] for h in ("ID", "Prioritas", "Kebutuhan")]]
        for i in [x.strip() for x in ids if x.strip()]:
            r = self.keb.get(i)
            if not r: continue
            sem = Simpul("x"); sem.anak = self._anak(r["teks"])
            isi = _rapikan(inline(sem))
            ket = []
            if r.get("sumber"): ket.append(("Sumber: " + "; ".join(r["sumber"]), {"kecil": True, "warna": "7A7399"}))
            if r.get("q"): ket.append((("  " if ket else "") + "Pertanyaan: " + ", ".join(r["q"]), {"kecil": True, "warna": "1F5FBF"}))
            baris.append([[d.para_xml([(i, {"b": True})])], [d.para_xml([(r["prio"], {})])], [d.para_xml(isi)] + ([d.para_xml(ket)] if ket else [])])
        return [d.tabel_xml(baris, [1.1, 1, 8]), d.para_xml([], jarak=(0, 80))]

    def _anak(self, html):
        from .pohon import urai
        return urai(html).anak

    def pertanyaan_blok(self):
        d, out = self.d, []
        for q in self.pert:
            out.append(d.para_xml([(f"{q['id']} · {q['judul']}", {"b": True})], gaya_p="Heading4"))
            out.append(d.para_xml([(f"Status: {q['status']}" + (f" · Prioritas: {q['prio']}" if q.get("prio") else ""), {"kecil": True, "warna": "7A7399"})]))
            sem = Simpul("x"); sem.anak = self._anak(q["tanya"]); out.append(d.para_xml(_rapikan(inline(sem))))
            if q.get("dl"):
                baris = []
                for k, v in q["dl"].items():
                    s2 = Simpul("x"); s2.anak = self._anak(str(v))
                    baris.append([[d.para_xml([(k, {"b": True})])], [d.para_xml(_rapikan(inline(s2)))]])
                out += [d.tabel_xml(baris, [2, 7], header=False), d.para_xml([], jarak=(0, 60))]
        return out

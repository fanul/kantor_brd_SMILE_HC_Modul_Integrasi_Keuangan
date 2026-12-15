"""Penulis dokumen Word (.docx) tanpa pustaka luar: hanya zipfile dan XML tertulis."""
import struct
import zipfile
from xml.sax.saxutils import escape

from . import bersih, gaya

EMU = 9525  # satu piksel pada 96 dpi
JC = '<w:jc w:val="center"/>'
LEBAR = gaya.LEBAR_ISI  # lebar isi halaman Letter dengan margin 1 inci, dalam twips


def _rpr(f):
    s = ""
    if f.get("kode"): s += '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>'  # huruf kode di template
    if f.get("b"): s += "<w:b/><w:bCs/>"
    if f.get("i"): s += "<w:i/><w:iCs/>"
    if f.get("u"): s += '<w:u w:val="single"/>'
    if f.get("warna"): s += f'<w:color w:val="{f["warna"]}"/>'
    if f.get("sz"): s += f'<w:sz w:val="{f["sz"]}"/><w:szCs w:val="{f["sz"]}"/>'
    elif f.get("kode") or f.get("kecil"): s += '<w:sz w:val="18"/><w:szCs w:val="18"/>'
    if f.get("sorot"): s += f'<w:shd w:val="clear" w:color="auto" w:fill="{f["sorot"]}"/>'
    return f"<w:rPr>{s}</w:rPr>" if s else ""


def ukuran_png(png):
    """(lebar, tinggi) piksel dari kepala PNG."""
    return struct.unpack(">II", png[16:24])


class Dokumen:
    def __init__(self, judul, header=None):
        self.badan, self.media, self.tautan, self.nums = [], [], [], []
        self.judul, self._id = judul, 0

    # ---- isi inline ----
    def runs(self, potongan):
        """potongan: daftar (teks, format). Teks "\\n" menjadi baris baru, "\\t" tab, format {"url": ...} menjadi tautan."""
        x = ""
        for teks, f in bersih.potongan_perdir(potongan):
            if teks == "\n": x += "<w:r><w:br/></w:r>"; continue
            if teks == "\t": x += f"<w:r>{_rpr(f)}<w:tab/></w:r>"; continue
            r = f'<w:r>{_rpr(f)}<w:t xml:space="preserve">{escape(teks)}</w:t></w:r>'
            if f.get("url"):
                self.tautan.append(f["url"]); rid = f"rIdT{len(self.tautan)}"
                r = f'<w:hyperlink r:id="{rid}"><w:r><w:rPr><w:rStyle w:val="Hyperlink"/></w:rPr><w:t xml:space="preserve">{escape(teks)}</w:t></w:r></w:hyperlink>'
            x += r
        return x

    def para_xml(self, potongan, gaya_p=None, num=None, rata=None, sorot=None, jarak=None, jaga=False, baru=False, ppr="", ind=""):
        """baru=True: mulai di halaman baru. ppr: pBdr atau tabs (sebelum spacing); ind: XML w:ind (sesudah spacing), mengikuti urutan skema."""
        p = ""
        if gaya_p: p += f'<w:pStyle w:val="{gaya_p}"/>'
        if jaga: p += "<w:keepNext/>"
        if baru: p += "<w:pageBreakBefore/>"
        if num: p += f'<w:numPr><w:ilvl w:val="{num[1]}"/><w:numId w:val="{num[0]}"/></w:numPr>'
        p += ppr
        if sorot: p += f'<w:shd w:val="clear" w:color="auto" w:fill="{sorot}"/>'
        if jarak is not None: p += f'<w:spacing w:before="{jarak[0]}" w:after="{jarak[1]}"/>'
        p += ind
        if rata: p += f'<w:jc w:val="{rata}"/>'
        return f'<w:p><w:pPr>{p}</w:pPr>{self.runs(potongan)}</w:p>'

    # ---- blok tingkat atas ----
    def tambah(self, xml): self.badan.append(xml)

    def paragraf(self, potongan, **kw): self.tambah(self.para_xml(potongan, **kw))

    def judul_h(self, tingkat, teks): self.paragraf([(teks, {})], gaya_p=f"Heading{max(1, min(tingkat, 5))}")

    def daftar_baru(self, sel=False):
        """Nomor daftar berurut baru, supaya tiap <ol> mulai dari 1. sel=True: indent rapat untuk isi tabel."""
        n = 3 + len(self.nums); self.nums.append((n, 3 if sel else 1)); return n

    def pindah_halaman(self): self.tambah('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')

    def _sect(self, hdr, ftr, jenis=""):
        m, t = gaya.MARGIN, gaya.TEPI
        return (f'<w:sectPr><w:headerReference w:type="default" r:id="{hdr}"/><w:footerReference w:type="default" r:id="{ftr}"/>{jenis}'
                f'<w:pgSz w:w="{gaya.HALAMAN[0]}" w:h="{gaya.HALAMAN[1]}" w:orient="portrait"/><w:pgMar w:top="{m}" w:right="{m}" w:bottom="{m}" w:left="{m}" w:header="{t}" w:footer="{t}" w:gutter="0"/>'
                '<w:pgNumType w:start="1"/></w:sectPr>')

    def akhiri_sampul(self):
        """Section break seperti template: sampul + Daftar Isi jadi section 1 dengan footer kosong (footer2.xml).
        Paragraf pembawa sectPr dibuat 1 pt supaya tidak mendorong isi sampul ke halaman berikutnya."""
        self.tambah('<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>'
                    f'{self._sect("rId4", "rId6")}</w:pPr></w:p>')

    def toc(self):
        self.tambah('<w:p><w:pPr><w:pStyle w:val="TOC1"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r>'
                    '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:b w:val="0"/></w:rPr><w:t>Daftar isi akan terisi saat dokumen dibuka di Word. Bila kosong: klik kanan di sini, pilih Perbarui Bidang.</w:t></w:r>'
                    '<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>')

    def tabel_xml(self, baris, lebar, header=True, sorot_sel=None, warna=None, garis=gaya.GARIS_TABEL, lebar_tw=None, tengah=False):
        """baris: daftar baris, tiap sel daftar XML paragraf. lebar: pecahan per kolom.
        header: baris pertama berlatar biru muda (judul kolom). sorot_sel: latar semua sel (kotak catatan).
        warna: matriks latar per sel (None = tanpa latar). garis: (luar, dalam) dalam perdelapan poin; (0, 0) tanpa garis."""
        n = max(len(r) for r in baris)
        lebar = (list(lebar) + [1] * n)[:n]; tot = sum(lebar)
        total = lebar_tw or LEBAR
        tw = [int(total * w / tot) for w in lebar]
        tblw = f'<w:tblW w:w="{total}" w:type="dxa"/>' if lebar_tw else '<w:tblW w:w="5000" w:type="pct"/>'
        x = (f'<w:tbl><w:tblPr><w:tblStyle w:val="TabelBRD"/>{tblw}{JC if tengah else ""}{gaya.batas(*garis)}<w:tblLayout w:type="fixed"/><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>%s</w:tblGrid>'
             % ("".join(f'<w:gridCol w:w="{w}"/>' for w in tw)))
        for i, r in enumerate(baris):
            kepala = header and i == 0
            x += "<w:tr><w:trPr><w:cantSplit/>" + ("<w:tblHeader/>" if kepala else "") + "</w:trPr>"
            for j in range(n):
                isi = r[j] if j < len(r) and r[j] else ['<w:p/>']
                w = gaya.KEPALA_TABEL if kepala else (warna[i][j] if warna and i < len(warna) and j < len(warna[i]) and warna[i][j] else sorot_sel)
                shd = f'<w:shd w:val="clear" w:color="auto" w:fill="{w}"/>' if w else ""
                x += f'<w:tc><w:tcPr><w:tcW w:w="{tw[j]}" w:type="dxa"/>{shd}</w:tcPr>{"".join(isi)}</w:tc>'
            x += "</w:tr>"
        return x + "</w:tbl>"

    def gambar_xml(self, png, lebar_px, tinggi_px, maks_lebar_in=6.3, lebar_in=None, jarak=None):
        """Gambar inline rata tengah. lebar_in memaksa lebar tetap (mis. logo sampul)."""
        self._id += 1; n = self._id
        self.media.append((f"image{n}.png", png))
        w = lebar_in * 96 if lebar_in else min(lebar_px, maks_lebar_in * 96); h = w * tinggi_px / lebar_px
        cx, cy = int(w * EMU), int(h * EMU)
        sp = f'<w:spacing w:before="{jarak[0]}" w:after="{jarak[1]}" w:line="240" w:lineRule="auto"/>' if jarak else '<w:spacing w:before="120" w:after="0" w:line="240" w:lineRule="auto"/>'
        return (f'<w:p><w:pPr><w:keepNext/>{sp}<w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/>'
                f'<wp:docPr id="{n}" name="Gambar {n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>'
                f'<pic:nvPicPr><pic:cNvPr id="{n}" name="image{n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdM{n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
                f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'
                '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>')

    # ---- keluaran ----
    def _kaki(self):
        """Footer template: kiri "Deputi Bidang Human Capital", kanan "Page N", Times New Roman 10 pt tebal miring."""
        rp = f'<w:rPr>{gaya.TNR}<w:b/><w:bCs/><w:i/><w:iCs/><w:color w:val="000000"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>'
        return (f'{gaya.XML}<w:ftr {gaya.NS}><w:p><w:pPr><w:tabs><w:tab w:val="center" w:leader="none" w:pos="4680"/><w:tab w:val="right" w:leader="none" w:pos="9360"/></w:tabs>'
                f'<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>{rp}</w:pPr>'
                f'<w:r>{rp}<w:t xml:space="preserve">Deputi Bidang Human Capital</w:t></w:r><w:r>{rp}<w:tab/><w:tab/><w:t xml:space="preserve">Page </w:t></w:r>'
                f'<w:r>{rp}<w:fldChar w:fldCharType="begin"/></w:r><w:r>{rp}<w:instrText xml:space="preserve">PAGE</w:instrText></w:r><w:r>{rp}<w:fldChar w:fldCharType="separate"/></w:r>'
                f'<w:r>{rp}<w:t>1</w:t></w:r><w:r>{rp}<w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>')

    def simpan(self, jalur):
        rel = "".join(f'<Relationship Id="rId{i + 1}" Type="{gaya.REL}{t}" Target="{f}"/>' for i, (t, f) in enumerate(gaya.TETAP))
        rel += "".join(f'<Relationship Id="rIdM{i + 1}" Type="{gaya.REL}image" Target="media/{n}"/>' for i, (n, _) in enumerate(self.media))
        rel += "".join(f'<Relationship Id="rIdT{i + 1}" Type="{gaya.REL}hyperlink" Target="{escape(u)}" TargetMode="External"/>' for i, u in enumerate(self.tautan))
        # section isi: mulai di halaman baru (nextPage), footer "Deputi Bidang Human Capital | Page N" dengan N mulai dari 1
        sect = self._sect("rId4", "rId5", '<w:type w:val="nextPage"/>')
        doc = f'{gaya.XML}<w:document {gaya.NS}><w:body>{"".join(self.badan)}{sect}</w:body></w:document>'
        num = gaya.NUMBERING_AWAL + "".join(
            f'<w:num w:numId="{n}"><w:abstractNumId w:val="{a}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>' for n, a in self.nums) + "</w:numbering>"
        hd = f'{gaya.XML}<w:hdr {gaya.NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:p></w:hdr>'
        core = (f'{gaya.XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">'
                f'<dc:title>{escape(self.judul)}</dc:title><dc:language>id-ID</dc:language></cp:coreProperties>')
        with zipfile.ZipFile(jalur, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("[Content_Types].xml", gaya.TIPE); z.writestr("_rels/.rels", gaya.RELS)
            z.writestr("word/document.xml", doc); z.writestr("word/styles.xml", gaya.STYLES); z.writestr("word/numbering.xml", num)
            z.writestr("word/settings.xml", gaya.SETTINGS); z.writestr("word/header1.xml", hd); z.writestr("word/footer1.xml", self._kaki())
            z.writestr("word/footer2.xml", f'{gaya.XML}<w:ftr {gaya.NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:p></w:ftr>')
            z.writestr("word/_rels/document.xml.rels", f'{gaya.XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">{rel}</Relationships>')
            z.writestr("docProps/core.xml", core)
            for n, b in self.media: z.writestr(f"word/media/{n}", b)

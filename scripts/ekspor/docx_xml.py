"""Penulis dokumen Word (.docx) tanpa pustaka luar: hanya zipfile dan XML tertulis."""
import zipfile
from xml.sax.saxutils import escape

from . import gaya

EMU = 9525  # satu piksel pada 96 dpi
LEBAR = 9638  # lebar isi halaman A4 dengan margin 2 cm, dalam twips


def _rpr(f):
    s = ""
    if f.get("kode"): s += '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>'
    if f.get("b"): s += "<w:b/>"
    if f.get("i"): s += "<w:i/>"
    if f.get("u"): s += '<w:u w:val="single"/>'
    if f.get("warna"): s += f'<w:color w:val="{f["warna"]}"/>'
    if f.get("kode") or f.get("kecil"): s += '<w:sz w:val="18"/>'
    if f.get("sorot"): s += f'<w:shd w:val="clear" w:color="auto" w:fill="{f["sorot"]}"/>'
    return f"<w:rPr>{s}</w:rPr>" if s else ""


class Dokumen:
    def __init__(self, judul, header, tautan_awal=1):
        self.badan, self.media, self.tautan, self.nums = [], [], [], []
        self.judul, self.header, self._id = judul, header, 0

    # ---- isi inline ----
    def runs(self, potongan):
        """potongan: daftar (teks, format). Teks "\\n" menjadi baris baru, format {"url": ...} menjadi tautan."""
        x = ""
        for teks, f in potongan:
            if teks == "\n": x += "<w:r><w:br/></w:r>"; continue
            r = f'<w:r>{_rpr(f)}<w:t xml:space="preserve">{escape(teks)}</w:t></w:r>'
            if f.get("url"):
                self.tautan.append(f["url"]); rid = f"rIdT{len(self.tautan)}"
                r = f'<w:hyperlink r:id="{rid}"><w:r><w:rPr><w:rStyle w:val="Hyperlink"/></w:rPr><w:t xml:space="preserve">{escape(teks)}</w:t></w:r></w:hyperlink>'
            x += r
        return x

    def para_xml(self, potongan, gaya_p=None, num=None, rata=None, sorot=None, jarak=None, jaga=False):
        p = ""
        if gaya_p: p += f'<w:pStyle w:val="{gaya_p}"/>'
        if jaga: p += "<w:keepNext/>"
        if num: p += f'<w:numPr><w:ilvl w:val="{num[1]}"/><w:numId w:val="{num[0]}"/></w:numPr>'
        if sorot: p += f'<w:shd w:val="clear" w:color="auto" w:fill="{sorot}"/>'
        if jarak is not None: p += f'<w:spacing w:before="{jarak[0]}" w:after="{jarak[1]}"/>'
        if rata: p += f'<w:jc w:val="{rata}"/>'
        return f'<w:p><w:pPr>{p}</w:pPr>{self.runs(potongan)}</w:p>'

    # ---- blok tingkat atas ----
    def tambah(self, xml): self.badan.append(xml)

    def paragraf(self, potongan, **kw): self.tambah(self.para_xml(potongan, **kw))

    def judul_h(self, tingkat, teks): self.paragraf([(teks, {})], gaya_p=f"Heading{min(tingkat, 4)}")

    def daftar_baru(self):
        """Nomor daftar berurut baru, supaya tiap <ol> mulai dari 1."""
        n = 2 + len(self.nums); self.nums.append(n); return n

    def pindah_halaman(self): self.tambah('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')

    def toc(self):
        self.tambah('<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r>'
                    '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>Daftar isi akan terisi saat dokumen dibuka di Word. Bila kosong: klik kanan di sini, pilih Perbarui Bidang.</w:t></w:r>'
                    '<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>')

    def tabel_xml(self, baris, lebar, header=True, sorot_sel=None):
        """baris: daftar baris, tiap sel daftar XML paragraf. lebar: pecahan per kolom. sorot_sel: warna isi untuk satu sel tunggal."""
        n = max(len(r) for r in baris)
        lebar = (list(lebar) + [1] * n)[:n]; tot = sum(lebar)
        tw = [int(LEBAR * w / tot) for w in lebar]
        x = ('<w:tbl><w:tblPr><w:tblStyle w:val="TabelBRD"/><w:tblW w:w="5000" w:type="pct"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>%s</w:tblGrid>'
             % ("".join(f'<w:gridCol w:w="{w}"/>' for w in tw)))
        for i, r in enumerate(baris):
            kepala = header and i == 0
            x += "<w:tr><w:trPr><w:cantSplit/>" + ("<w:tblHeader/>" if kepala else "") + "</w:trPr>"
            for j in range(n):
                isi = r[j] if j < len(r) and r[j] else ['<w:p/>']
                warna = "EDE6FF" if kepala else sorot_sel
                shd = f'<w:shd w:val="clear" w:color="auto" w:fill="{warna}"/>' if warna else ""
                x += f'<w:tc><w:tcPr><w:tcW w:w="{tw[j]}" w:type="dxa"/>{shd}</w:tcPr>{"".join(isi)}</w:tc>'
            x += "</w:tr>"
        return x + "</w:tbl>"

    def gambar_xml(self, png, lebar_px, tinggi_px, maks_lebar_in=6.3):
        self._id += 1; n = self._id
        self.media.append((f"image{n}.png", png))
        w = min(lebar_px, maks_lebar_in * 96); h = w * tinggi_px / lebar_px
        cx, cy = int(w * EMU), int(h * EMU)
        return (f'<w:p><w:pPr><w:jc w:val="center"/><w:keepNext/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/>'
                f'<wp:docPr id="{n}" name="Gambar {n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>'
                f'<pic:nvPicPr><pic:cNvPr id="{n}" name="image{n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdM{n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
                f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'
                '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>')

    # ---- keluaran ----
    def simpan(self, jalur):
        rel = "".join(f'<Relationship Id="rId{i + 1}" Type="{gaya.REL}{t}" Target="{f}"/>' for i, (t, f) in enumerate(gaya.TETAP))
        rel += "".join(f'<Relationship Id="rIdM{i + 1}" Type="{gaya.REL}image" Target="media/{n}"/>' for i, (n, _) in enumerate(self.media))
        rel += "".join(f'<Relationship Id="rIdT{i + 1}" Type="{gaya.REL}hyperlink" Target="{escape(u)}" TargetMode="External"/>' for i, u in enumerate(self.tautan))
        # nomor gambar mengikuti urutan penambahan: rIdM{n} dipetakan ke berkas ke-n
        sect = ('<w:sectPr><w:headerReference w:type="default" r:id="rId4"/><w:footerReference w:type="default" r:id="rId5"/>'
                f'<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1304" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>')
        doc = f'{gaya.XML}<w:document {gaya.NS}><w:body>{"".join(self.badan)}{sect}</w:body></w:document>'
        num = gaya.NUMBERING_AWAL + "".join(
            f'<w:num w:numId="{n}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>' for n in self.nums) + "</w:numbering>"
        hd = f'{gaya.XML}<w:hdr {gaya.NS}><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:color w:val="7A7399"/><w:sz w:val="16"/></w:rPr><w:t>{escape(self.header)}</w:t></w:r></w:p></w:hdr>'
        ft = (f'{gaya.XML}<w:ftr {gaya.NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve">Halaman </w:t></w:r>'
              '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>')
        core = (f'{gaya.XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">'
                f'<dc:title>{escape(self.judul)}</dc:title><dc:language>id-ID</dc:language></cp:coreProperties>')
        with zipfile.ZipFile(jalur, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("[Content_Types].xml", gaya.TIPE); z.writestr("_rels/.rels", gaya.RELS)
            z.writestr("word/document.xml", doc); z.writestr("word/styles.xml", gaya.STYLES); z.writestr("word/numbering.xml", num)
            z.writestr("word/settings.xml", gaya.SETTINGS); z.writestr("word/header1.xml", hd); z.writestr("word/footer1.xml", ft)
            z.writestr("word/_rels/document.xml.rels", f'{gaya.XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">{rel}</Relationships>')
            z.writestr("docProps/core.xml", core)
            for n, b in self.media: z.writestr(f"word/media/{n}", b)

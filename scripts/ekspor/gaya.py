"""Bagian tetap paket .docx: tipe isi, relasi, gaya, penomoran, dan pengaturan.

Angka gaya meniru template BRD Modul Kehadiran (US Letter, Arial 12, spasi 1,5, heading hitam, tabel bergaris hitam).
"""
NS = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
      'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
      'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"')
XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
W = "application/vnd.openxmlformats-officedocument.wordprocessingml."
TIPE = (XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
        '<Default Extension="png" ContentType="image/png"/>'
        + "".join(f'<Override PartName="/word/{n}.xml" ContentType="{W}{t}+xml"/>' for n, t in
                  (("document", "document.main"), ("styles", "styles"), ("numbering", "numbering"), ("settings", "settings"), ("header1", "header"), ("footer1", "footer"), ("footer2", "footer")))
        + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>')
REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/"
RELS = (XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="{REL}officeDocument" Target="word/document.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')
# rId4 header kosong, rId5 footer isi (Page N), rId6 footer kosong untuk section sampul + Daftar Isi
TETAP = [("styles", "styles.xml"), ("numbering", "numbering.xml"), ("settings", "settings.xml"), ("header", "header1.xml"), ("footer", "footer1.xml"), ("footer", "footer2.xml")]
SETTINGS = XML + f'<w:settings {NS}><w:updateFields w:val="true"/><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'

# ---- halaman (twips): US Letter, margin 1 inci, header dan footer 0,5 inci ----
HALAMAN = (12240, 15840)
MARGIN = 1440
TEPI = 720
LEBAR_ISI = HALAMAN[0] - 2 * MARGIN  # 9360

ARIAL = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/>'
TNR = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/>'
KEPALA_TABEL = "c9daf8"  # latar sel judul kolom
KOTAK = "ececec"  # latar callout dan baris pilihan
GARIS_TABEL = (12, 6)  # batas luar dan dalam (perdelapan poin), hitam


def _sz(n): return f'<w:sz w:val="{n}"/><w:szCs w:val="{n}"/>'


def _gaya(sid, nama, ppr="", rpr="", dasar="Normal", lain=""):
    return (f'<w:style w:type="paragraph" w:styleId="{sid}"><w:name w:val="{nama}"/><w:basedOn w:val="{dasar}"/><w:next w:val="Normal"/>{lain}'
            f'<w:pPr>{ppr}</w:pPr><w:rPr>{rpr}</w:rPr></w:style>')


def _h(n, ppr, rpr):
    return _gaya(f"Heading{n}", f"heading {n}", ppr + f'<w:outlineLvl w:val="{n - 1}"/>', rpr + '<w:color w:val="000000"/>', lain="<w:qFormat/>")


TEBAL = "<w:b/><w:bCs/>"
HEADING = (
    _h(1, '<w:keepNext/><w:pageBreakBefore/><w:spacing w:before="240" w:after="240" w:line="240" w:lineRule="auto"/><w:ind w:left="432" w:hanging="432"/><w:jc w:val="left"/>', TEBAL + _sz(36))
    + _h(2, '<w:keepNext/><w:spacing w:before="240" w:after="240" w:line="360" w:lineRule="auto"/><w:ind w:left="576" w:hanging="576"/><w:jc w:val="left"/>', TEBAL + _sz(28))
    + _h(3, '<w:keepNext/><w:spacing w:before="240" w:after="60" w:line="360" w:lineRule="auto"/><w:ind w:left="720"/><w:jc w:val="both"/>', ARIAL + TEBAL + _sz(26))
    + _h(4, '<w:keepNext/><w:spacing w:before="120" w:after="0" w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>', ARIAL + TEBAL + _sz(24))
    + _h(5, '<w:keepNext/><w:spacing w:before="240" w:after="60" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>', TEBAL + _sz(22)))

STYLES = (XML + f'<w:styles {NS}><w:docDefaults><w:rPrDefault><w:rPr>{ARIAL}{_sz(24)}<w:lang w:val="id-ID"/></w:rPr></w:rPrDefault>'
          '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
          # Normal = paragraf badan: Arial 12, spasi 1,5, rata kiri-kanan
          f'<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr><w:rPr>{ARIAL}{_sz(24)}</w:rPr></w:style>'
          + HEADING
          + _gaya("JudulIsi", "Judul Isi", '<w:keepNext/><w:spacing w:before="120" w:after="120" w:line="360" w:lineRule="auto"/><w:jc w:val="left"/><w:outlineLvl w:val="9"/>', TEBAL + _sz(36) + '<w:color w:val="000000"/>')
          + _gaya("Title", "Title", '<w:spacing w:before="240" w:after="720" w:line="240" w:lineRule="auto"/><w:jc w:val="right"/>', ARIAL + TEBAL + _sz(64) + '<w:color w:val="000000"/>', lain="<w:qFormat/>")
          + _gaya("Sel", "Isi Tabel", '<w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>', _sz(20))
          + _gaya("Ttd", "Tanda Tangan", '<w:spacing w:before="0" w:after="0" w:line="276" w:lineRule="auto"/><w:jc w:val="center"/>', _sz(24))
          + _gaya("Tajuk", "Tajuk Gambar", '<w:spacing w:before="60" w:after="240" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>', _sz(20))
          + _gaya("Kecil", "Kecil", '<w:spacing w:before="0" w:after="40" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>', _sz(18))
          + "".join(_gaya(f"TOC{i}", f"toc {i}", f'<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="{LEBAR_ISI - 10}"/></w:tabs><w:spacing w:before="60" w:after="0" w:line="240" w:lineRule="auto"/>'
                          f'<w:ind w:left="{(i - 1) * 360}"/><w:jc w:val="left"/>', (TEBAL if i == 1 else "") + '<w:color w:val="000000"/>') for i in (1, 2, 3))
          + '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="1155CC"/><w:u w:val="single"/></w:rPr></w:style>'
          '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>'
          '<w:style w:type="table" w:styleId="TabelBRD"><w:name w:val="Tabel BRD"/><w:basedOn w:val="TableNormal"/><w:tblPr><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>')


def batas(luar, dalam, warna="000000"):
    """tblBorders: luar dan dalam dalam perdelapan poin; 0 berarti tanpa garis."""
    g = lambda s, n: f'<w:{s} w:val="single" w:sz="{n}" w:space="0" w:color="{warna}"/>' if n else f'<w:{s} w:val="nil"/>'
    return "<w:tblBorders>" + "".join(g(s, luar) for s in ("top", "left", "bottom", "right")) + g("insideH", dalam) + g("insideV", dalam) + "</w:tblBorders>"


def _lv(i, fmt, teks, kiri, gantung):
    return (f'<w:lvl w:ilvl="{i}"><w:start w:val="1"/><w:numFmt w:val="{fmt}"/><w:lvlText w:val="{teks}"/><w:lvlJc w:val="left"/>'
            f'<w:pPr><w:ind w:left="{kiri}" w:hanging="{gantung}"/></w:pPr><w:rPr>{ARIAL}</w:rPr></w:lvl>')


def _abs(n, fmt0, t0, fmt1, t1, kiri, gantung):
    return (f'<w:abstractNum w:abstractNumId="{n}"><w:multiLevelType w:val="hybridMultilevel"/>'
            + _lv(0, fmt0, t0, kiri, gantung) + _lv(1, fmt1, t1, 2 * kiri, gantung) + '</w:abstractNum>')


# abstractNum 0/1: butir dan nomor di badan (kiri 720, gantung 360, simbol bulat seperti template);
# 2/3: versi rapat untuk isi sel tabel. numId 1 = butir badan, numId 2 = butir sel; daftar bernomor dibuat per daftar.
NUMBERING_AWAL = (XML + f'<w:numbering {NS}>'
                  + _abs(0, "bullet", "●", "bullet", "○", 720, 360) + _abs(1, "decimal", "%1.", "lowerLetter", "%2.", 720, 360)
                  + _abs(2, "bullet", "●", "bullet", "○", 300, 240) + _abs(3, "decimal", "%1.", "lowerLetter", "%2.", 360, 300)
                  + '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="2"/></w:num>')

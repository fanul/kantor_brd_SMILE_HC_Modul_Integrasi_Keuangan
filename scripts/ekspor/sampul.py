"""Sampul seperti template BRD Modul Kehadiran, halaman Akses ke Sistem, Daftar Isi, dan paragraf Dokumen pendukung."""
import re
from xml.sax.saxutils import escape

JUDUL = "SMILE-HC Modul Payment"
DIVISI = "Deputi Bidang Human Capital"
ARTEFAK = [  # (nama file, judul artefak, isi singkat)
    ("SMILE-HC-Modul-Payment-Artefak-Daftar-Kebutuhan.docx", "Daftar Kebutuhan", "tabel kebutuhan per ID (REM, SPD, PEL, ARS, INT, NFR) lengkap dengan prioritas, sumber, dan pertanyaan terkait"),
    ("SMILE-HC-Modul-Payment-Artefak-Pertanyaan-Terbuka.docx", "Pertanyaan Terbuka", "daftar pertanyaan beserta status, jawaban, dan asumsi sementara"),
    ("SMILE-HC-Modul-Payment-Artefak-Keterlacakan-dan-Sumber.docx", "Keterlacakan dan Sumber", "matriks keterlacakan aspirasi, daftar dokumen sumber, metode ekstraksi, dan template parameter HCP"),
]


def versi(sumber):
    """(versi, tanggal) dari baris pertama tabel Riwayat Perubahan."""
    f = sumber / "halaman/dokumen/01-riwayat-perubahan.html"
    if not f.exists(): return "draft", ""
    t = f.read_text(encoding="utf-8")
    m = re.search(r"<tr>\s*<td>([^<]*)</td>\s*<td>([^<]*)</td>", t.split("<tbody>")[-1])
    return (m.group(1).strip(), m.group(2).strip()) if m else ("draft", "")


def _meta(d, baris):
    """Tabel metadata tanpa garis, rata tengah, seperti sampul template (label | : isi)."""
    sel = lambda t, w, b=False: (f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/></w:pPr>'
                                f'<w:r>{"<w:rPr><w:b/></w:rPr>" if b else ""}<w:t xml:space="preserve">{escape(t)}</w:t></w:r></w:p></w:tc>')
    x = ('<w:tbl><w:tblPr><w:tblW w:w="6600" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/>'
         '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>'
         '</w:tblPr><w:tblGrid><w:gridCol w:w="2600"/><w:gridCol w:w="4000"/></w:tblGrid>')
    for k, v in baris: x += f"<w:tr>{sel(k, 2600, True)}{sel(': ' + v, 4000)}</w:tr>"
    d.tambah(x + "</w:tbl>")


def sampul(d, ver, tgl, sub=None):
    d.paragraf([("Business Requirement Document", {})], gaya_p="Title", jarak=(2400, 240))
    d.paragraf([(JUDUL, {})], gaya_p="Title", jarak=(0, 240 if sub else 1400))
    if sub: d.paragraf([(sub, {"b": True, "warna": "5B45C9"})], rata="right", jarak=(0, 1400))
    _meta(d, [("Kode Dokumen", "(diisi)"), ("Divisi", DIVISI), ("Versi", ver), ("Tanggal Pembuatan", tgl)])
    d.paragraf([("Bukan dokumen resmi sampai ditandatangani tiga pemilik dokumen.", {"i": True, "warna": "7A7399"})], rata="center", jarak=(1200, 0))


def akses(d, alamat, sandi):
    """Halaman Akses ke Sistem. Password dibaca dari env BRD_SANDI saat ekspor dan tidak pernah ditulis di kode atau repo."""
    d.paragraf([("Akses ke Sistem", {})], gaya_p="JudulIsi")
    d.paragraf([("BRD ini juga tersedia sebagai situs interaktif yang berisi dokumen yang sama, ditambah Preview Remunerasi, SPPD, dan Pelatihan yang bisa dicoba langsung.", {})])
    cel = lambda t, b=False: [d.para_xml([(t, {"b": b})])]
    d.tambah(d.tabel_xml([[cel("Alamat", True), [d.para_xml([(alamat, {"url": alamat})])]],
                          [cel("Password", True), cel(sandi or "Hubungi pemilik dokumen untuk mendapatkan password.")]], [2, 8], header=False))
    d.paragraf([("Cara masuk", {"b": True})], jarak=(200, 60))
    for i, t in enumerate(["Buka alamat di atas lewat browser (Chrome, Edge, atau Safari).", "Masukkan password pada kotak yang muncul.",
                           "Pilih bagian dari menu di sisi kiri. Menu Preview berisi simulasi alur yang bisa diputar atau dicoba sendiri, dan menu Artefak berisi dokumen pendukung."], 1):
        d.paragraf([(f"{i}. {t}", {})])
    d.paragraf([("Dokumen ini memuat password, jadi jangan disebarkan di luar pemilik dokumen dan pihak yang berwenang.", {"i": True, "warna": "B0302F"})], jarak=(200, 0))


def daftar_isi(d):
    d.paragraf([("Daftar Isi", {})], gaya_p="JudulIsi")
    d.toc()


def pendukung(d, alamat):
    """Satu paragraf di akhir Penutup yang menyebut tiga file artefak."""
    nama = "; ".join(f"{j} ({f})" for f, j, _ in ARTEFAK)
    d.paragraf([("Dokumen pendukung. ", {"b": True}),
                (f"Artefak berikut disusun sebagai file Word terpisah dan menjadi bagian dari BRD ini: {nama}. "
                 "Ketiganya juga tersedia di menu Artefak pada situs ", {}), (alamat, {"url": alamat}), (".", {})], jarak=(240, 100))

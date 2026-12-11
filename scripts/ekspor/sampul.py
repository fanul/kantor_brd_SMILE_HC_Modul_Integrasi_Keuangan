"""Sampul seperti template BRD Modul Kehadiran (garis tebal, Title, logo, metadata, Daftar Isi) sebagai section sendiri, halaman Akses ke Sistem, dan paragraf Dokumen pendukung."""
import re
from pathlib import Path

from .docx_xml import ukuran_png

JUDUL = "SMILE-HC Modul Payment"
DIVISI = "Deputi Bidang Human Capital"
LOGO = Path(__file__).resolve().parents[2] / "sumber" / "aset" / "logo-bpjs.png"  # di-gitignore; dilewati bila tidak ada
ARTEFAK = [  # (nama file, judul artefak, isi singkat)
    ("SMILE-HC-Modul-Payment-Artefak-Daftar-Kebutuhan.docx", "Daftar Kebutuhan", "tabel kebutuhan per ID (REM, SPD, PEL, ARS, INT, NFR) lengkap dengan prioritas, sumber, dan pertanyaan terkait"),
    ("SMILE-HC-Modul-Payment-Artefak-Pertanyaan-Terbuka.docx", "Pertanyaan Terbuka", "daftar pertanyaan beserta status, jawaban, dan asumsi sementara"),
    ("SMILE-HC-Modul-Payment-Artefak-Keterlacakan-dan-Sumber.docx", "Keterlacakan dan Sumber", "matriks keterlacakan aspirasi, daftar dokumen sumber, metode ekstraksi, dan template parameter HCP"),
]
GARIS_ATAS = ('<w:pBdr><w:top w:val="single" w:sz="36" w:space="1" w:color="000000"/></w:pBdr>')
META_KIRI, META_TAB = 1600, 4195  # blok metadata selebar tabel template (6161 twips) di tengah; tab membuat titik dua sejajar


def versi(sumber):
    """(versi, tanggal) dari baris pertama tabel Riwayat Perubahan."""
    f = sumber / "halaman/dokumen/01-riwayat-perubahan.html"
    if not f.exists(): return "draft", ""
    t = f.read_text(encoding="utf-8")
    m = re.search(r"<tr>\s*<td>([^<]*)</td>\s*<td>([^<]*)</td>", t.split("<tbody>")[-1])
    return (m.group(1).strip(), m.group(2).strip()) if m else ("draft", "")


def _meta(d, baris):
    """Metadata tanpa garis seperti sampul template: label, tab, lalu ": isi". Arial 12, spasi 1,5."""
    tab = f'<w:tabs><w:tab w:val="left" w:pos="{META_TAB}"/></w:tabs>'
    for k, v in baris:
        d.paragraf([(k, {}), ("\t", {}), (": " + v, {})], ppr=tab, rata="left", jarak=(0, 0), ind=f'<w:ind w:left="{META_KIRI}"/>')


def sampul(d, ver, tgl, sub=None):
    """Halaman pertama: dua paragraf bergaris atas tebal, Title, logo, metadata, lalu Daftar Isi di halaman yang sama."""
    for _ in range(2): d.paragraf([], ppr=GARIS_ATAS, rata="right", jarak=(240, 0))
    d.paragraf([("Business Requirement Document", {"sz": 52})], gaya_p="Title", rata="center", jarak=(120, 240))
    d.paragraf([(JUDUL, {})], gaya_p="Title", rata="center", jarak=(240, 240 if sub else 480))
    if sub: d.paragraf([(sub, {"b": True, "sz": 28})], rata="center", jarak=(0, 360))
    if LOGO.exists():
        png = LOGO.read_bytes(); w, h = ukuran_png(png)
        d.tambah(d.gambar_xml(png, w, h, lebar_in=3.0, jarak=(240, 720)))
    else:
        d.paragraf([], jarak=(240, 720))
    _meta(d, [("Kode Dokumen", "(diisi)"), ("Divisi", DIVISI), ("Versi", ver), ("Tanggal Pembuatan", tgl)])
    d.paragraf([], jarak=(0, 240))
    daftar_isi(d)
    d.akhiri_sampul()  # section 1 (sampul + Daftar Isi) tanpa footer; isi mulai di halaman baru dengan Page 1


def judul_isi(d, teks, baru=False):
    """Judul halaman tanpa nomor (Daftar Isi, Akses ke Sistem, Tentang artefak ini): Arial 18 tebal, tidak masuk daftar isi.
    Halaman baru sesudah sampul datang dari section break nextPage, jadi bawaannya tanpa pageBreakBefore (bisa jadi halaman kosong)."""
    d.paragraf([(teks, {})], gaya_p="JudulIsi", baru=baru)


def akses(d, alamat, sandi):
    """Halaman Akses ke Sistem. Password dibaca dari env BRD_SANDI saat ekspor dan tidak pernah ditulis di kode atau repo."""
    judul_isi(d, "Akses ke Sistem")
    d.paragraf([("BRD ini juga tersedia sebagai situs interaktif yang berisi dokumen yang sama, ditambah Preview Remunerasi, SPPD, dan Pelatihan yang bisa dicoba langsung.", {})], jarak=(0, 120))
    sel = lambda t, b=False, url=None: [d.para_xml([(t, {"b": b, **({"url": url} if url else {})})], gaya_p="Sel")]
    kep = "c9daf8"
    d.tambah(d.tabel_xml([[sel("Alamat", True), sel(alamat, url=alamat)],
                          [sel("Password", True), sel(sandi or "Hubungi pemilik dokumen untuk mendapatkan password.")]],
                         [2, 8], header=False, warna=[[kep, None], [kep, None]]))
    d.paragraf([("Cara masuk", {"b": True})], jarak=(240, 60))
    nid = d.daftar_baru()
    for t in ["Buka alamat di atas lewat browser (Chrome, Edge, atau Safari).", "Masukkan password pada kotak yang muncul.",
              "Pilih bagian dari menu di sisi kiri. Menu Preview berisi simulasi alur yang bisa diputar atau dicoba sendiri, dan menu Artefak berisi dokumen pendukung."]:
        d.paragraf([(t, {})], num=(nid, 0))
    d.paragraf([("Dokumen ini memuat password, jadi jangan disebarkan di luar pemilik dokumen dan pihak yang berwenang.", {"i": True})], jarak=(240, 0))


def daftar_isi(d):
    judul_isi(d, "Daftar Isi")
    d.toc()


def pendukung(d, alamat):
    """Satu paragraf di akhir Penutup yang menyebut tiga file artefak."""
    nama = "; ".join(f"{j} ({f})" for f, j, _ in ARTEFAK)
    d.paragraf([("Dokumen pendukung. ", {"b": True}),
                (f"Artefak berikut disusun sebagai file Word terpisah dan menjadi bagian dari BRD ini: {nama}. "
                 "Ketiganya juga tersedia di menu Artefak pada situs ", {}), (alamat, {"url": alamat}), (".", {})], jarak=(240, 120))

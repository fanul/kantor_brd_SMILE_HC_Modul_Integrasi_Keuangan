# SMILE-HC Modul Payment

Business Requirement Document untuk modul payment pada New Human Capital Information System (SMILE-HC) BPJS Ketenagakerjaan: Remunerasi, Perjalanan Dinas (SPPD), dan Pelatihan. Status: draft, bukan dokumen resmi sampai ditandatangani tiga pemilik dokumen (Deputi Direktur Keuangan, Human Capital, dan Perencanaan Strategis).

- Situs: https://fanul.github.io/kantor_brd_SMILE_HC_Modul_Integrasi_Keuangan/
- Arsitektur, kontrak data, dan cara menambah isi: [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md)

## Akses

Isi BRD terenkripsi di browser (AES-256-GCM, kunci dari PBKDF2-SHA256 dengan 600.000 putaran), karena repo ini publik dan isinya internal. Saat pertama membuka situs, masukkan kata sandi dari pemilik dokumen. Kunci turunan (bukan kata sandi) disimpan di `localStorage` perangkat itu, jadi kata sandi hanya diminta sekali. Tautan "Kunci ulang di perangkat ini" di bawah halaman menghapusnya.

Batasnya: file terenkripsi bisa diunduh siapa pun, jadi kekuatan perlindungan sama dengan kekuatan kata sandi. Kata sandi pendek bisa ditebak lewat serangan offline. Pakai kata sandi panjang bila isi dianggap sensitif, atau jadikan repo private.

## Isi situs

Beranda memuat ringkasan dan kemajuan pertanyaan. Setiap bab punya kebutuhan yang bisa difilter menurut prioritas dan sumber; klik sebuah kebutuhan untuk melihat detail dan pertanyaan terkaitnya. Halaman **Alur proses** memutar empat proses bisnis langkah demi langkah, dan tiap langkah punya adegan layar aplikasi (web dan ponsel) yang dimainkan seperti operator sungguhan (ketik, klik, hasil hitung, aturan yang aktif), dan halaman **Mockup** dikelompokkan menurut modul (Remunerasi, SPPD, Pelatihan). Tiap modul punya skenario beranimasi lengkap dan sepuluh layar yang bisa dicoba sendiri. Tab Alur memakai urutan modul yang sama. Kotak cari menjangkau 151 kebutuhan, 39 pertanyaan, dan semua judul bagian (tekan `/`).

## Menjalankan di komputer

```bash
python3 -m http.server 8000
```

Lalu buka http://localhost:8000. Halaman tidak bisa dibuka langsung dari file karena memuat isinya lewat `fetch`.

## Komentar

Klik kanan di mana saja, dari Beranda sampai halaman terakhir (isi, menu, judul, Preview, mockup, footer), lalu pilih **Tambah komentar di sini**. Formulir membuka GitHub Issue (perlu akun GitHub) berjudul `[komentar] sppd/SPD-14: ...`. Isi issue publik, jadi pembaca diminta tidak menulis nominal atau data pegawai. Teks yang diblok hanya ikut bila pembaca mencentangnya. Untuk membaca komentar:

```bash
python3 scripts/komentar.py               # semua yang terbuka
python3 scripts/komentar.py sppd/SPD-14   # satu bagian
```

Tutup issue di GitHub setelah komentarnya ditindaklanjuti.

Workflow **Garap komentar** memeriksa komentar tiap jam dan menggarapnya otomatis dengan pakem proyek, untuk semua komentar. Penulis di `.github/komentar-dipercaya.txt` atau komentar berlabel `garap` boleh mengubah isi dan kode, penulis lain hanya teks di sumber dengan balasan baku. Komentar yang ternyata sudah dikerjakan ditutup dengan rujukan commit. Yang butuh keputusan diberi label `perlu-konfirmasi` dan satu pertanyaan. Perlu secret repo `BRD_SANDI` dan `ANTHROPIC_API_KEY`. Detail ada di `docs/ARSITEKTUR.md`.

## Mengubah isi

Teks asli tidak ikut git. Tarik dulu dari versi terenkripsi, sunting, lalu kunci lagi:

```bash
BRD_SANDI='kata sandi' node scripts/kunci.mjs buka
# sunting sumber/halaman/... dan sumber/data/...
BRD_SANDI='kata sandi' node scripts/kunci.mjs kunci
```

Teks bab ada di `sumber/halaman/<halaman>/NN-bagian.html`. Kebutuhan (`REM-`, `SPD-`, `PEL-`, `ARS-`, `NFR-`) ada di `sumber/data/kebutuhan.json` dan dipasang di fragmen lewat `<div class="req-slot" data-ids="...">`. Setelah mengubah, jalankan:

```bash
python3 scripts/check_loc.py
python3 scripts/validate_data.py
```

Dokumen sumber (Perdir dan BRD Human Capital) tidak ikut di repo. Angka tarif dari Perdir yang dibaca lewat OCR ada di `sumber/data/*.csv` dan berstatus draft sampai diverifikasi ke dokumen asli. Kata sandi tidak disimpan di repo.

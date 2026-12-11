# Redesain mengikuti template BRD Modul Kehadiran

Template: `BRD Modul Kehadiran v1.0.docx` (folder Downloads pemilik). Keputusan pemilik, 11 Des 2026:

- Dikerjakan di situs dan Word sekaligus.
- Gaya bahasa seperti template: Indonesia dengan istilah Inggris yang lazim di kantor (workflow, approval, clock-in, evidence, download, upload, error, email, link, file, password). Tanpa istilah baku yang kolot.
- Judul dokumen: **SMILE-HC Modul Payment** (bukan BRD Modul Keuangan). Pembayar tetap disebut "Keuangan" bila menunjuk fungsi/unit.
- Tambahan: use case per peran, diagram alur per fitur, bagian Menu Karyawan dan Menu Admin di tiap fitur, lampiran Daftar Istilah dan Kode.
- Dihapus dari dokumen utama dan jadi artefak terpisah: Pertanyaan terbuka Q1 sampai Q47, matriks keterlacakan + template parameter HCP + sumber dokumen + metode ekstraksi, dan tabel kebutuhan per ID.

Lanjutan: alur penceritaan, pilihan kata, dan format Word mengikuti template penuh, lihat `docs/PANDUAN-GAYA.md`.

## Struktur target (urutan bab)

Sampul (tabel metadata: Kode Dokumen, Divisi = Deputi Bidang Human Capital, Versi, Tanggal Pembuatan), Daftar Isi, Riwayat Perubahan, lalu:

| Bab | Slug halaman | Isi |
|---|---|---|
| Dokumen | `dokumen` | Sampul dan Riwayat Perubahan |
| 1 Kebutuhan Bisnis | `bisnis` | 1.1 Latar Belakang, 1.2 Tujuan dan Manfaat (ruang lingkup jadi subbagian di 1.2). Dasar regulasi, glosarium, dan urutan rilis pindah ke Lampiran |
| 2 Kebutuhan Operasional | `arsitektur` | 2.1 Fitur Utama Sistem: pengantar, prinsip arsitektur, diagram konteks, kebutuhan integrasi, model data ringkas |
| | `remunerasi` | 2.1.1 Remunerasi |
| | `sppd` | 2.1.2 Perjalanan Dinas (SPPD) |
| | `pelatihan` | 2.1.3 Pelatihan (Hak Keuangan) |
| | `mppa` | 2.1.4 Integrasi dengan MPPA |
| | `asumsi` | 2.2 Asumsi dan Dependensi |
| | `pengguna` | 2.3 Profil Pengguna: tabel hak akses, use case per peran, level akses |
| | `penutup` (file 01) | 2.4 Lingkungan Penerapan Sistem |
| | `nonoperasional` | 2.5 Kebutuhan Non-Operasional |
| 3 Penutup | `penutup` (file 02) | Penutup |
| Lampiran | `lampiran` | A Dasar Regulasi, B Daftar Istilah dan Kode, C Urutan Rilis, D Lampiran IV dan V Perdir 26, E Usulan Perubahan Perdir, F Catatan Ketidakkonsistenan Perdir |
| Artefak | `kebutuhan` | Daftar Kebutuhan per ID (semua tabel REM, SPD, PEL, NFR, ARS, INT) |
| | `pertanyaan` | Pertanyaan Terbuka |
| | `keterlacakan` | Matriks keterlacakan aspirasi, daftar dokumen sumber, metode ekstraksi |
| | `template` | Template parameter HCP |

Artefak tampil di situs sebagai grup menu "Artefak" (di bawah Lampiran) dan diekspor sebagai file Word sendiri. Dokumen utama hanya merujuknya dengan satu kalimat dan satu link.

## Pola per fitur (seperti template)

Tiap fitur utama di halaman modul (mis. di Remunerasi: Komponen Gaji dan Tunjangan, Penggolongan dan Kenaikan, Emolumen, Calon Karyawan dan Potongan, MPP, Perhitungan Periodik) memakai kerangka:

```
<h2 id="..">2.1.1.N Nama Fitur</h2>
<h3>Ketentuan</h3>          narasi, daftar, tabel; semua kebutuhan fitur itu ditulis sebagai kalimat dengan rujukan ID di akhir, mis. (SPD-14)
<h3>Alur</h3>               satu diagram alur (figure.diagram + pre.mermaid), bila fitur punya proses
<h3>Menu Karyawan</h3>      layar yang dipakai karyawan/Traveler/peserta, dengan gambar sketsa + daftar komponen dan tombol
<h3>Menu Admin</h3>         layar yang dipakai admin (HC, Keuangan, penyelenggara pelatihan)
```

Bagian yang tidak punya layar boleh tanpa Menu Karyawan atau Menu Admin. Judul bab modul (`h2` pertama, mis. "2.1.1 Remunerasi") dengan satu paragraf pengantar. Setiap file HTML paling banyak 200 baris.

## Konvensi markup (dipakai situs dan ekspor Word)

- **Rujukan kebutuhan**: tulis `(SPD-14)` atau `(REM-20, REM-26)` di akhir kalimat. Setiap ID di `sumber/data/kebutuhan.json` wajib muncul minimal sekali di halaman modulnya. Isi kebutuhan tidak boleh hilang: tulis ulang sebagai narasi, jangan diringkas sampai angka, batas, atau pengecualian terbuang.
- **Tidak ada lagi** `<div class="req-slot">` di halaman modul. Tabel ID ada di halaman `kebutuhan` (artefak).
- **Pertanyaan**: rujuk dengan link `<a class="q" data-q="Q30" href="#/pertanyaan/Q30">Q30</a>`. Tidak ada lagi `pert-slot` di dokumen utama.
- **Diagram alur**: `<figure class="diagram"><pre class="mermaid">flowchart TD ...</pre><figcaption>Gambar N. ...</figcaption></figure>`. Boleh `flowchart LR/TD`, `subgraph` sebagai swimlane, `stateDiagram-v2`.
- **Use case**: 
  ```
  <figure class="usecase" data-kiri="Karyawan" data-kanan="Atasan">
  <ul class="uc-kiri"><li>Mengajukan SPPD</li>...</ul>
  <ul class="uc-kanan"><li>Menyetujui SPPD</li>...</ul>
  <figcaption>Gambar N. Use case ...</figcaption></figure>
  ```
  `data-kanan` dan `ul.uc-kanan` opsional. Satu aktor atau dua aktor per gambar, 6 sampai 14 fungsi per aktor.
- **Sketsa layar**: `<figure class="wf"><img data-gb="gambar/sppd-editor.png" alt="Sketsa editor SPPD"><figcaption>Gambar N. ...</figcaption></figure>`. Berkas yang tersedia (dibuat oleh `scripts/ekspor_gambar.py`): `{rem|sppd|pel}-{daftar|wizard|editor|hp|detail|picker|upload|konfirmasi}.png`, ditambah `sppd-sarana`, `sppd-ta`, `sppd-batal`, `pel-pendamping`. Di bawah gambar tulis tabel Komponen (No, Komponen, Yang terjadi saat dipakai, Kebutuhan). Isinya mengikuti `scripts/ekspor/legenda.py` dan `legenda_pop.py`.
- **Tabel**: `<div class="tbl-wrap"><table>..</table></div>`. Callout: `<div class="callout">`, `callout warn`.
- **Kode status dan istilah**: lampiran B memuat daftar istilah (glosarium lama) dan tabel kode (status SPPD, status remunerasi, status pelatihan, jenis SPPD, peran pelatihan, kode kebutuhan).

## Gaya penulisan

- Suara sistem: "Sistem mampu ...", "Admin dapat ...", "Karyawan dapat ...", seperti template. Kalimat pendek, aktif.
- Istilah Inggris dipakai bila lazim: workflow, approval, notifikasi, dashboard, upload, download, error, email, link, file, password, clock-in, evidence, mobile, web, default, parameter, on/off. Tulis tanpa huruf miring.
- Hindari: galat, unggah, unduh, surel, berkas, tautan, sandi, pemindaian, daring, luring, serta frasa AI (peran penting, perlu dicatat bahwa, bukan sekadar, ekosistem, lanskap, holistik, komprehensif, signifikan).
- Judul dokumen "SMILE-HC Modul Payment". Hindari "BRD Modul Keuangan".
- Angka, nominal, pasal Perdir, dan ID kebutuhan harus tetap sama dengan sumber. Bila ragu, jangan diubah.

## Pembagian kerja dan kepemilikan berkas

Satu pemilik per berkas. Agent tidak boleh menyentuh berkas milik agent lain.

| Pekerjaan | Pemilik (hanya boleh mengubah) |
|---|---|
| Modul Remunerasi | `sumber/halaman/remunerasi/*` |
| Modul SPPD | `sumber/halaman/sppd/*` |
| Modul Pelatihan dan MPPA | `sumber/halaman/pelatihan/*`, `sumber/halaman/mppa/*` |
| Bab umum | `sumber/halaman/{dokumen,bisnis,arsitektur,asumsi,pengguna,nonoperasional,penutup,lampiran,keterlacakan,kebutuhan}/*` |
| Kode situs | `js/`, `css/`, `index.html`, `scripts/validate_*.py`, `scripts/kunci.mjs`, `scripts/ekspor_gambar.py` |
| Ekspor Word | `scripts/ekspor_docx.py`, `scripts/ekspor/*` (kecuali `legenda*.py`, `wireframe*.py`, hanya dibaca) |
| Koordinator (bukan agent) | `sumber/data/*.json`, `terkunci/`, `docs/`, commit dan deploy |

Aturan umum untuk semua agent:

- Jangan commit, push, atau menjalankan `kunci.mjs kunci`. Koordinator yang melakukannya.
- Jangan menulis password atau nominal di berkas yang dilacak git. `sumber/` tidak dilacak, jadi isi fragmen boleh memuat nominal contoh yang sudah ada.
- Cadangan sebelum redesain ada di `/private/tmp/claude-501/s/036495353191/scratchpad/sumber_sebelum_redesain`.
- Setiap berkas `.html`, `.css`, `.js`, `.py` paling banyak 200 baris (`python3 scripts/check_loc.py`).
- Jangan memakai `cat`, `grep`, atau `sed` untuk berkas repo; pakai Read, Edit, Write.

## Kriteria selesai

- `python3 scripts/validate_data.py` bersih (aturan baru: tiap ID kebutuhan muncul di halaman modulnya, dan terdaftar di halaman `kebutuhan`).
- Tes jsdom lolos, termasuk tiap halaman baru dan semua use case dan sketsa terpasang.
- Word: `python3 scripts/ekspor_docx.py` menghasilkan dokumen utama + tiga artefak, XML valid.

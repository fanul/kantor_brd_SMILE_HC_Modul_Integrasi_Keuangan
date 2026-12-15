# Arsitektur situs SMILE-HC Modul Payment

Situs statis (HTML, CSS, dan modul ES tanpa build) yang menampilkan BRD dari fragmen HTML dan file JSON. Karena repo publik dan isinya internal, semua fragmen dan JSON diterbitkan terenkripsi dan didekripsi di browser. Isi dan tampilan dipisah, jadi mengubah kebutuhan atau pertanyaan cukup menyunting JSON.

## Prinsip

1. **Data terpisah dari kode.** Kebutuhan, pertanyaan, langkah alur, dan daftar halaman ada di `sumber/data/`. Kode tidak menyimpan isi BRD.
2. **Satu file, satu tanggung jawab.** Setiap file `.html`, `.css`, `.js`, `.py`, dan `.yml` paling banyak 200 baris (dicek `scripts/check_loc.py`).
3. **Lapisan satu arah.** `terkunci/` (ambil dan dekripsi) → `state.js` (keadaan) → `router.js` (susun halaman) → `ui/*.js` (komponen). Komponen tidak mengambil data sendiri; semua lewat `state.jget` dan `secure.getText`.
4. **Tanpa ketergantungan.** Tidak ada npm atau bundler. Tidak ada pustaka luar. Diagram digambar oleh kode sendiri di `js/bagan/`, jadi tampil tanpa internet.
5. **Kontrak data dicek mesin.** `scripts/validate_data.py` memeriksa `sumber/` di komputer penyunting sebelum `kunci`. GitHub Actions memeriksa batas 200 baris dan memastikan `terkunci/` hanya berisi file terenkripsi.

## Struktur folder

```
index.html              rangka halaman (menu, bar atas, judul, isi, dialog)
css/                    tokens, sidebar, picker, wheel, wheelpick, dialog (dari dasbor Sumber Data),
                        layout, search, content, badges, req, home, flow, mock*, motion
js/
  main.js               titik masuk: minta kata sandi bila perlu, muat data, pasang komponen, jalankan router
  secure.js             PBKDF2 + AES-GCM lewat Web Crypto, simpanan kunci di localStorage
  state.js              keadaan bersama dan bantuan kecil
  router.js             #/halaman/jangkar, memuat fragmen, memasang komponen
  pages.js              halaman buatan kode (Beranda dan tiga halaman Preview) dan urutan kelompok menu
  preview/              halaman Preview: index.js (tab Frontend dan Backend), fe/ (prototipe CRUD, wizard, tur otomatis), be/ (pemutar backend)
  ui/                   gate (layar kata sandi), komentar (klik kanan), sidebar, search, req, pert, toc, home, flow, alur, dialog, icons, wheelpick
  mock/                 kit dan sepuluh mockup (satu file per layar), dikelompokkan di index.js menurut modul
sumber/                 teks asli (TIDAK ikut git): halaman/<halaman>/NN-judul.html (satu <h2> per fragmen)
                        dan data/ (halaman, kebutuhan, pertanyaan, mockdata, preview, backend JSON dan CSV tabel Perdir)
terkunci/               hasil enkripsi sumber/ (*.enc) dan kunci.json (salt, jumlah putaran, tanda uji sandi)
js/bagan/              penggambar bagan (parse, susun, rute, tata, gambar, kamera, panel)
scripts/                check_loc.py, validate_data.py (membaca sumber/), kunci.mjs (kunci dan buka), komentar.py (baca komentar), komentar_antrean.py dan komentar_hasil.py (workflow komentar)
docs/ARSITEKTUR.md      dokumen ini
.github/workflows/      cek.yml (Data dan kode), pages.yml (Terbitkan situs), komentar.yml (Garap komentar, tiap jam)
.github/                komentar-prompt.md (pakem untuk Claude), komentar-dipercaya.txt (penulis yang komentarnya digarap otomatis)
```

## Alur kerja halaman

1. `main.js` membaca `terkunci/kunci.json`. Bila perangkat belum menyimpan kunci yang cocok, `ui/gate.js` meminta kata sandi. Lalu empat file JSON didekripsi dan menu serta kotak cari digambar.
2. `router.js` membaca hash `#/halaman/jangkar`. Untuk halaman biasa, fragmen `terkunci/halaman/<halaman>/*.html.enc` diambil paralel, didekripsi, dan dibungkus menjadi `<section class="sec">` (satu per `<h2>`, bisa dilipat).
3. Penampung `<div class="req-slot" data-ids="REM-01,...">` diisi daftar kebutuhan dari `kebutuhan.json`, lalu filter prioritas dan sumber dipasang di bar atas. `<div class="pert-slot">` diisi daftar pertanyaan. `<div class="mock-slot" data-mock="sppd-form">` memasang mockup.
4. Blok `<pre class="mermaid">` tetap ditulis dengan sintaks mermaid (flowchart, stateDiagram-v2, erDiagram), tetapi dibaca `js/bagan/parse.js` dan digambar sendiri. Tiap bagan punya kamera (seret untuk geser, tombol +/−, Ctrl + gulir), tombol **Putar alur** yang menyorot simpul satu per satu sambil memperbesar dan menggeser kamera ke simpul itu, serta **Perbesar**. Klik simpul untuk melompat ke langkah itu.
5. Jangkar (`#/sppd/SPD-14`, `#/pertanyaan/Q09`) membuka bagian yang terlipat, menggulir, dan memberi kilat.

## Kontrak data

**sumber/data/halaman.json**: `slug`, `judul`, `grup`, `ikon`, `aksen`, `latar`, `ringkas`, `bagian` (`id`, `judul`), `fragmen` (urutan file).

**kebutuhan.json**: `id` (REM-, SPD-, PEL-, ARS-, NFR-), `modul`, `halaman`, `bagian`, `prio` (`must`, `should`, `could`), `sumber` (daftar label), `q` (id pertanyaan terkait), `teks` (HTML). Setiap id harus dipasang tepat di satu `req-slot`.

**pertanyaan.json**: `id`, `judul`, `status` (`terjawab`, `sebagian`, `terbuka`), `prio` (`tinggi`, `sedang`, `rendah`), `tanya` (HTML), `dl` (pasangan label dan isi, misalnya Jawaban, Asumsi sementara), `bagian`.

**Use case, sketsa, dan Artefak** (redesain 11 Des 2026, lihat `docs/REDESAIN-TEMPLATE.md`): `<figure class="usecase" data-kiri=".." data-kanan="..">` dengan `ul.uc-kiri` dan `ul.uc-kanan` (kanan opsional, minimal 3 fungsi) digambar `js/ui/usecase.js` (`renderUseCases`) menjadi SVG di tempat: aktor stick figure, oval fungsi bertumpuk, dan garis ke tiap oval; lebar SVG mengikuti lebar figure, dan di bawah 680 px dua aktor ditumpuk. Daftar aslinya tetap ada tetapi tersembunyi (`.uc-sr`) untuk pembaca layar, pencarian, dan komentar. `<figure class="wf"><img data-gb="gambar/sppd-editor.png">` adalah sketsa layar: PNG dibuat `python3 scripts/ekspor_gambar.py` ke `sumber/gambar/`, dikunci ke `terkunci/gambar/*.png.enc`, lalu `js/ui/gambar.js` (`renderGambar`) mendekripsinya lewat `getBytes`, memasang blob URL (kotak abu selama memuat), dan membuka perbesaran di dialog saat diklik. Tabel ID kebutuhan hanya ada di halaman `kebutuhan` (tiap ID tepat sekali di `data-ids`); halaman modul menyebut ID di teks, mis. `(SPD-14)`, dan `js/ui/rujuk.js` (`renderRujukan`) menjadikannya tombol detail, dengan sebutan pertama sebagai jangkar sehingga `#/sppd/SPD-14` tetap berlaku. Grup menu `Artefak` (kebutuhan, pertanyaan, keterlacakan, template) tampil di bawah Lampiran dengan keterangan bahwa isinya dokumen pendukung terpisah (`GROUP_NOTE` di `js/pages.js`); `scripts/validate_data.py` memeriksa semua aturan ini.

Aturan isi: hanya angka dari dokumen sumber. Tabel yang dibaca lewat OCR berstatus draft dan tidak boleh diimpor sebagai parameter sebelum diverifikasi ke dokumen asli.

## Menambah isi

- **Kebutuhan baru**: `buka`, tambahkan objek ke `sumber/data/kebutuhan.json`, lalu tambahkan id-nya ke `data-ids` pada `req-slot` yang tepat.
- **Pertanyaan baru**: tambahkan ke `pertanyaan.json`. Kemajuan di Beranda dan menu terhitung otomatis.
- **Bab baru**: buat folder `halaman/<slug>/`, isi fragmen, lalu tambahkan entri di `halaman.json`.
- **Mockup baru**: buat `js/mock/<nama>.js` yang mengekspor `mount<Nama>(el)`, daftarkan di `js/mock/index.js`.

## Aturan tampilan (wajib)

Tema mengikuti dasbor Sumber Data (clay pastel ungu, tema terang tetap).

1. **trail-code dipakai di setiap sesi.** Pasang sekali: `npm install -g @trailhq/trail-code`, lalu `trail init --no-agents` di akar repo. Sebelum menjelajah kode, baca `.trail/learnings/` dan pakai `trail ask`. Sebelum commit, jalankan `trail check`. Keputusan baru disimpan dengan `trail note`.
2. **Warna hanya dari `css/tokens.css`** dan delapan pasangan aksen/latar: ungu `#8b74e8/#ece6ff`, pink `#ee6f92/#ffe3ea`, kuning `#eaa92a/#fff1cf`, biru `#5b8def/#e1ecff`, hijau `#3fb27a/#dcf5e6`, oranye `#f0874a/#ffe6d6`, cyan `#2fb0d6/#dbf3fb`, violet `#b56ee0/#f5e3ff`. Baik memakai hijau `#257a4c`, buruk merah `#b23a56`. Tombol aktif memakai gradasi ungu `#9a85ec` ke `#6f59d4`.
3. **Animasi hanya dari `css/motion.css`** dan wajib mati pada `prefers-reduced-motion`.
4. **Dropdown memakai pemilih roda** `js/ui/wheelpick.js`, bukan `<select>`. Filter halaman ada di bar atas dengan tombol "Atur ulang" dan kalimat "Menampilkan X dari Y".
5. **Tulisan** memakai bahasa Indonesia yang lugas: kalimat aktif, angka dan nama yang konkret, tanpa pembuka basa-basi, tanpa tanda pisah panjang berulang, dan tanpa kalimat penutup yang mengulang. Yang tidak diketahui ditulis tidak diketahui, lalu dimasukkan ke Pertanyaan.

## Preview (Frontend dan Backend)

Grup menu **Preview** berisi tiga halaman: `preview-remunerasi`, `preview-sppd`, `preview-pelatihan`. Alamat lama `#/alur` dan `#/mockup` dialihkan ke `preview-sppd`.

- **Frontend** (`js/preview/fe/`): prototipe CRUD yang bisa dipakai. `app.js` memegang keadaan dan satu fungsi `act(nama, a1, a2)`; semua klik pengguna dan tur otomatis lewat fungsi itu. Layar: `daftar.js` (tabel, pencarian, filter), `wizard.js` (kartu jenis, isian, tinjau), `editor.js` (kepala dokumen, tabel peserta, ringkasan, tombol aksi), `modal.js` (rincian karyawan, pilih karyawan, unggah Excel, konfirmasi dan memo). `tour.js` memutar tur dengan kursor palsu yang mengklik dan mengetik sungguhan lewat atribut `data-t`. Dropdown memakai `wheelpick.js`, bukan `<select>`.
- **Rumus** ada di data, bukan di kode: `ekspresi.js` mengevaluasi string rumus dari `preview.json` (`p` peserta, `k` komponen, `v` variabel, `d` dokumen, `par` parameter, dan fungsi di `fn.js`). Nominal dan tarif hanya ada di `sumber/data/preview.json`.
- **Panggung berfokus** (`js/preview/panggung.js`): web, backend, dan ponsel adalah tiga panel berukuran tetap yang diskalakan dengan `transform`. Satu panel menjadi fokus (besar), dua lainnya mengecil di dok bawah. Lebar panel web dan backend mengikuti rasio panggung supaya UI mengisi layar. Koreografi di `js/preview/index.js`: aksi yang punya entri `sinkron` memindah fokus ke backend (UI dijeda, langkah bertanda `penting` diterangkan lebih lama), lalu ke ponsel bila ada notifikasi baru, lalu kembali ke UI. Tur ikut berpindah fokus mengikuti elemen yang dituju. Tombol Layar penuh memberi kelas `pv-full`; Esc keluar. Panel yang sedang fokus bisa di-zoom 1x sampai 4x dan digeser (`panggung.js`): tombol minus, persen, dan plus di bilah panggung, Ctrl atau pinch + roda (zoom ke arah penunjuk), roda biasa untuk menggeser saat sudah diperbesar, dan Spasi + seret. Saat diperbesar, panel memakai seluruh tinggi panggung dan dok bawah disembunyikan. Zoom kembali ke 100% bila fokus pindah panel, dan `jangkau(el)` menggeser panel agar elemen yang dituju tur tetap terlihat.
- **Paritas tiga modul**: wizard Remunerasi, SPPD, dan Pelatihan sama-sama punya langkah karyawan dengan estimasi (`kind: "peserta"`), komponen biaya yang dipetakan ke mata anggaran dengan saldo (`t: "komp"`, `fe/komp.js`), dan aturan tanggal (`aturan` di langkah, `min` dan `max` di field). Remunerasi menambah TMT untuk rapel, Pelatihan menambah kajian LNA yang memblokir perhitungan sampai disetujui di ponsel.
- **Ponsel kedua** (`fe/hp.js`, `fe/hpaksi.js`): notifikasi untuk penyetuju, Traveler (absen geo-tagging dan klaim), Keuangan (verifikasi dan bayar), Deputi Learning (kajian LNA), kantor cabang (SPPD anak), dan pegawai (slip). Aksi akhir di web (`mppa-ok`) memanggil `hpMulai`; aksi ponsel (`hp-setuju`, `hp-tolak-ok`, `hp-bayar`, `hp-absen`) mengubah status dokumen di web lewat `act()` yang sama.
- **Rantai persetujuan SPPD** (`fe/rantai.js`, `sppd.mppa.rantai` di `preview.json`): tiap baris `[penyetuju, syarat, status, keterangan]`. Keputusan pemilik 11 Des 2026: semua SPPD dalam negeri disetujui atasan langsung lalu Kepala Unit Kerja (backdate hanya diberi penanda, pemilik anggaran tetap langkah tambahan, luar negeri belum berubah menunggu Q40). Bila atasan langsung pemohon adalah Kepala Unit Kerja hanya satu tahap (`sppd.organisasi.atasanKepala`, asumsi Q48). Status SPPD dan pita tahap dibaca dari baris rantai, bukan dari regex; ponsel penyetuju memuat tiga tugas bawaan (`sppd.hp.awal`) sehingga indeks `hp-notif:N` pada tur digeser tiga.
- **Sinkron**: `act()` memanggil `onEvent(nama)`. `preview.json` berisi `sinkron` per modul: peristiwa → `[indeks skenario backend, langkah awal, langkah akhir]`; `be/player.js` memutar rentang itu. Saat tur melompat (`seek`), `app.senyap(true)` mencegah peristiwa diteruskan.
- **Backend** (`js/preview/be/player.js`): diagram urutan pesan antar komponen, pseudo-kode yang disorot, dan data pada tiap langkah, dari `sumber/data/backend.json`.
- **`preview.json`**: `par`, `ter`, `fare`, `tarif`, `peg` (karyawan contoh), dan satu blok per modul (`rem`, `sppd`, `pel`) berisi `jenis`, `wizard`, `kolom`, `cek`, `unggah`, `mppa`, `seed`, `tur` (langkah tur: `a` klik, isi, lihat, atau tunggu; `t` hook `data-t`), dan `rek` (rekomendasi desain beserta id kebutuhan).
- **`backend.json`**: per modul daftar `skenario`, masing-masing `pelaku`, `kode` (baris pseudo-kode), dan `langkah` (`dari`, `ke`, `pesan`, `baris`, lalu `kv` atau `tabel`, `tulis`, `cat`).
- Skenario beranimasi lama (alur.json, layar.json, dan mesin adegan) dihapus: semua alurnya, termasuk SPPD luar negeri, kini ada di prototipe Preview. Mockup `js/mock/` tinggal enam yang disisipkan di halaman BRD lewat `.mock-slot`.
- Luar negeri (`jenis` `ln` di SPPD): `tarifLn` memuat Lampiran II (Singapura, Jepang, Australia) dan `tarifLnB` Lampiran III (enam negara berbatasan, jenis d), keduanya dibaca dari gambar halaman Perdir 16 dan dicocokkan angka demi angka. Jas dan musim dingin dari `par.jas` dan `par.dingin` (Lampiran IV) menurut tingkat jabatan, musim dingin menurut bulan berangkat, dan jenis d tidak mendapat keduanya. Level uang harian dan penginapan menurut grade (keputusan A13, lihat Q45).
- Pelatihan pensiun: yang lebih dulu pensiun menjadi peserta dan pasangannya pendamping (Perdir 36 Ps.4(3)); `pdpAlasan` di `fe/modal.js`. Hak pendamping: penginapan, uang saku sekali, tiket. Sertifikasi: hanya biaya ujian bila lulus. Kajian LNA mengikuti `m.program` lewat `perluLna` di `fe/fn.js`, bukan jenis kartu. Honorarium dibaca dari jabatan (`honJl`, `honMateri`) dan peran (penguji, assessor, coach, direksi), dengan batas honor eksternal sebagai pemeriksaan.
- PPh 21 ditanggung BPJS TK (`pphBy: "bpjstk"` untuk semua, keputusan A01): tampil sebagai informasi dan tidak memotong gaji yang diterima. Tanggal bayar dari `tglBayar` di `fe/hpaksi.js` dengan `par.libur`.
- Alat HC (`fe/lanjut.js`): antrean koreksi, selisih periode, simulasi tunjangan, aturan on/off (`par.aturan`), jejak audit, serta pembatalan dan perubahan rute SPPD. Seluruhnya contoh, bukan perhitungan nyata antar periode.

## Wizard keputusan audit

Halaman `audit` (`js/ui/audit.js`, `js/ui/auditview.js`) membaca `sumber/data/audit.json` dan menyimpan pilihan pembaca di `localStorage` (`brd.audit.v1`). Halaman ini hanya merekam keputusan; tidak ada yang berubah di BRD atau Preview sebelum keputusan dilaksanakan. Ringkasan bisa disalin atau diunduh sebagai JSON. Keputusan 10 Des 2026 sudah dilaksanakan; temuan yang belum selesai dicatat sebagai Q40 sampai Q47.

## Ekspor ke Word

`BRD_SANDI=... python3 scripts/ekspor_docx.py` membuat empat file di `ekspor/` dari `sumber/` (bila belum ada: `BRD_SANDI=... node scripts/kunci.mjs buka`):

- `BRD-SMILE-HC-Modul-Payment.docx`, urutan seperti template: sampul (dua garis atas tebal, Title "Business Requirement Document" dan "SMILE-HC Modul Payment", logo `sumber/aset/logo-bpjs.png` bila ada, metadata Kode Dokumen, Divisi, Versi, Tanggal Pembuatan dengan tab; versi dan tanggal dari baris pertama tabel Riwayat Perubahan) dan Daftar Isi di halaman yang sama sebagai section 1 tanpa footer, lalu section 2 (halaman baru, Page mulai 1): Akses ke Sistem (alamat situs dan password dari env `BRD_SANDI`, tidak tersimpan di kode) dan halaman non-artefak menurut `halaman.json`. Riwayat Perubahan tidak ikut ke Word (keputusan 11 Des 2026), hanya dibaca untuk versi dan tanggal; di situs halamannya tetap ada. Tingkat heading mengikuti nomor judul (1. = H1, 1.1 = H2, 2.5.1 = H3, judul tanpa nomor satu tingkat di bawah judul bernomor terakhir), kecuali halaman yang memuat nomor empat tingkat (modul 2.1.N) digeser satu tingkat seperti template: 2.1.N = H2, fitur 2.1.N.M = H3, Ketentuan/Alur/Menu Karyawan/Menu Admin = H4, subnya H5 (`susun.tulis` mengatur `Konversi.geser`). Daftar Isi `\o "1-3"` jadi berhenti di fitur; grup "Bab N ..." yang belum punya halaman sendiri mendapat H1 "N. ...". `req-slot` dan `pert-slot` tidak dirender, dan rujukan ID kebutuhan (`(SPD-14)`, ID telanjang `[A-Z]{3}-nn`) dibuang oleh `ekspor/rujukan.py`; kolom tabel yang jadi kosong karenanya ikut dibuang. Paragraf "Dokumen pendukung" ditambahkan di akhir Penutup hanya bila fragmen Penutup belum memuatnya.
- `SMILE-HC-Modul-Payment-Artefak-Daftar-Kebutuhan.docx` (halaman `kebutuhan`; tanpa `req-slot`, tabel dibentuk per kelompok REM, SPD, PEL, ARS, INT, NFR dari `kebutuhan.json`), `...-Artefak-Pertanyaan-Terbuka.docx` (halaman `pertanyaan`), dan `...-Artefak-Keterlacakan-dan-Sumber.docx` (halaman `keterlacakan` dan `template`). Format dan sampul sama (subjudul "Artefak: ..."), ID tetap tampil. `--tanpa-artefak` hanya membuat dokumen utama.

Format meniru file template (`ekspor/gaya.py`, `docx_xml.py`): US Letter 12240x15840 twips, margin 1440, header dan footer 720; badan Arial 12, spasi 1,5, rata kiri-kanan; Heading 1 18 pt (indent 432/432, halaman baru), Heading 2 14 pt (576/576), Heading 3 13 pt (kiri 720), Heading 4 12 pt, Heading 5 11 pt, semua tebal dan hitam; footer Times New Roman 10 pt tebal miring "Deputi Bidang Human Capital" dan "Page N" (tab 4680 dan 9360), header kosong. Dua section seperti template: paragraf 1 pt pembawa sectPr sesudah Daftar Isi menutup section sampul (footer kosong `footer2.xml`, rId6), section isi memakai `w:type nextPage` dan `pgNumType start=1` sehingga nomor di Daftar Isi mengikuti penomoran isi; judul Akses dan "Tentang artefak ini" tidak memakai pageBreakBefore karena halaman barunya datang dari section break. Artefak memakai susunan section yang sama. Tabel bergaris hitam (luar sz 12, dalam sz 6), sel th berlatar `c9daf8` dan tebal, isi Arial 10 rata kiri; callout jadi kotak satu sel berlatar `ececec`; tabel `.ttd` tanpa garis dan rata tengah. Butir bulat dengan indent 720/360. Gambar rata tengah dengan tajuk Arial 10 di bawahnya. Use case dan diagram alur hitam putih; sketsa layar memakai `gambar_nama.semua(preview, monokrom=True)` yang mengganti ungu dengan abu tanpa mengubah `wireframe*.py`.

Penyaring (`ekspor/bersih.py`, dipasang di `docx_xml.runs`, `blok.p`, dan penggambar sketsa): kode sumber `PD-26 Ps.27` menjadi `Perdir 26 Pasal 27` (`Ps.8(3)` menjadi `Pasal 8 ayat (3)`, `Ps.17(3)h` menjadi `Pasal 17 ayat (3) huruf h`) di dokumen utama, artefak, dan sketsa. Di dokumen utama, kalimat yang menyebut OCR sekaligus masalahnya disaring keluar; kalimat metode netral dan artefak Keterlacakan tetap utuh. `ekspor_docx.py` mencetak kalimat yang disaring. Fragmen sumber tidak perlu memuat keluhan mutu OCR, cukup tindakan untuk pembaca, misalnya angkanya perlu diimpor dari dokumen asli.

Konvensi yang dikenali: `figure.usecase` digambar ulang dengan PIL (`ekspor/usecase.py`: aktor `data-kiri` dan opsional `data-kanan`, oval dari `ul.uc-kiri` dan `ul.uc-kanan`). `figure.wf` dengan `<img data-gb="gambar/<nama>.png">` diganti sketsa dari `ekspor/gambar_nama.py`: `semua(preview)` mengembalikan `{nama: png}` untuk `{rem|sppd|pel}-{daftar|wizard|editor|hp|detail|picker|upload|konfirmasi}`, `sppd-sarana`, `sppd-ta`, `sppd-batal`, `pel-pendamping`, digambar dari `preview.json` lewat `ekspor/wireframe.py` dan `wireframe_pop.py` (nomor merah dijelaskan di `legenda.py` dan `legenda_pop.py`; ubah bila perilaku Preview berubah). Diagram `pre.mermaid` digambar `ekspor/diagram.py`. Subbagian lama "Sketsa Layar dan Komponen UI" mati secara default (`sketsa.AKTIF`, atau `--sketsa-otomatis`). Preview dan Keputusan audit tidak ikut. Tanpa pustaka luar: .docx ditulis langsung (`scripts/ekspor/`). Hasilnya memuat teks asli, jadi `ekspor/` ada di `.gitignore`. Daftar isi diisi Word saat dokumen dibuka (klik Ya pada permintaan memperbarui bidang). Pratinjau QuickLook (`qlmanage -t`) tidak menampilkan page break, section break (Akses tampak menempel di halaman sampul), garis paragraf, dan tab, jadi posisi sampul hanya pasti di Word.

## Komentar pembaca

`js/ui/komentar.js` menangkap klik kanan di area isi. Elemen terdekat dicari dari yang paling spesifik: kebutuhan (`.rq`), pertanyaan (`.pq`), bagian (`.sec`), lalu halaman. Id-nya menjadi rujukan `halaman/bagian`, misalnya `sppd/SPD-14`. Menu menawarkan tambah komentar (formulir lalu GitHub Issue baru di tab baru dengan label `komentar`) dan lihat komentar bagian itu (pencarian Issue). Shift + klik kanan tetap membuka menu bawaan browser. Alasan memakai Issue: situs statis tanpa server, dan komentar tetap terlacak, bisa ditutup, dan bisa dibaca mesin lewat `scripts/komentar.py`. Konsekuensinya komentar publik dan butuh akun GitHub. Teks yang diblok pembaca tidak pernah ikut otomatis, karena isinya hasil dekripsi.

**Garap otomatis** (`.github/workflows/komentar.yml`, tiap jam pada menit 17 dan bisa dijalankan manual): `komentar_antrean.py` memilih semua Issue terbuka yang judulnya diawali `[komentar]` (labelnya tidak dipakai, karena Issue yang dibuat dari situs tidak berlabel), dalam dua tingkat karena Issue publik bisa ditulis siapa saja dan isinya tidak boleh menjadi perintah. Tingkat dipercaya: penulis ada di `.github/komentar-dipercaya.txt` atau Issue berlabel `garap` (hanya pemilik repo yang bisa memberi label), boleh mengubah isi, tampilan, dan kode. Tingkat tidak dipercaya: hanya teks di `sumber/` yang berubah (yang di-commit hanya `terkunci/`) dan balasannya kalimat baku tanpa teks bebas dari model. Satu putaran satu tingkat, yang dipercaya didahulukan. Sebelum menyunting, Claude memeriksa apakah komentar sudah terpenuhi (teks sumber, `trail grep`, `.trail/learnings/`, `git log`). Bila sudah, statusnya `sudah-dikerjakan` dan `komentar_hasil.py` menutup Issue dengan rujukan commit dan catatan learning yang diverifikasi dulu di repo, tanpa menyunting apa pun. Bila antrean kosong, workflow selesai tanpa memanggil Claude. Bila ada: `kunci.mjs buka`, lalu Claude menyunting `sumber/` dengan aturan di `.github/komentar-prompt.md` (alat dibatasi ke baca, sunting, dan dua skrip pemeriksa; tanpa sandi dan tanpa token), `scripts/`, `.github/`, dan `.claude/` dikembalikan ke versi `main`, `validate_data.py` dan `check_loc.py` dijalankan, `kunci.mjs kunci` dengan hanya berkas yang isinya berubah dipertahankan, commit hanya dari `terkunci/` (tingkat dipercaya: ditambah `js/`, `css/`, `docs/`, `.trail/learnings/`, `README.md`, dan `index.html`; ditolak bila ada nominal terbuka), push ke `main`, lalu `pages.yml` dipicu lewat `workflow_dispatch` karena push dengan `GITHUB_TOKEN` tidak memicu workflow lain. Hasilnya ditulis ke `.komentar/hasil.json` dan `komentar_hasil.py` menutup Issue yang selesai. Komentar yang butuh keputusan diberi label `perlu-konfirmasi` dan satu pertanyaan, lalu dilewati sampai labelnya dicabut. Secret yang diperlukan: `BRD_SANDI` dan `ANTHROPIC_API_KEY`. `trail grep` dipasang di runner (`@trailhq/trail-code`) untuk memeriksa komentar yang sudah dikerjakan, tetapi `trail check` tidak dijalankan di sana karena sering salah menandai.

## Enkripsi

- Format file: 12 byte IV acak, cipherteks AES-256-GCM, lalu 16 byte tag. Kunci diturunkan dari kata sandi dengan PBKDF2-SHA256, 600.000 putaran, salt 16 byte di `kunci.json`. `kunci.json` juga memuat satu string tetap yang dienkripsi, dipakai untuk menguji sandi tanpa mendekripsi seluruh isi.
- Setelah sandi benar, kunci turunan diekspor dan disimpan di `localStorage` (`brd.kunci.v1`). Kata sandi tidak disimpan. Pada kunjungan berikutnya kunci itu dicoba lebih dulu, jadi layar sandi tidak muncul.
- `kunci` memakai ulang salt lama supaya kunci yang sudah tersimpan di perangkat pembaca tetap berlaku (`BRD_SALT_BARU=1` memaksa salt baru).
- Ganti sandi: jalankan `buka` dengan sandi lama, lalu `kunci` dengan sandi baru dan `BRD_SALT_BARU=1`. Perangkat yang sudah menyimpan kunci lama akan gagal memverifikasi dan diminta sandi lagi.
- Batas: isi terenkripsi bisa diunduh siapa pun, jadi kekuatannya sama dengan kekuatan kata sandi. Judul halaman, nama file, dan ukuran file tetap terlihat. Menjadikan repo private lebih kuat dari ini.
- Kata sandi tidak boleh ada di file yang dilacak git. Teks asli (`sumber/`) di-gitignore, dan `cek.yml` menolak push yang memuat `sumber/` atau file tidak terenkripsi di `terkunci/`.

## Penerbitan

- **GitHub Pages** lewat `pages.yml` (sumber Pages = GitHub Actions). Workflow berjalan setelah `cek.yml` ("Data dan kode") lulus di `main`, lalu mengunggah isi repo. `.nojekyll` membuat semua file disajikan apa adanya.
- **Lokal**: modul ES dan `fetch` tidak jalan dari `file://`. Jalankan `python3 -m http.server` di akar repo.
- **Repo publik.** Dokumen sumber internal (PDF) dan teks asli (`sumber/`) ditolak oleh `.gitignore`. Hanya `terkunci/` yang terbit.

## Keputusan dan pertimbangan

- **Kebutuhan di JSON, bukan di tabel HTML.** Memungkinkan filter, pencarian, dan dialog detail dari satu sumber, dan validasi bahwa setiap kebutuhan dipasang sekali.
- **Fragmen per `<h2>`.** Menjaga setiap file di bawah 200 baris dan memudahkan koreksi satu bagian.
- **Tanpa pustaka luar.** Diagram digambar `js/bagan/` dan prototipe Preview ditulis sendiri, jadi BRD tetap jalan di jaringan kantor yang tidak mengizinkan CDN.
- **Sandi diminta sekali per perangkat.** Menyimpan kunci turunan di `localStorage` menghindari input berulang dan tidak membuka kata sandi aslinya. Siapa pun yang punya akses ke profil browser itu bisa membaca isi, sama seperti sesi login biasa.
- **Tanpa pengujian di browser.** Rangkaian ini diuji dengan jsdom (termasuk layar sandi, sandi salah, dan sandi benar) untuk memastikan semua halaman terbentuk tanpa galat; tampilan visual perlu dicek manual di browser.

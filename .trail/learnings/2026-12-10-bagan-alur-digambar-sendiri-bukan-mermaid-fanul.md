---
title: "Bagan alur digambar sendiri, bukan mermaid"
author: Fanul
date: 2026-12-10
branch: main
cost: { minutes: 77, tokens: 890444 }
id: l-0b321d78
scope: repo
status: active
src: agent
touches:
  - js/bagan/panel.js
  - js/bagan/kamera.js
  - js/bagan/tata.js
  - js/ui/flow.js
  - js/preview/index.js
  - js/preview/fe/app.js
  - js/preview/fe/tour.js
  - js/preview/be/player.js
  - js/pages.js
  - js/preview/fe/hpaksi.js
---

Mermaid dibuang because tidak punya kamera: Putar alur hanya mewarnai simpul, tidak bisa fokus atau zoom ke simpul yang sedang diputar, dan tata letaknya tidak bisa dikendalikan. Sekarang `js/bagan/parse.js` membaca sintaks mermaid yang sama (flowchart, state, ER) dari blok pre.mermaid, sehingga sumber diagram di sumber/halaman tidak diubah. `js/bagan/tata.js` dan `js/bagan/susun.js` menata simpul berlapis atau per kelompok, `js/bagan/kamera.js` mengatur geser, zoom dan perpindahan kamera, `js/bagan/panel.js` memutar langkah. Fungsi `sumberTeks` di `js/bagan/panel.js` wajib ada because pengurai HTML mengubah <br/> di dalam pre menjadi elemen; otherwise judul dan keterangan simpul menyatu jadi satu kata. Keterangan langkah melayang di dalam kanvas because di bawah kanvas ia keluar layar saat halaman digulir, dan kamera memusatkan simpul di area yang tidak tertutup keterangan.
Alur proses dan Mockup digabung menjadi grup Preview (Remunerasi, SPPD, Pelatihan) because isinya hampir sama dan pemilik BRD ingin satu halaman per modul dengan tab Frontend dan Backend. Frontend adalah prototipe CRUD yang bisa dipakai di `js/preview/fe/app.js`: semua klik pengguna dan tur otomatis lewat act() yang sama, jadi tur tidak punya jalur khusus yang bisa menyimpang dari UI. Rumus hitung ada di sumber/data/preview.json dan dievaluasi `js/preview/ekspresi.js`; otherwise nominal dan tarif harus ditulis di kode yang ikut git, padahal repo publik dan nominal wajib terenkripsi. Evaluator memakai Function dengan daftar larangan kata kunci, dan harus mengizinkan kurung siku karena rumus memakai indeks seperti m.legs[0]. Backend di `js/preview/be/player.js` membaca sumber/data/backend.json. Alamat lama #/alur dan #/mockup dialihkan di `js/router.js` ke preview-sppd. Di jsdom, Event global Node bukan Event jsdom, jadi event sintetik dibuat dari ownerDocument.defaultView.
Alur proses dan Mockup digabung menjadi grup Preview because isinya hampir sama dan pemilik BRD ingin satu halaman per modul dengan tab Frontend dan Backend. Prototipe di `js/preview/fe/app.js` memakai act() yang sama untuk klik pengguna dan tur otomatis, otherwise tur bisa menyimpang dari UI. Rumus hitung ada di sumber/data/preview.json dan dievaluasi `js/preview/ekspresi.js` because nominal dan tarif tidak boleh ditulis terbuka di repo publik. Evaluator mengizinkan kurung siku karena rumus memakai indeks seperti m.legs[0]. Backend di `js/preview/be/player.js` membaca sumber/data/backend.json. Alamat lama #/alur dan #/mockup dialihkan di `js/router.js`. Di jsdom, Event global Node bukan Event jsdom, jadi event sintetik dibuat dari ownerDocument.defaultView.
Sinkron frontend dan backend memakai satu pintu: act() di `js/preview/fe/app.js` memanggil onEvent(nama) dan `js/preview/index.js` memetakannya lewat preview.json ke rentang langkah `js/preview/be/player.js`. Saat tur melompat dengan seek, app.senyap(true) dipakai because tanpa itu setiap langkah instan memutar ulang backend dan menimpa skenario yang benar. Ponsel kedua (`js/preview/fe/hpaksi.js`) mengubah status dokumen lewat act yang sama, otherwise status di web dan di ponsel bisa berbeda. Aturan Function di ekspresi.js menolak panah => , jadi rumus yang butuh iterasi dibuat sebagai fungsi bantu di fn.js (misalnya tanpaSarana).
Sistem skenario beranimasi lama (alur.json, layar.json, js/ui/adegan.js) dihapus after luar negeri masuk prototipe, because tidak ada lagi alur yang hanya diperagakan di sana dan dua cara memperagakan hal yang sama saling menyimpang. Tarif luar negeri di preview.json adalah angka contoh karena Lampiran II tidak ada di data; otherwise angka karangan bisa dikira tarif Perdir. Pendamping memakai pdpAlasan di `js/preview/fe/modal.js` sebagai satu-satunya tempat aturan pasangan sesama karyawan dan urutan keluarga inti, sehingga tombol, tur, dan backend memakai alasan yang sama. Aksi formulir dipisah ke `js/preview/fe/aksiform.js` because app.js melewati batas 200 baris.
Halaman audit hanya merekam keputusan (brd.audit.v1) dan menyalin ringkasan ke chat, because audit tidak boleh mengubah BRD atau Preview sebelum pemilik memutuskan. Data temuan ada di sumber/data/audit.json (terenkripsi), dibuat dari skrip scratch.
Tarif luar negeri di fn.js (lnTarif) dan preview.json dibaca dari gambar halaman PDF Perdir 16, bukan OCR, because digit OCR berderau. Honor pelatihan dibaca dari jabatan dan peran (honJl di fn.js) dan LNA dari sifat program (perluLna), because Perdir 36 mengaturnya begitu. Seed Preview mengambil angka dari mesin hitung.
Jalankan python3 scripts/ekspor_docx.py (butuh sumber/, buka dulu dengan BRD_SANDI=... node scripts/kunci.mjs buka); hasil di ekspor/ dan ekspor/ ada di .gitignore because isinya teks asli BRD sedangkan repo publik. Penulis .docx tanpa pustaka luar (zipfile + XML): python-docx tidak terpasang. Periksa hasil dengan mengonversi ke PDF lewat Microsoft Word (osascript: open, save as ... file format format PDF) lalu render halamannya dengan fitz, because QuickLook salah menampilkan tabel dan page break. Jebakan: tblW harus pct 5000, tiap h1 memakai pageBreakBefore (bukan paragraf br), judul Daftar Isi memakai gaya tanpa outlineLvl, kolom tabel tanpa lebar dibagi menurut panjang isi, dan sisi mermaid yang sejajar digabung jadi satu panah di diagram.py. Diagram erDiagram belum digambar, jatuh ke tabel keterangan. Pola .gitignore harus `/ekspor/` (berjangkar), because `ekspor/` tanpa garis miring juga mengabaikan scripts/ekspor/ yang berisi kodenya.

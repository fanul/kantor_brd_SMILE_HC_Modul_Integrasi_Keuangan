---
title: "Situs BRD: terenkripsi di repo publik, fragmen plus JSON, tema clay, deploy Pages"
author: Fanul
date: 2026-12-10
cost: { minutes: 1, tokens: 4342 }
id: l-6145e7b1
scope: repo
status: active
src: agent
touches:
  - js/secure.js
  - scripts/kunci.mjs
  - js/router.js
  - ".github/workflows/pages.yml"
  - docs/ARSITEKTUR.md
---

## Decided
- BRD Modul Keuangan SMILE-HC dibangun sebagai situs statis tanpa build, mengikuti repo dasbor Sumber Data milik fanul: tema clay ungu di `css/tokens.css`, pemilih roda `js/ui/wheelpick.js`, batas 200 baris per file lewat `scripts/check_loc.py`, deploy GitHub Pages lewat `.github/workflows/pages.yml` setelah `.github/workflows/cek.yml` lulus, dan `.nojekyll`.
- Repo tujuan publik tetapi isi BRD internal (nominal tunjangan, tarif perjalanan dinas), jadi seluruh teks asli ada di folder lokal `sumber/` (di-gitignore) dan yang terbit hanya `terkunci/*.enc`: AES-256-GCM, kunci dari PBKDF2-SHA256 600.000 putaran, dibuat dengan `scripts/kunci.mjs` dan didekripsi di browser oleh `js/secure.js`. Kata sandi dari pemilik dokumen diminta sekali per perangkat; yang disimpan di `localStorage` hanya kunci turunan, bukan sandi. Kata sandi tidak boleh masuk ke file mana pun di repo, because repo publik dan file terenkripsi bisa diunduh siapa pun.
- Kebutuhan, pertanyaan, dan alur ada di `sumber/data/*.json`, dan teks bab di `sumber/halaman/<halaman>/` dipecah per h2, because kebutuhan harus bisa difilter dan dicari dari satu sumber, dan HTML tunggal lama (546 baris) melanggar batas 200 baris. `scripts/validate_data.py` memeriksa `sumber/` sebelum dikunci; `js/router.js` memasang komponennya.
- Mermaid disalin ke `vendor/mermaid.min.js` karena BRD dibuka di jaringan kantor; animasi alur ada di `js/ui/flow.js`, mockup layar di `js/mock/`, dan angka tarifnya diambil dari data terenkripsi `mockdata.json`, bukan ditanam di kode.

## Tried and ruled out
- Menjalankan server lokal dari sandbox ditolak, jadi tampilan belum dicek di browser; yang diuji hanya render semua halaman dan alur sandi benar/salah lewat jsdom.
- Tabel tunjangan kemahalan setempat dari OCR dibuang: spot-check menemukan digit salah yang lolos validasi urutan, jadi diisi HCP lewat halaman template.
- Commit pertama yang berisi teks terbuka dibuang dan riwayat git dibuat ulang sebelum push, because history publik tidak bisa ditarik kembali.

## Watch out
Angka Lampiran IV Perdir 26 di CSV tarif hasil OCR (991 dari 995 baris) berstatus draft dan belum boleh diimpor sebagai parameter. Kekuatan enkripsi sama dengan kekuatan kata sandi.

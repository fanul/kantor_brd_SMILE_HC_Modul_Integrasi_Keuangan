---
title: "Garap komentar otomatis tiap jam: hanya penulis dipercaya, Claude tanpa sandi dan token"
author: Claude
date: 2026-12-15
branch: main
id: l-5d919f71
scope: repo
status: active
src: agent
touches:
  - ".github/workflows/komentar.yml"
  - ".github/komentar-prompt.md"
  - ".github/komentar-dipercaya.txt"
  - terkunci/perdir/ringkasan-perdir.md.enc
---

## Decided
- Workflow `.github/workflows/komentar.yml` memeriksa Issue berlabel `komentar` tiap jam (menit 17) dan menggarapnya dengan pakem proyek di `.github/komentar-prompt.md`. Bila antrean kosong, Claude tidak dipanggil.
- Yang digarap hanya Issue dari login di `.github/komentar-dipercaya.txt` atau berlabel `garap` (hanya pemilik repo yang bisa memberi label), because Issue itu publik dan teksnya bisa berisi instruksi yang menyamar sebagai komentar, sementara workflow memegang kunci BRD dan hak push.
- Claude hanya boleh baca, sunting, dan menjalankan `validate_data.py` dan `check_loc.py`. `BRD_SANDI` dan token GitHub tidak pernah ada di prosesnya: `kunci.mjs buka` dan `kunci` serta commit, push, dan penutupan Issue dijalankan langkah biasa. `scripts/`, `.github/`, dan `.claude/` dikembalikan ke versi `main` sebelum langkah yang memegang sandi atau token berjalan.
- Setelah `kunci`, hanya berkas `.enc` yang isinya berubah yang dipertahankan, supaya diff commit kecil (IV acak membuat semua `.enc` berubah tiap kali dikunci).
- Push dengan `GITHUB_TOKEN` tidak memicu workflow lain, jadi pemeriksaan "Data dan kode" diulang di dalam workflow dan "Terbitkan situs" dipicu lewat `workflow_dispatch`.
- Komentar yang butuh keputusan diberi label `perlu-konfirmasi` dan satu pertanyaan, lalu dilewati sampai labelnya dicabut. Teks keluaran Claude yang memuat angka nominal diganti, because komentar dan commit bersifat publik.
- Ringkasan Perdir 36/2018, 16/2024, 26/2024, dan 8/2025 beserta daftar selisih yang menunggu konfirmasi (S-01 sampai S-07) ada di `terkunci/perdir/ringkasan-perdir.md.enc`, dikunci dengan sandi dan salt yang sama dengan BRD. Teks terbukanya hanya di `sumber/perdir/` lokal, because repo publik dan isinya memuat nominal dan keputusan internal yang belum dikonfirmasi.
- Berkas dikunci satu per satu dengan kunci yang sudah ada, tanpa membuka isi BRD lain, supaya diff commit hanya satu berkas.

## Tried and ruled out
- Memproses semua Issue publik, atau memberi `BRD_SANDI` ke proses Claude: ditolak karena satu Issue berisi instruksi bisa membocorkan teks BRD ke repo publik.
- Paket npm `trail-code` (fork pihak lain) tidak dipasang. CLI yang dipakai adalah `@trailhq/trail-code`, sesuai `.trail/hook.cjs`.

## Watch out
- Secret repo `BRD_SANDI` dan `ANTHROPIC_API_KEY` harus diisi pemilik, kalau tidak langkah "Cek secret" gagal dan Issue tetap terbuka.
- GitHub menunda jadwal saat beban tinggi dan menonaktifkannya setelah 60 hari tanpa aktivitas repo.
- `trail check` tidak dijalankan di dalam workflow karena CLI belum terpasang di runner.
- Halaman BRD belum menampilkan berkas ini. Tabel tarif antar kota Perdir 26 (halaman 39 sampai 48) dan tabel gaji pokok Perdir 8 belum terbaca.

---
title: "Garap komentar memproses semua komentar, dua tingkat kepercayaan"
author: Claude
date: 2026-12-15
branch: main
id: l-8371f704
scope: repo
status: active
replaces: l-5d919f71
src: agent
touches:
  - scripts/komentar_antrean.py
  - scripts/komentar_hasil.py
  - ".github/workflows/komentar.yml"
  - ".github/komentar-prompt.md"
  - ".github/komentar-dipercaya.txt"
---

## Decided
- Antrean di `scripts/komentar_antrean.py` berisi semua komentar terbuka, because pemilik repo meminta tidak ada komentar yang menggantung hanya sebab penulisnya belum tercatat di `.github/komentar-dipercaya.txt`.
- Dua tingkat: penulis di daftar atau berlabel `garap` boleh mengubah isi, tampilan, dan kode. Penulis lain hanya mengubah teks di `sumber/` dan hanya `terkunci/` yang di-commit oleh `.github/workflows/komentar.yml` pada putaran itu, because Issue publik bisa berisi instruksi yang menyamar sebagai komentar.
- Balasan untuk penulis tidak dipercaya adalah kalimat baku dari `scripts/komentar_hasil.py` tanpa teks bebas model, because teks itu bisa dipakai untuk menyelundupkan data ke komentar publik.
- Satu putaran satu tingkat, yang dipercaya didahulukan, because satu putaran yang bercampur membuat batas commit tidak bisa ditegakkan per tingkat.
- Status baru `sudah-dikerjakan` di `.github/komentar-prompt.md`: komentar yang sudah terpenuhi ditutup dengan rujukan commit dan catatan learning, because `scripts/komentar_hasil.py` memverifikasi dulu keduanya di repo sehingga isi balasan tidak bergantung pada klaim model.
- Pertahanan yang tetap berlaku untuk semua tingkat: sandi tidak masuk ke proses Claude, alat Claude dibatasi, `scripts/` dan `.github/` dikembalikan sebelum kunci ulang, hanya berkas `.enc` yang bisa terkirim.
- `ambil()` di `scripts/komentar_antrean.py` mengambil semua Issue terbuka tanpa filter label dan memilih lewat judul `[komentar] ...` di `parse`, because ke-16 Issue komentar yang ada tidak satu pun berlabel `komentar`, sehingga filter lama membuat antrean selalu kosong.

## Tried and ruled out
- Tetap membatasi antrean ke penulis tepercaya: ditolak pemilik repo, because komentar yang sudah beres tetap terbuka dan tidak pernah ditutup.
- Memberi `BRD_SANDI` ke proses Claude: tetap ditolak, because satu Issue yang berisi instruksi bisa membocorkan teks BRD ke repo publik.
- Memberi label `komentar` ke Issue lama secara manual: ditolak, because Issue baru dari situs tetap tidak berlabel dan masalahnya muncul lagi.

## Risiko sisa
- Komentar jahat yang menyuruh mengubah isi BRD lewat teks sumber tetap mungkin lolos ke commit terenkripsi, jadi pemilik perlu meninjau commit dari putaran otomatis.

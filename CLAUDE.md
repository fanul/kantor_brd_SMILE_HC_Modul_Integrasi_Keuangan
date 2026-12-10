# BRD Modul Keuangan SMILE-HC

Situs statis tanpa build step. Baca `docs/ARSITEKTUR.md` sebelum mengubah apa pun, terutama bagian "Aturan tampilan (wajib)".

- Pakai trail-code di setiap sesi: baca `.trail/learnings/`, cari kode dengan `trail ask` atau `trail grep`, jalankan `trail check` sebelum commit, dan simpan keputusan baru dengan `trail note`.
- Teks asli BRD ada di `sumber/halaman/<halaman>/*.html` (fragmen) dan `sumber/data/*.json`, tidak ikut git. Yang diterbitkan hanya `terkunci/` (AES-GCM). Tarik teks asli dengan `BRD_SANDI=... node scripts/kunci.mjs buka`, sunting, lalu `node scripts/kunci.mjs kunci` sebelum commit. Kata sandi tidak boleh ditulis ke file mana pun di repo. Kebutuhan, pertanyaan, dan langkah alur hidup di JSON, bukan di HTML.
- Warna, animasi, dropdown (pemilih roda `js/ui/wheelpick.js`, bukan `<select>`), dan komponen halaman baru harus sama dengan tema yang sudah ada.
- Setiap file `.html`, `.css`, `.js`, `.py`, `.yml` paling banyak 200 baris (`python3 scripts/check_loc.py`). Data divalidasi dengan `python3 scripts/validate_data.py` (membaca `sumber/`).
- Dokumen sumber (PDF Perdir, BRD Human Capital) tidak ikut ke repo. Jangan menambahkannya.
- Jalankan lokal dengan `python3 -m http.server` di akar repo, lalu buka http://localhost:8000.
- Komentar pembaca ada di GitHub Issues (judul `[komentar] <halaman>/<bagian>: ...`). Ambil dengan `python3 scripts/komentar.py [halaman/bagian]`, perbaiki di `sumber/`, kunci ulang, dan tutup issue-nya.
- Repo ini publik. Jangan commit `sumber/` atau PDF, dan jangan menaruh kata sandi, nominal, atau tarif dalam bentuk terbuka di file yang dilacak.

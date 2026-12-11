# Panduan gaya: alur penceritaan dan pilihan kata mengikuti template Kehadiran

Keputusan pemilik, 11 Des 2026 (lanjutan dari `REDESAIN-TEMPLATE.md`):

- Format Word meniru file template penuh (dikerjakan di `scripts/ekspor/`).
- Alur penceritaan dan pilihan kata di situs dan Word mengikuti template. Rujukan ID tetap ditulis di akhir kalimat dalam kurung, mis. `(SPD-14)`, karena situs mengubahnya menjadi link. Ekspor Word membuangnya dari dokumen utama, jadi **kalimat harus tetap utuh tanpa kurung itu**.
- Isi template Kehadiran hanya informasi. Jangan menyalin fitur Kehadiran (presensi, izin, cuti, lembur). Yang boleh dipakai: dasar regulasi, ketergantungan SPPD pada Kehadiran, level akses data, alur persetujuan cabang-wilayah-pusat, kalimat penutup dan blok tanda tangan.
- Teks template lengkap: `/private/tmp/claude-501/s/036495353191/scratchpad/tpl2/template.txt`. Lembar gambar: `.../tpl2/sheet.png`.

## Alur penceritaan template

1. **Bab pembuka berupa prosa mengalir**, bukan kartu atau bullet pendek. Latar Belakang: empat paragraf (modul ini berada di mana dan dikelola siapa; fungsi dan domain datanya; kondisi saat ini; hasil yang diintegrasikan ke modul lain). Tujuan dan Manfaat: satu paragraf padat tentang peran teknologi sebagai penggerak (enabler) dan manfaat bagi perusahaan.
2. **Pengantar 2.1 Fitur Utama Sistem**: tiga sampai lima paragraf: kanal akses (web dan mobile), kondisi saat ini dan masalahnya, kebutuhan sistem terintegrasi, dan manfaat yang diharapkan (pengambilan keputusan berbasis data).
3. **Tiap fitur** (Heading 3, mis. 2.1.2.3) berisi:
   - **Ketentuan**: dibuka dengan dasar aturan ("Ketentuan terkait X mengacu pada Peraturan Direksi ... Pasal ..."), lalu "Sistem menyediakan fitur ... yang memungkinkan ...", lalu pengaturan yang fleksibel dengan daftar "antara lain:", lalu tabel data bila ada, lalu "Adapun ketentuan tertentu dari tabel di atas adalah sebagai berikut:".
   - **Alur**: satu diagram dengan kalimat pengantar dan "Cara membaca".
   - **Menu Karyawan**: "Karyawan dapat ... melalui mobile maupun web. Adapun field yang diperlukan sebagai berikut:" lalu gambar sketsa, lalu catatan (lampiran wajib, notifikasi atau reminder).
   - **Menu Admin**: "Kebutuhan admin terkait X yaitu ...", lalu reporting yang dibutuhkan ("menampilkan ... tergantung pada range tanggal pencarian dan jenis ..."), pengaturan yang bisa dilakukan, contoh kasus.
4. **Asumsi dan Dependensi**: satu paragraf pembuka (ketergantungan antar-modul, kesiapan data, integrasi, kebijakan, infrastruktur; kebutuhan baru lewat mekanisme change request), lalu butir dan tabel kita.
5. **Profil Pengguna**: tabel hak akses (Jenis User, create, read, update, delete), Level Akses (otorisasi data) berupa tabel Pengguna dan Lingkup Data, lalu Mekanisme Pengajuan (Approval Workflow) dengan diagram dan butir alur cabang, wilayah, pusat.
6. **Lingkungan Penerapan Sistem**: satu kalimat bila memang tidak ada yang lain.
7. **Penutup**: "Demikianlah Business Requirement Document (BRD) ini dibuat untuk digunakan sebagai acuan dalam proses pembuatan SMILE-HC." lalu tabel tanda tangan (Jakarta, tanggal; Yang Membuat; Mengetahui; Menyetujui) dengan nama dan jabatan dikosongkan "(nama)", "(jabatan)".
8. **Lampiran**: daftar peraturan yang dirujuk, lalu contoh mockup bertajuk "Gambar N. Contoh ...".

## Pilihan kata

- Istilah Indonesia dulu, istilah Inggris di dalam kurung pada pemakaian pertama di sebuah fitur: "bukti pendukung (evidence)", "kriteria kelayakan (eligibility criteria)", "metode perhitungan (calculation method)", "validasi sistem (system validation)", "persetujuan berjenjang (approval workflow)". Sesudahnya pakai satu istilah saja.
- Kalimat khas: "Sistem mampu ...", "Sistem menyediakan ... yang memungkinkan ...", "bersifat fleksibel", "antara lain:", "sebagai berikut", "Adapun ...", "dapat disesuaikan dengan ...", "dirancang untuk memastikan ... berjalan secara terstandarisasi, transparan, dan sesuai dengan ...".
- Subjek: "karyawan" (bukan pegawai atau pekerja), "perusahaan", "Admin", "Sistem" (huruf besar), "unit kerja", "kantor cabang, kantor wilayah, kantor pusat".
- Istilah teknis yang dipakai apa adanya: mobile, web, upload, download, export ke Excel, reporting, report, field, form, notifikasi, reminder, dashboard, default, parameter, on/off.
- Tetap hindari: galat, unggah, unduh, berkas, tautan, sandi, surel, daring, luring, serta frasa AI (peran penting, perlu dicatat bahwa, bukan sekadar, ekosistem, lanskap, holistik, komprehensif, signifikan).
- Kalimat boleh panjang tetapi satu gagasan. Hindari kalimat yang hanya berisi nama kebutuhan; pakai kalimat penuh dengan subjek dan predikat.
- Jangan memulai paragraf dengan kode atau ID. ID hanya di akhir kalimat dalam kurung.

## Contoh (sebelum dan sesudah)

Sebelum: "Uang saku ditetapkan otomatis dari tipe SPPD (SPD-11)."
Sesudah: "Sistem menetapkan uang saku secara otomatis berdasarkan tipe SPPD dan kelompok jabatan atau grade Traveler pada tanggal berangkat, mengacu pada tabel Lampiran III Perdir 26/PERDIR.04/122024 yang bertanggal efektif (SPD-11)."

Sebelum (Menu Admin): daftar komponen tanpa pengantar.
Sesudah: "Kebutuhan admin terkait SPPD yaitu pengelolaan parameter, reporting, dan pengaturan aturan on/off. Reporting yang dibutuhkan yaitu menampilkan data SPPD per individu, unit kerja, wilayah, dan nasional tergantung pada range tanggal pencarian dan jenis SPPD."

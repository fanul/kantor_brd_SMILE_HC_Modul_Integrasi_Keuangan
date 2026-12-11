"""Keterangan nomor untuk wireframe layar detail karyawan dan popup. Isinya mengikuti perilaku Preview."""

DETAIL = lambda isian, rumus, kb: [
    (1, "Judul popup", "Nama, NPK, unit kerja, golongan, dan grade karyawan. Semuanya dari Database Pegawai, tidak diketik.", "-"),
    (2, "Isian per karyawan", isian + " Setiap perubahan langsung menghitung ulang tabel di bawahnya. Pada dokumen yang sudah dikunci, isian tidak aktif.", kb),
    (3, "Tabel rincian", rumus, "-"),
    (4, "Penanda pemeriksaan", "Hijau berarti semua pemeriksaan lolos. Kuning berupa peringatan. Merah berarti karyawan ditahan dan tidak ikut perhitungan sampai datanya dilengkapi.", "-"),
    (5, "Tombol Hapus dan Simpan", "Hapus dari daftar mengeluarkan karyawan dari dokumen ini. Simpan menutup popup, dan hasilnya sudah tercatat di tabel.", "-"),
]
PICKER = lambda ket: [
    (1, "Kolom cari", "Menyaring daftar menurut nama atau NPK.", "-"),
    (2, "Daftar karyawan", ket, "-"),
    (3, "Tombol Batal dan Tambahkan", "Tambahkan memasukkan semua karyawan yang dicentang ke dokumen. Jumlahnya tampil di toast, dan nilai awal tiap orang dihitung dari aturan modul.", "-"),
]
UPLOAD = lambda tambah: [
    (1, "Zona tarik file", "Tarik file Excel ke sini atau pilih file. Kolom yang diharapkan mengikuti template, yaitu " + tambah + ".", "-"),
    (2, "Ringkasan validasi", "Jumlah baris valid dan error dari file yang dibaca.", "-"),
    (3, "Tabel hasil per baris", "Setiap baris diperiksa terhadap Database Pegawai. Baris error ditandai merah beserta alasannya, misalnya NPK tidak ada di Database Pegawai.", "-"),
    (4, "Tombol Impor", "Hanya baris valid yang masuk ke dokumen. Baris error bisa diperbaiki di Excel lalu di-upload ulang.", "-"),
]
KONFIRMASI = lambda tombol, ket, kb: [
    (1, "Daftar akibat", ket, kb),
    (2, "Peringatan", "Setelah dikonfirmasi, angka tidak bisa diubah. Koreksi dilakukan lewat peristiwa baru, misalnya rapel.", "-"),
    (3, f"Tombol \"{tombol}\"", "Menjalankan aksi, mengubah status dokumen, dan mengirim notifikasi ke mobile pihak berikutnya. Batal menutup popup tanpa perubahan.", "-"),
]

POPUP = {
    "rem": [
        ("Layar detail karyawan (popup)", "detail", DETAIL("Untuk jenis rumah jabatan: status rumah jabatan dan masa sewa. Jenis lain tidak punya isian, karena nilainya dari tabel remunerasi.",
                                                           "Tiap komponen gaji dan tunjangan beserta dasar aturannya, lalu total. Preview juga menampilkan rumus tiap komponen, potongan iuran, PPh 21 yang ditanggung BPJS TK, dan jumlah yang diterima.", "REM-08, REM-20, REM-26")),
        ("Popup tambah karyawan", "picker", PICKER("Centang satu atau banyak karyawan. Golongan, grade, dan unit terisi otomatis dari Database Pegawai. Untuk gaji bulanan seluruh karyawan aktif masuk otomatis, jadi popup ini dipakai pada jenis manual.")),
        ("Popup upload Excel", "upload", UPLOAD("NPK, peran, dan nilai manual")),
        ("Popup konfirmasi Buat MPPA", "konfirmasi", KONFIRMASI("Buat MPPA", "Hasil dikunci, memo MPPA dibentuk per karyawan dan komponen, dan Keuangan menerima notifikasi untuk mengambil MPPA dan membayar.", "REM-13, REM-18")),
    ],
    "sppd": [
        ("Layar detail karyawan (popup)", "detail", DETAIL("Berangkat, pulang, dan moda utama untuk karyawan itu. Perubahan tanggal menghitung ulang hari uang saku.",
                                                           "Rincian biaya per komponen: uang saku, akomodasi, transportasi, dan bantuan transportasi, lengkap dengan dasar aturannya. Estimasi di atas pagu ditandai dan butuh surat lewat pagu.", "SPD-14, SPD-21, SPD-79")),
        ("Popup tambah karyawan", "picker", PICKER("Centang satu atau banyak karyawan. Grade dan golongan terisi otomatis dari Database Pegawai (SPD-11). Tiap orang boleh berangkat dari kota berbeda.")),
        ("Popup pilih sarana", "sarana", [
            (1, "Tabel sarana", "Daftar maskapai, kereta, atau bus untuk rute itu, lengkap dengan jam berangkat, jam tiba, kelas, dan tarif.", "-"),
            (2, "Tombol Pilih", "Memilih satu sarana. Jam dan tarifnya masuk ke estimasi dan ke permintaan Travel Agent.", "SPD-27"),
            (3, "Catatan pagu", "Pagu moda mengikuti jabatan. Pilihan di atas pagu butuh surat lewat pagu dari pejabat tertinggi unit. Jam dan tarif adalah contoh, tarif final dari penyedia.", "SPD-21"),
            (4, "Tombol Batal dan Pilih sarana", "Batal menutup popup tanpa mengubah rute.", "-"),
        ]),
        ("Popup permintaan ke Travel Agent", "ta", [
            (1, "Tabel rute", "Rute, sarana, jam berangkat, dan tarif yang sudah dipilih di SPPD.", "SPD-27"),
            (2, "Tabel Traveler", "Nama, NPK, dan nomor identitas tiap Traveler, yang dibutuhkan untuk pemesanan.", "SPD-27"),
            (3, "Lampiran", "SPPD dalam bentuk PDF menggantikan Travel Order. SPPD yang belum lengkap atau belum disetujui tidak bisa diproses.", "SPD-26"),
            (4, "Tombol Kirim permintaan", "Permintaan dikirim ke Travel Agent. Konfirmasi ketersediaan dan alternatif kembali ke Traveler, lalu e-ticket dan Voucher Hotel di-upload ke SPPD.", "SPD-27 sampai SPD-30"),
        ]),
        ("Popup batalkan perjalanan", "batal", [
            (1, "Daftar alasan", "Alasan dipilih dari daftar kondisi, dan bukti pendukung dilampirkan sesuai alasan.", "SPD-32"),
            (2, "Pilihan cakupan", "Seluruh perjalanan, atau sebagian hari saja.", "SPD-34"),
            (3, "Tombol Batalkan", "Status SPPD menjadi Dibatalkan (bila seluruhnya). Kehadiran dan Payroll menerima notifikasi kompensasi uang makan untuk hari yang batal. Keputusan pembayarannya ada di sana, bukan di modul ini.", "SPD-35"),
        ]),
        ("Popup konfirmasi Ajukan SPPD", "konfirmasi", KONFIRMASI("Ajukan SPPD", "SPPD dikirim ke atasan langsung, lalu Kepala Unit Kerja. Status menjadi Menunggu atasan langsung, dan penyetuju menerima notifikasi di mobile.", "SPD-01")),
    ],
    "pel": [
        ("Layar detail karyawan (popup)", "detail", DETAIL("Peran, kota asal, hari hadir, dan jam latihan, ditambah isian khusus peran: honor negosiasi untuk instruktur eksternal, jumlah sesi untuk coach, jumlah assesee, atau dasar penunjukan (nomor Surat Perintah Direksi, wajib) dan pilihan tiket tidak dipakai untuk panitia.",
                                                           "Rincian hak: uang harian, honorarium, uang saku, penginapan, dan perjalanan, lengkap dengan dasar aturannya. Panitia tidak mendapat honor, hanya uang saku per hari kehadiran. Honor eksternal di atas batas Perdir ditahan, begitu pula panitia tanpa dasar penunjukan.", "PEL-06, PEL-07, PEL-08, PEL-16")),
        ("Popup tambah karyawan", "picker", PICKER("Centang satu atau banyak karyawan. Peran awalnya peserta dan bisa diubah di layar detail. Panitia juga harus karyawan, tidak ada panitia dari luar. Kota asal menentukan apakah SPPD anak diterbitkan.")),
        ("Popup upload Excel", "upload", UPLOAD("NPK, peran, jam latihan, materi, dan nomor Surat Perintah Direksi untuk panitia")),
        ("Popup tambah pendamping", "pendamping", [
            (1, "Tabel keluarga", "Anggota keluarga peserta pensiun dari data keluarga: nama, hubungan, dan peserta yang didampingi.", "PEL-09"),
            (2, "Status kelayakan", "Setiap baris diperiksa. Pasangan sesama karyawan: yang lebih dulu pensiun menjadi peserta dan pasangannya pendamping. Urutan keluarga inti berlaku, dan satu pendamping per peserta. Baris merah belum bisa dipilih.", "PEL-09"),
            (3, "Catatan hak", "Hak pendamping dihitung terpisah: penginapan, uang saku satu kali, dan tiket.", "PEL-09"),
            (4, "Tombol Tambahkan pendamping", "Pendamping masuk ke daftar partisipan dengan peran pendamping.", "-"),
        ]),
        ("Popup konfirmasi Buat MPPA", "konfirmasi", KONFIRMASI("Buat MPPA", "Perhitungan akhir dikunci setelah presensi lengkap, item MPPA dibentuk per partisipan dan komponen, dan riwayat pelatihan dikirim ke Database Pegawai.", "PEL-12, PEL-17")),
    ],
}

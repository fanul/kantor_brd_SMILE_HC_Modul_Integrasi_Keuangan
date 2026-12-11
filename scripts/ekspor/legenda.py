"""Keterangan tiap nomor pada wireframe: komponen, apa yang terjadi saat dipakai, dan kebutuhan terkait. Isinya mengikuti perilaku Preview."""

DAFTAR = lambda tambah, jenis, status, buka: [
    (1, "Kolom pencarian", "Mengetik langsung menyaring daftar menurut kode atau nama.", "-"),
    (2, f"Tombol \"{tambah}\"", "Membuka wizard pembuatan dokumen baru.", buka),
    (3, "Filter Jenis", jenis, "-"),
    (4, "Filter Status", status, "-"),
    (5, "Baris judul tabel", "Kolom ringkasan tiap dokumen: kode, nama, jenis, tanggal atau periode, jumlah orang, total, dan status.", "-"),
    (6, "Baris data", "Klik baris untuk membuka editor dokumen itu. Status berubah mengikuti proses, bukan diisi manual.", "-"),
]

WIZARD = lambda stepper, kartu, isian, lanjut: [
    (1, "Penanda langkah", stepper, "-"),
    (2, "Kartu jenis (langkah 1)", kartu, "-"),
    (3, "Isian langkah berikutnya", isian, "-"),
    (4, "Tombol Kembali dan Lanjut", lanjut, "-"),
]

LANJUT = "Lanjut aktif setelah semua isian wajib terpenuhi. Aturan yang dilanggar tampil sebagai pesan merah yang memblokir, atau pesan biru yang hanya memberi tahu."

SKETSA = {
    "rem": {
        "pengantar": "Sketsa berikut menunjukkan layar yang dipakai HC saat menghitung remunerasi, dan notifikasi di mobile Keuangan dan karyawan. Nomor merah pada gambar dijelaskan di tabel di bawahnya.",
        "layar": [
            ("Daftar remunerasi", "daftar", DAFTAR("Tambah remunerasi", "Menyaring satu jenis: gaji bulanan, rapel dan penyesuaian, rumah jabatan dan langganan, MPP, calon karyawan, penghargaan, atau karyawan penugasan.",
                                                   "Menyaring menurut posisi proses: Draf, Dihitung, Dikunci, MPPA dibuat, atau Dibayar.", "REM-16")),
            ("Membuat remunerasi (wizard)", "wizard", WIZARD("Empat langkah: Pilih jenis, Data utama, Karyawan dan estimasi, Tinjau. Langkah yang sudah dilalui berwarna ungu.",
                                                            "Satu jenis dipilih. Jenis menentukan isian berikutnya: rapel meminta TMT peristiwa, gaji bulanan mengambil seluruh karyawan aktif otomatis.",
                                                            "Periode, nama, kode, dan tabel remunerasi yang dipakai (wajib). Tanggal diperiksa terhadap aturan.", LANJUT)),
            ("Mengisi dan menghitung (editor)", "editor", [
                (1, "Judul dan status", "Nama dokumen dengan status Draf, Dihitung, Dikunci, atau MPPA dibuat. Tombol \"Daftar\" kembali ke tabel.", "-"),
                (2, "Kepala dokumen", "Kode, jenis, periode, anggaran, tanggal dibuat dan diubah.", "-"),
                (3, "Tombol aksi", "Tambah karyawan: memilih dari Database Pegawai. Upload Excel: memasukkan daftar sekaligus, baris error ditolak. Hitung ulang: menghitung komponen, potongan iuran, PPh 21 yang ditanggung BPJS TK, dan jumlah yang diterima.", "REM-20, REM-26"),
                (4, "Tabel karyawan", "Melebar ke samping: identitas, komponen gaji dan tunjangan, potongan, PPh 21, jumlah diterima, dan pemeriksaan.", "-"),
                (5, "Baris karyawan", "Klik untuk membuka rincian dan rumus tiap komponen. Data yang belum lengkap (misalnya zona atau rekening) ditahan dan masuk antrean koreksi.", "REM-11"),
                (6, "Komponen dan saldo anggaran", "Memetakan komponen ke mata anggaran dan menampilkan saldonya.", "-"),
                (7, "Ringkasan dan Buat MPPA", "Konfirmasi akibatnya muncul lebih dulu: hasil dikunci dan tidak bisa diubah, memo MPPA dibuat, dan Keuangan menerima notifikasi. Koreksi sesudahnya lewat rapel.", "REM-13, REM-18"),
            ], ()),
            ("Mobile Keuangan dan karyawan", "hp", [
                (1, "Bilah atas", "Nama peran pengguna dan jam.", "-"),
                (2, "Kartu notifikasi", "Muncul otomatis setelah HC menekan Buat MPPA. Sentuh kartu untuk membuka rincian.", "REM-18"),
                (3, "Rincian", "Nomor MPPA, sumber, jumlah yang dibayarkan, dan jumlah orang. Hasil sudah dikunci HC, jadi Keuangan tidak menghitung ulang.", "REM-18"),
                (4, "Tombol Ambil MPPA dan bayar", "Status dokumen kembali ke modul menjadi Dibayar. Pembayaran tanggal 25, atau hari kerja sebelumnya bila 25 bukan hari kerja. Karyawan menerima notifikasi slip.", "REM-21"),
            ], (("Keuangan · 09.45", "MPPA siap dibayar"), ("Karyawan · 09.50", "Slip tersedia")), ["Ambil MPPA dan bayar"], [("Nomor", "MPPA/KEU/…"), ("Sumber", "Gaji bulanan"), ("Dibayarkan", "Rp …"), ("Orang", "…")]),
        ],
    },
    "sppd": {
        "pengantar": "Sketsa berikut menunjukkan layar yang dipakai pengaju SPPD dan penyetuju. Pengaju mengisi di web, penyetuju dan Traveler bekerja lewat mobile.",
        "layar": [
            ("Daftar SPPD", "daftar", DAFTAR("Tambah SPPD", "Menyaring satu jenis: perjalanan dinas, konsinyering, atau luar negeri.",
                                            "Menyaring menurut posisi: Draf, Menunggu atasan langsung, Menunggu Kepala Unit Kerja, SPPD terbit, Berjalan, Klaim, Selesai, Ditolak, atau Dibatalkan.", "SPD-01")),
            ("Membuat SPPD (wizard)", "wizard", WIZARD("Lima langkah: Pilih jenis, Dasar dan anggaran, Rute dan jadwal, Peserta dan biaya, Tinjau.",
                                                      "Perjalanan dinas, konsinyering, atau luar negeri. Jenis menentukan komponen biaya yang dibentuk.",
                                                      "Keperluan, apakah memakai SPPD induk atau anggaran unit lain (SPD-10), mata anggaran, jalur pembayaran (Persekot Kerja atau klaim langsung), lalu rute: tujuan, tanggal, dan satu atau lebih moda (udara, kereta api, bus, laut) beserta sarananya.", LANJUT + " Backdate lebih dari 3 hari ditolak (SPD-04).")),
            ("Mengisi dan mengajukan (editor)", "editor", [
                (1, "Judul dan status", "Status berjalan: Draf, Menunggu atasan langsung, Menunggu Kepala Unit Kerja, SPPD terbit, dan seterusnya.", "-"),
                (2, "Kepala dokumen", "Nomor, jenis, tujuan, tanggal, anggaran, jalur pembayaran, dan SPPD referensi.", "SPD-10"),
                (3, "Tombol aksi", "Tambah karyawan: grade dan golongan terisi otomatis dari database (SPD-11). Hitung ulang: menghitung uang saku, akomodasi, transportasi, dan bantuan. Kirim ke Travel Agent: aktif setelah SPPD terbit, berisi rute, jadwal, dan identitas (SPD-27). Batalkan atau Ubah rute: setelah SPPD terbit (SPD-32 sampai SPD-36).", "SPD-11, SPD-27"),
                (4, "Tabel peserta", "Satu baris per orang, dengan asal berangkat sendiri-sendiri, moda, komponen biaya, total estimasi, dan pemeriksaan.", "SPD-14"),
                (5, "Baris peserta", "Klik untuk melihat rincian biaya. Penanda yang mungkin muncul: backdate, tabrakan tanggal dengan SPPD lain (1 hari 1 SPPD), tarif hotel di atas pagu (butuh surat lewat pagu), dan kendaraan dinas tanpa bantuan transportasi.", "SPD-03, SPD-21"),
                (6, "Komponen dan saldo anggaran", "Tiap komponen dibebankan ke mata anggaran, dan saldonya terlihat sebelum diajukan.", "SPD-37 sampai SPD-39"),
                (7, "Ringkasan dan Ajukan SPPD", "Mengirim SPPD ke penyetuju: atasan langsung lalu Kepala Unit Kerja untuk semua SPPD dalam negeri, ditambah pemilik anggaran bila memakai referensi. Status menjadi Menunggu atasan langsung.", "SPD-01"),
            ], ("Kirim ke Travel Agent", "Batalkan")),
            ("Mobile penyetuju dan Traveler", "hp", [
                (1, "Bilah atas", "Nama peran pengguna dan jam.", "-"),
                (2, "Kartu notifikasi", "Satu kartu per kejadian: menunggu persetujuan, berangkat dan absen, ajukan klaim, verifikasi klaim.", "-"),
                (3, "Rincian", "Nomor, tujuan, tanggal, peserta, dan estimasi, ditambah penanda peringatan dan tahap persetujuan (tahap ke berapa dari berapa).", "-"),
                (4, "Tombol Setujui dan Tolak", "Setujui meneruskan ke penyetuju berikutnya. Penyetuju terakhir menerbitkan nomor SPPD, yang sekaligus menjadi Travel Order, dan Traveler menerima notifikasi absen. Tolak meminta alasan dari daftar. Absen di luar radius hanya menjadi peringatan.", "SPD-69"),
            ], (("Atasan langsung · 09.42", "SPPD menunggu persetujuan"), ("Traveler · 09.50", "Berangkat? Absen di lokasi")), ["Setujui", "Tolak"], [("Nomor", "SPPD/…"), ("Tujuan", "…"), ("Tanggal", "… sampai …"), ("Estimasi", "Rp …")]),
        ],
    },
    "pel": {
        "pengantar": "Sketsa berikut menunjukkan layar yang dipakai admin penyelenggara pelatihan, serta mobile Deputi Learning, kantor cabang, dan partisipan.",
        "layar": [
            ("Daftar kegiatan pelatihan", "daftar", DAFTAR("Tambah kegiatan", "Menyaring satu jenis: pelatihan klasikal, public training, pelatihan pensiun, atau sertifikasi inisiatif sendiri.",
                                                           "Menyaring menurut posisi: Draf, Menunggu kajian LNA, Berjalan, Perhitungan, Terkunci, MPPA dibuat, atau Dibayar.", "PEL-01")),
            ("Membuat kegiatan (wizard)", "wizard", WIZARD("Lima langkah: Pilih jenis, Rincian kegiatan, Anggaran, Partisipan dan estimasi, Tinjau.",
                                                          "Klasikal, public training, pensiun, atau sertifikasi. Jenis menentukan isian: program fungsional atau penyegaran memerlukan kajian LNA, pensiun menambah pendamping, sertifikasi tidak memakai presensi.",
                                                          "Nama, metode (in house atau public), lokasi, tanggal mulai dan selesai, sifat program, dan mode presensi: satu kali QR atau absen harian.", LANJUT)),
            ("Mengelola partisipan (editor)", "editor", [
                (1, "Judul dan status", "Status Menunggu kajian LNA tampil bila program memerlukannya, dan perhitungan belum bisa dilanjutkan sampai kajian disetujui.", "PEL-05"),
                (2, "Kepala dokumen", "Kode, jenis, lokasi, tanggal, anggaran, mode presensi, tanggal dibuat dan diubah.", "-"),
                (3, "Tombol aksi", "Tambah karyawan dengan peran: peserta, instruktur, penguji, assessor, coach, Direksi, atau panitia. Semua partisipan, termasuk panitia, dipilih dari Database Pegawai. Upload Excel untuk banyak partisipan; NPK yang tidak ada ditolak. Hitung ulang. Tambah pendamping (khusus pensiun): dipilih dari data keluarga.", "PEL-07, PEL-09"),
                (4, "Tabel partisipan", "Peran menentukan rumus hak: peserta mendapat uang harian dari hari hadir, instruktur dan penguji honor dari jam latihan, panitia uang saku per hari kehadiran dengan satu tarif untuk dalam dan luar kota.", "PEL-06 sampai PEL-08"),
                (5, "Baris partisipan", "Klik untuk mengubah peran, hari hadir, jam latihan, honor hasil negosiasi, atau nomor Surat Perintah Direksi untuk panitia. Peserta dan panitia tanpa presensi ditahan, begitu pula panitia tanpa dasar penunjukan. Peserta luar kota mendapat SPPD anak untuk perjalanannya.", "PEL-04"),
                (6, "Komponen dan saldo anggaran", "Uang harian, honorarium, uang saku, dan perjalanan dapat dipetakan ke mata anggaran berbeda.", "PEL-12"),
                (7, "Ringkasan dan Buat MPPA", "Setelah perhitungan akhir, hasil dikunci dan item MPPA dibentuk per partisipan dan komponen. Riwayat pelatihan kembali ke Database Pegawai.", "PEL-12, PEL-17"),
            ], ("+ Tambah pendamping",)),
            ("Mobile Deputi Learning, cabang, dan partisipan", "hp", [
                (1, "Bilah atas", "Nama peran pengguna dan jam.", "-"),
                (2, "Kartu notifikasi", "Kajian LNA untuk Deputi Learning, SPPD induk untuk kantor cabang, dan pembayaran untuk Keuangan.", "PEL-04, PEL-05"),
                (3, "Rincian", "Kegiatan, sifat program, tanggal, dan lokasi.", "-"),
                (4, "Tombol Setujui kajian dan Scan QR", "Setujui kajian: status menjadi Berjalan dan kantor cabang diberi tahu. Scan QR presensi: satu kali scan mencatat seluruh hari kegiatan, atau satu hari per scan bila presensi harian.", "PEL-05, PEL-06"),
            ], (("Deputi Learning · 09.43", "Kajian LNA menunggu persetujuan"), ("Kantor Cabang · 09.47", "SPPD induk tersedia")), ["Setujui kajian", "Scan QR presensi"], [("Kegiatan", "…"), ("Program", "Fungsional atau profesi"), ("Tanggal", "… sampai …"), ("Lokasi", "…")]),
        ],
    },
}

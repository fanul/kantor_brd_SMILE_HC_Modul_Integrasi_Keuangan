"""Wireframe popup dan layar detail karyawan: kartu putih di atas latar redup, dengan tanda bernomor seperti wireframe layar utama."""
from .wireframe import ABU, GARIS, TEKS, Kanvas, _bungkus

LAT = "#6B6B80"


def _modal(judul, sub, tinggi=560, lebar=820):
    c = Kanvas(1000, tinggi); c.d.rectangle([0, 0, 999, tinggi - 1], fill="#8D8DA0")
    x0 = (1000 - lebar) // 2
    c.kotak(x0, 24, lebar, tinggi - 48, isi="white", garis="#4A4A5E", r=14, tebal=2)
    c.teks(x0 + 24, 56, judul, 17, TEKS, True)
    if sub: c.teks(x0 + 24, 80, sub, 12, LAT)
    c.teks(x0 + lebar - 28, 52, "×", 22, LAT, True, "mm")
    c.d.line([x0 + 1, 100, x0 + lebar - 1, 100], fill="#C9C9D6")
    return c, x0, lebar


def _kaki(c, x0, lebar, y, kiri, primer, tanda):
    y = c.h - 90  # selalu di dalam kartu, tinggi kartu berbeda tiap popup
    c.d.line([x0 + 1, y, x0 + lebar - 1, y], fill="#C9C9D6")
    c.tombol(x0 + 24, y + 14, kiri)
    w = c.tombol(x0 + lebar - 24 - int(c.lebar(primer, 14, True) + 28), y + 14, primer, True)
    c.tanda(x0 + lebar - 24 - w - 18, y + 30, tanda)


def detail(cfg, peg, edit, rumus):
    c, x0, lb = _modal("Dewi Lestari", "20110412 · Kantor Pusat, Divisi Keuangan · Gol IX, Grade 12", 620)
    c.tanda(x0 + lb - 60, 56, 1)
    for i, f in enumerate(edit[:4]):
        bx = x0 + 24 + i * 195; c.teks(bx, 122, f, 11, LAT, True); c.kotak(bx, 134, 180, 28, isi="white")
    c.tanda(x0 + lb - 30, 148, 2)
    y = c.baris_tabel(x0 + 24, 182, [(250, "Komponen"), (412, "Dasar aturan"), (110, "Nilai")], 30, tebal=True, bg="#E9E4FB")
    for k, r, dsr in rumus[:4]: y = c.baris_tabel(x0 + 24, y, [(250, k), (412, dsr), (110, "Rp …")], 30)
    y = c.baris_tabel(x0 + 24, y, [(250, "Total"), (412, ""), (110, "Rp …")], 30, tebal=True, bg="#F6F3FF")
    c.tanda(x0 + 8, 197, 3)
    c.chip(x0 + 24, y + 18, "Semua pemeriksaan lolos", True); c.chip(x0 + 220, y + 18, "Penanda lain muncul di sini"); c.tanda(x0 + 440, y + 30, 4)
    _kaki(c, x0, lb, 0, "Hapus dari daftar", "Simpan", 5)
    return c.png()


def picker(cfg, peg):
    c, x0, lb = _modal("Tambah karyawan", "Pilih dari Database Pegawai", 520)
    c.kotak(x0 + 24, 114, 420, 32, isi="white"); c.teks(x0 + 38, 130, "Cari nama atau NPK", 13, "#8A8AA0"); c.tanda(x0 + 462, 130, 1)
    y = c.baris_tabel(x0 + 24, 160, [(40, ""), (220, "Nama"), (110, "NPK"), (280, "Unit kerja"), (110, "Grade")], 30, tebal=True, bg="#E9E4FB")
    for i, p in enumerate(peg[:5]):
        y = c.baris_tabel(x0 + 24, y, [(40, ""), (220, p["nama"]), (110, p["npk"]), (280, p["unit"]), (110, str(p["grade"]))], 32)
        c.kotak(x0 + 36, y - 24, 16, 16, isi="#5B45C9" if i < 2 else "white", garis=GARIS, r=3)
    c.tanda(x0 + 6, 205, 2); c.teks(x0 + 24, y + 22, "2 dipilih", 12, LAT, True)
    _kaki(c, x0, lb, 450, "Batal", "Tambahkan", 3)
    return c.png()


def upload(cfg, peg):
    u = cfg["unggah"]; c, x0, lb = _modal("Upload Excel", "Baris error tidak diimpor dan bisa diperbaiki lalu di-upload ulang.", 600)
    c.kotak(x0 + 24, 118, lb - 48, 80, isi="#F6F3FF", garis="#8B74E8")
    c.teks(x0 + lb / 2, 142, "Tarik file Excel ke sini", 14, TEKS, True, "mm"); c.teks(x0 + lb / 2, 164, "kolom: " + u["kolom"], 11, LAT, False, "mm"); c.tombol(x0 + lb / 2 - 62, 172, "Pilih file contoh", False, 12, 22); c.tanda(x0 + lb - 40, 158, 1)
    ok = [b for b in u["baris"] if b["ok"]]
    c.teks(x0 + 24, 228, u["berkas"], 12, TEKS, True); c.chip(x0 + 24 + int(c.lebar(u["berkas"], 12, True)) + 14, 216, f"{len(ok)} baris valid, {len(u['baris']) - len(ok)} error", True)
    c.tanda(x0 + lb - 40, 232, 2)
    y = c.baris_tabel(x0 + 24, 252, [(120, "NPK"), (190, "Isian"), (110, "Status"), (352, "Keterangan")], 30, tebal=True, bg="#E9E4FB")
    for b in u["baris"][:4]:
        isi = ", ".join(f"{k}: {v}" for k, v in b["ov"].items()) or "-"
        y = c.baris_tabel(x0 + 24, y, [(120, b["npk"]), (190, isi), (110, "Valid" if b["ok"] else "Error"), (352, b.get("pesan", ""))], 32, bg="white" if b["ok"] else "#FFE9EE")
    c.tanda(x0 + 8, 267, 3)
    _kaki(c, x0, lb, 520, "Batal", "Impor baris valid", 4)
    return c.png()


def konfirmasi(cfg, peg):
    c, x0, lb = _modal(cfg["mppa"]["judul"], "Konfirmasi sebelum dikirim", 520)
    c.teks(x0 + 24, 124, "Akibat yang perlu diketahui:", 13, TEKS, True)
    y = 150
    for i, l in enumerate(cfg["mppa"]["langkah"][:4]):
        for n, baris in enumerate(_bungkus(c, l, lb - 90, 13)[:2]): c.teks(x0 + 52, y + n * 18, ("•  " if n == 0 else "    ") + baris, 13, TEKS);
        y += 18 * min(2, len(_bungkus(c, l, lb - 90, 13))) + 10
    c.tanda(x0 + lb - 40, 150, 1)
    c.kotak(x0 + 24, y + 8, lb - 48, 40, isi="#FFF1CF", garis="#C99A1E"); c.teks(x0 + 38, y + 28, "Setelah dikonfirmasi, angka tidak bisa diubah. Koreksi lewat peristiwa baru.", 12, TEKS, True)
    c.tanda(x0 + lb - 40, y + 28, 2)
    _kaki(c, x0, lb, 450, "Batal", cfg["mppa"]["tombol"], 3)
    return c.png()


def sarana(cfg, peg):
    c, x0, lb = _modal("Pilih sarana: Jakarta → Medan", "Moda udara", 500)
    y = c.baris_tabel(x0 + 24, 116, [(250, "Sarana"), (100, "Berangkat"), (100, "Tiba"), (110, "Kelas"), (130, "Tarif"), (68, " ")], 30, tebal=True, bg="#E9E4FB")
    for o in cfg["sarana"]["udara"][:4]:
        y = c.baris_tabel(x0 + 24, y, [(250, o["n"]), (100, o["jam"]), (100, o["tiba"]), (110, o["kelas"]), (130, f"Rp{o['tarif']:,}".replace(",", ".")), (68, " ")], 34)
        c.tombol(x0 + 24 + 696, y - 29, "Pilih", False, 11, 24)
    c.tanda(x0 + 8, 131, 1); c.tanda(x0 + lb - 30, y - 17, 2)
    c.teks(x0 + 24, y + 30, "Pagu moda mengikuti jabatan. Pilihan di atas pagu butuh surat lewat pagu. Jam dan tarif adalah contoh dari Travel Agent atau OTA.", 11, LAT); c.tanda(x0 + lb - 30, y + 30, 3)
    _kaki(c, x0, lb, 430, "Batal", "Pilih sarana", 4)
    return c.png()


def batal(cfg, peg):
    c, x0, lb = _modal("Batalkan perjalanan", "SPPD/0490", 460)
    c.teks(x0 + 24, 124, "Alasan dipilih dari daftar kondisi dan bukti pendukung dilampirkan (SPD-32).", 12, LAT)
    for i, a in enumerate(cfg["alasanBatal"][:3]): c.kotak(x0 + 24, 148 + i * 44, lb - 48, 34, isi="#F6F3FF" if i == 0 else "white", garis="#5B45C9" if i == 0 else GARIS); c.teks(x0 + 40, 165 + i * 44, a, 13, TEKS, i == 0)
    c.tanda(x0 + lb - 40, 165, 1)
    c.kotak(x0 + 24, 290, 190, 32, isi="white", r=16); c.d.ellipse([x0 + 30, 296, x0 + 52, 318], fill="#5B45C9"); c.teks(x0 + 62, 306, "Seluruh perjalanan", 13, TEKS, True); c.tanda(x0 + 236, 306, 2)
    c.teks(x0 + 270, 306, "atau geser ke Sebagian hari (SPD-34)", 12, LAT)
    _kaki(c, x0, lb, 390, "Kembali", "Batalkan", 3)
    return c.png()


def ta(cfg, peg):
    c, x0, lb = _modal("Permintaan ke Travel Agent", "SPPD/0490", 520)
    y = c.baris_tabel(x0 + 24, 116, [(230, "Rute"), (230, "Sarana"), (150, "Berangkat"), (158, "Tarif")], 30, tebal=True, bg="#E9E4FB")
    y = c.baris_tabel(x0 + 24, y, [(230, "Jakarta → Medan"), (230, "Citilink QG-830"), (150, "09.40"), (158, "Rp …")], 30); c.tanda(x0 + 8, 131, 1)
    y = c.baris_tabel(x0 + 24, y + 14, [(260, "Traveler"), (200, "NPK"), (308, "Identitas")], 30, tebal=True, bg="#E9E4FB")
    for p in peg[:2]: y = c.baris_tabel(x0 + 24, y, [(260, p["nama"]), (200, p["npk"]), (308, "KTP ****" + p["npk"][-4:])], 30)
    c.tanda(x0 + 8, y - 15, 2)
    c.teks(x0 + 24, y + 26, "Lampiran: SPPD (PDF) sebagai pengganti Travel Order (SPD-27).", 12, LAT); c.tanda(x0 + lb - 30, y + 26, 3)
    _kaki(c, x0, lb, 450, "Batal", "Kirim permintaan", 4)
    return c.png()


def pendamping(cfg, peg):
    c, x0, lb = _modal("Tambah pendamping", "Dipilih dari data keluarga peserta pensiun", 500)
    y = c.baris_tabel(x0 + 24, 116, [(170, "Nama"), (110, "Hubungan"), (130, "Peserta"), (358, "Status")], 30, tebal=True, bg="#E9E4FB")
    for n, h, ps, st, ok in (("Siti Rahayu", "Pasangan", "Budi Santoso", "Boleh", True), ("Rina Kartika", "Pasangan", "Hendra Gunawan", "Boleh: Hendra pensiun lebih dulu", True), ("Hasan Salim", "Orang tua", "Agus Salim", "Anak didahulukan (Q36)", False)):
        y = c.baris_tabel(x0 + 24, y, [(170, n), (110, h), (130, ps), (358, st)], 34, bg="white" if ok else "#FFE9EE")
    c.tanda(x0 + 8, 131, 1); c.tanda(x0 + lb - 30, y - 17, 2)
    c.teks(x0 + 24, y + 28, "Hak pendamping: penginapan, uang saku satu kali, dan tiket (PD-36 Ps.10).", 12, LAT); c.tanda(x0 + lb - 30, y + 28, 3)
    _kaki(c, x0, lb, 420, "Batal", "Tambahkan pendamping", 4)
    return c.png()

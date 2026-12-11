#!/usr/bin/env python3
"""Menyusun ulang sumber/data/halaman.json dari daftar halaman di bawah dan isi folder sumber/halaman/<slug>/.

`fragmen` diambil dari berkas .html yang terurut, `bagian` dari tiap <h2 id="..."> di fragmen itu.
Pakai setelah menambah, menghapus, atau mengganti nama fragmen:  python3 scripts/susun_halaman.py
"""
import html
import json
import re
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
SUMBER = AKAR / "sumber"
B2 = "Bab 2 Kebutuhan Operasional"
# slug, judul, grup, ikon, aksen, latar, ringkas
HALAMAN = [
    ("dokumen", "Sampul dan Riwayat Perubahan", "Dokumen", "doc", "#8b74e8", "#ece6ff", "Judul dokumen, tabel metadata, dan riwayat perubahan."),
    ("bisnis", "1. Kebutuhan Bisnis", "Bab 1", "target", "#5b8def", "#e1ecff", "Latar belakang, tujuan, manfaat, dan ruang lingkup SMILE-HC Modul Payment."),
    ("arsitektur", "2.1 Fitur Utama Sistem", B2, "hub", "#2fb0d6", "#dbf3fb", "Prinsip arsitektur, letak modul di SMILE-HC, kebutuhan integrasi, dan model data ringkas."),
    ("remunerasi", "2.1.1 Remunerasi", B2, "wallet", "#3fb27a", "#dcf5e6", "Gaji, tunjangan, rumah jabatan, langganan, penggolongan, dan masa persiapan pensiun menurut Perdir 8/PERDIR.04/092025."),
    ("sppd", "2.1.2 Perjalanan Dinas (SPPD)", B2, "plane", "#f0874a", "#ffe6d6", "Penerbitan SPPD, uang saku, pemesanan, klaim, pembatalan, dan perjalanan luar negeri menurut Perdir 26 dan Perdir 16."),
    ("pelatihan", "2.1.3 Pelatihan (Hak Keuangan)", B2, "cap", "#eaa92a", "#fff1cf", "Hak keuangan peserta, narasumber, panitia, dan pendamping pelatihan menurut Perdir 36."),
    ("mppa", "2.1.4 Integrasi dengan MPPA", B2, "link", "#b56ee0", "#f5e3ff", "Batas tanggung jawab dengan MPPA: hasil siap bayar, jalur darurat, dan status pembayaran."),
    ("asumsi", "2.2 Asumsi dan Dependensi", B2, "list", "#5b8def", "#e1ecff", "Asumsi kerja dan ketergantungan pada modul HC, Kehadiran, Payroll, dan sistem luar."),
    ("pengguna", "2.3 Profil Pengguna", B2, "users", "#8b74e8", "#ece6ff", "Jenis pengguna, hak akses, use case per peran, dan level akses data."),
    ("lingkungan", "2.4 Lingkungan Penerapan Sistem", B2, "shield", "#3fb27a", "#dcf5e6", "Lingkungan penerapan, perangkat, dan konteks operasional sistem."),
    ("nonoperasional", "2.5 Kebutuhan Non-Operasional", B2, "shield", "#ee6f92", "#ffe3ea", "Parameter, audit, keamanan, perpajakan, notifikasi, migrasi data, dan kinerja."),
    ("penutup", "3. Penutup", "Bab 3", "flag", "#3fb27a", "#dcf5e6", "Penutup dokumen."),
    ("lampiran", "Lampiran", "Lampiran", "clip", "#2fb0d6", "#dbf3fb", "Dasar regulasi, daftar istilah dan kode, urutan rilis, serta catatan Perdir."),
    ("kebutuhan", "Daftar Kebutuhan", "Artefak", "list", "#5b8def", "#e1ecff", "Seluruh kebutuhan per ID (REM, SPD, PEL, NFR, ARS, INT) dengan prioritas dan sumbernya."),
    ("pertanyaan", "Pertanyaan Terbuka", "Artefak", "help", "#ee6f92", "#ffe3ea", "Pertanyaan ke pemilik dokumen beserta jawaban dan asumsi sementara."),
    ("keterlacakan", "Keterlacakan dan Sumber Dokumen", "Artefak", "clip", "#2fb0d6", "#dbf3fb", "Matriks keterlacakan aspirasi, daftar dokumen sumber, dan metode ekstraksi."),
    ("template", "Template Parameter Remunerasi untuk HCP", "Artefak", "table", "#eaa92a", "#fff1cf", "Template tabel gaji pokok dan tunjangan kemahalan setempat untuk HCP."),
]


def main():
    hasil = []
    for slug, judul, grup, ikon, aksen, latar, ringkas in HALAMAN:
        folder = SUMBER / "halaman" / slug
        frag = sorted(p.name for p in folder.glob("*.html")) if folder.exists() else []
        bagian = []
        for f in frag:
            for m in re.finditer(r'<h2[^>]*id="([^"]+)"[^>]*>(.*?)</h2>', (folder / f).read_text(encoding="utf-8"), re.S):
                bagian.append({"id": m.group(1), "judul": html.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip()})
        hasil.append({"slug": slug, "judul": judul, "grup": grup, "ikon": ikon, "aksen": aksen, "latar": latar, "ringkas": ringkas, "bagian": bagian, "fragmen": frag})
    (SUMBER / "data" / "halaman.json").write_text(json.dumps(hasil, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(hasil)} halaman, {sum(len(h['fragmen']) for h in hasil)} fragmen ditulis ke halaman.json")


if __name__ == "__main__":
    main()

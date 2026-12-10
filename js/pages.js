// Halaman yang dibuat oleh kode (bukan fragmen HTML) dan urutan kelompok menu.

export const SPECIAL = [
  { slug: "beranda", judul: "Beranda", grup: "Mulai", ikon: "home", aksen: "#8b74e8", latar: "#ece6ff",
    ringkas: "Ringkasan BRD, kemajuan pertanyaan, dan urutan rilis." },
  { slug: "preview-remunerasi", judul: "Remunerasi", grup: "Preview", ikon: "wallet", aksen: "#3fb27a", latar: "#dcf5e6",
    ringkas: "Preview Remunerasi. Frontend: tabel CRUD, wizard, isian karyawan, dan Buat MPPA. Backend: jalannya data dan fungsi di balik tiap aksi. Semua bisa diputar otomatis atau dicoba sendiri." },
  { slug: "preview-sppd", judul: "SPPD", grup: "Preview", ikon: "plane", aksen: "#f0874a", latar: "#ffe6d6",
    ringkas: "Preview SPPD. Frontend: tabel CRUD, wizard jenis dan anggaran, rute lebih dari satu moda, peserta per baris. Backend: validasi, perhitungan komponen, dan persetujuan berjenjang." },
  { slug: "preview-pelatihan", judul: "Pelatihan", grup: "Preview", ikon: "cap", aksen: "#eaa92a", latar: "#fff1cf",
    ringkas: "Preview Pelatihan. Frontend: tabel kegiatan, wizard jenis program, partisipan dan perannya. Backend: matriks hak, SPPD induk dan anak, serta presensi QR." },
  { slug: "audit", judul: "Keputusan audit", grup: "Audit", ikon: "check", aksen: "#d6567f", latar: "#ffe3ec",
    ringkas: "Temuan audit BRD terhadap Perdir, catatan pemilik, dan Preview. Putuskan satu per satu; tidak ada yang diubah sebelum Anda memutuskan." },
];

export const GROUPS = ["Mulai", "Dokumen", "Bab 1", "Bab 2 Kebutuhan Operasional", "Bab 3", "Preview", "Audit", "Lampiran"];

export function orderedPages(halaman) {
  const all = [...SPECIAL, ...halaman];
  return GROUPS.flatMap((g) => all.filter((p) => p.grup === g));
}

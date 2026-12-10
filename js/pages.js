// Halaman yang dibuat oleh kode (bukan fragmen HTML) dan urutan kelompok menu.

export const SPECIAL = [
  { slug: "beranda", judul: "Beranda", grup: "Mulai", ikon: "home", aksen: "#8b74e8", latar: "#ece6ff",
    ringkas: "Ringkasan BRD, kemajuan pertanyaan, dan urutan rilis." },
  { slug: "alur", judul: "Alur proses bisnis", grup: "Peragaan", ikon: "play", aksen: "#f0874a", latar: "#ffe6d6",
    ringkas: "Jalannya proses Remunerasi, SPPD, dan Pelatihan langkah demi langkah, dengan layar aplikasi yang dimainkan. Pilih modul, lalu putar atau klik langkahnya." },
  { slug: "mockup", judul: "Mockup antarmuka", grup: "Peragaan", ikon: "phone", aksen: "#2fb0d6", latar: "#dbf3fb",
    ringkas: "Layar yang bisa dicoba, dikelompokkan menurut Remunerasi, SPPD, dan Pelatihan. Angka contoh, kecuali tarif uang saku yang mengikuti Perdir 26/2024." },
];

export const GROUPS = ["Mulai", "Dokumen", "Bab 1", "Bab 2 Kebutuhan Operasional", "Bab 3", "Peragaan", "Lampiran"];

export function orderedPages(halaman) {
  const all = [...SPECIAL, ...halaman];
  return GROUPS.flatMap((g) => all.filter((p) => p.grup === g));
}

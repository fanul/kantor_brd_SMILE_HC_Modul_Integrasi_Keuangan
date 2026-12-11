// Beranda: kartu modul, kemajuan pertanyaan, urutan rilis, dan pekerjaan yang menunggu.
import { state, $, linkTo, pageOf } from "../state.js";
import { iconSvg } from "./icons.js";
import { SPECIAL } from "../pages.js";

/** Tombol ke halaman lain, hanya bila halamannya ada (struktur menu bisa berubah lewat halaman.json). */
const ke = (slug, l) => (pageOf(slug) || SPECIAL.some((p) => p.slug === slug) ? `<a class="nb" href="${linkTo(slug)}">${l}</a>` : "");

const MODUL = [
  { k: "REM", slug: "remunerasi", l: "Remunerasi", ik: "wallet", a: "#3fb27a", t: "#dcf5e6", s: "Gaji, tunjangan, rumah jabatan, MPP" },
  { k: "SPD", slug: "sppd", l: "Perjalanan dinas", ik: "plane", a: "#f0874a", t: "#ffe6d6", s: "SPPD dalam dan luar negeri" },
  { k: "PEL", slug: "pelatihan", l: "Pelatihan", ik: "cap", a: "#eaa92a", t: "#fff1cf", s: "Santunan peserta, narasumber, panitia" },
  { k: "ARS", slug: "arsitektur", l: "Arsitektur dan integrasi", ik: "hub", a: "#2fb0d6", t: "#dbf3fb", s: "Aturan on/off, parameter, konektor" },
];

export function renderHome(view) {
  const n = state.pertanyaan.length;
  const c = (s) => state.pertanyaan.filter((q) => q.status === s).length;
  const tiles = MODUL.map((m, i) => {
    const rows = state.kebutuhan.filter((r) => r.modul === m.k);
    const must = rows.filter((r) => r.prio === "must").length;
    return `<a class="tile" href="${linkTo(m.slug)}" style="--a:${m.a};--t:${m.t};--n:${i}"><div class="ico">${iconSvg(m.ik)}</div>` +
      `<div class="lb">${m.l}</div><div class="num">${rows.length}</div><span class="ch">${must} wajib (MUST)</span></a>`;
  }).join("");
  const p = Math.round((c("terjawab") / n) * 100), q = p + Math.round((c("sebagian") / n) * 100);
  const rilis = [
    ["Remunerasi", "Syarat awal: HCP melengkapi tabel gaji pokok dan tunjangan kemahalan (template kosong tersedia)."],
    ["Perjalanan dinas", "Aturan paling lengkap. Butuh absensi SPPD di modul Kehadiran, sistem anggaran, dan Travel Agent."],
    ["Pelatihan", "Memakai mesin komponen SPPD, jadi menyusul setelah SPPD siap."],
  ].map((r, i) => `<li><span class="n">${i + 1}</span><div><b>${r[0]}</b><span>${r[1]}</span></div></li>`).join("");
  view.innerHTML = `<div class="tiles">${tiles}</div>` +
    `<div class="row2"><section class="clay"><h2>Kemajuan pertanyaan</h2><div class="rl2"><div class="ring" style="--p:${p};--q:${q}"><div><span><b>${c("terjawab")}</b>dari ${n}</span></div></div>` +
    `<div class="legend2"><span><i style="background:#3fb27a"></i>${c("terjawab")} terjawab</span><span><i style="background:#eaa92a"></i>${c("sebagian")} sebagian</span>` +
    `<span><i style="background:#ee6f92"></i>${c("terbuka")} belum dijawab</span>${ke("pertanyaan", "Lihat pertanyaan")}</div></div></section>` +
    `<section class="clay"><h2>Urutan rilis</h2><ol class="tl">${rilis}</ol></section></div>` +
    `<section class="clay"><h2>Menunggu HCP</h2><p>Dua tabel belum bisa diisi dari dokumen yang ada. HCP perlu melengkapinya sebelum rilis pertama.</p>` +
    `<div class="wait">${ke("template", "Buka template tabel")}${ke("remunerasi", "Baca aturan remunerasi")}</div></section>` +
    `<section class="clay"><h2>Mulai dari mana?</h2><div class="wait">${ke("preview-remunerasi", "Preview Remunerasi")}${ke("preview-sppd", "Preview SPPD")}${ke("preview-pelatihan", "Preview Pelatihan")}` +
    `${ke("sppd", "Baca modul SPPD")}${ke("dokumen", "Riwayat perubahan")}</div></section>` +
    `<section class="clay"><h2>Artefak</h2><p>Dokumen pendukung yang terpisah dari dokumen utama dan diekspor sebagai file Word sendiri.</p>` +
    `<div class="wait">${ke("kebutuhan", "Daftar kebutuhan per ID")}${ke("pertanyaan", "Pertanyaan terbuka")}${ke("keterlacakan", "Matriks keterlacakan")}${ke("template", "Template parameter HCP")}</div></section>`;
}

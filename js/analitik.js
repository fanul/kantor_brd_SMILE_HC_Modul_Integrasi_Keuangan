// Pencatat akses (Google Analytics 4). Baru berjalan setelah sandi benar dan pembaca setuju.
// Yang dikirim hanya nama bagian menu, judul halaman, dan menit aktif. Sandi, isi BRD, dan data pribadi tidak pernah dikirim.
const GA_ID = "G-DS733EYFP7"; // isi dengan ID pengukuran dari GA4, bentuknya G-XXXXXXXXXX. Kosong berarti seluruh modul ini tidak aktif.
const KEY = "brd.analitik.v1"; // "ya" atau "tidak"
const MENIT = 60000;

let siap = false, menit = 0, terakhir = "";

function gtag() { (window.dataLayer ||= []).push(arguments); }

function slugNow() { return location.hash.replace(/^#\/?/, "").split("/")[0] || "beranda"; }

function catatHalaman() {
  const s = slugNow();
  if (s === terakhir) return;
  terakhir = s;
  gtag("event", "page_view", { page_title: document.title, page_location: `${location.origin}${location.pathname}#/${s}`, page_path: `/${s}` });
}

function jalan() {
  if (siap || !GA_ID) return;
  siap = true;
  const el = document.createElement("script");
  el.async = true; el.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.append(el);
  gtag("js", new Date());
  gtag("config", GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  if (!sessionStorage.getItem("brd.akses")) { sessionStorage.setItem("brd.akses", "1"); gtag("event", "akses_dibuka"); }
  catatHalaman();
  addEventListener("hashchange", () => setTimeout(catatHalaman, 50));
  // Waktu aktif: satu ketukan per menit selama tab terlihat, supaya lama akses bisa dibaca per menit di laporan.
  setInterval(() => { if (document.visibilityState === "visible") gtag("event", "waktu_aktif", { menit: ++menit, halaman: slugNow() }); }, MENIT);
}

function tanya() {
  const b = document.createElement("div");
  b.className = "ana clay"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Pencatatan akses");
  b.innerHTML = '<p><b>Catat lama akses?</b> Situs ini memakai Google Analytics untuk mencatat halaman yang dibuka dan lama akses, tanpa nama atau isi dokumen. Pilihan bisa diubah lewat tombol di bagian bawah halaman.</p>' +
    '<div class="ana-a"><button type="button" class="mk-btn" data-p="ya">Boleh</button><button type="button" class="nb" data-p="tidak">Tolak</button></div>';
  b.addEventListener("click", (e) => {
    const p = e.target.closest("[data-p]")?.dataset.p;
    if (!p) return;
    localStorage.setItem(KEY, p); b.remove();
    if (p === "ya") jalan();
  });
  document.body.append(b);
}

/** Dipanggil sekali setelah sandi benar (baru dimasukkan maupun kunci tersimpan). */
export function mulaiAnalitik() {
  if (!GA_ID) return;
  const s = localStorage.getItem(KEY);
  if (s === "ya") jalan(); else if (s !== "tidak") tanya();
  const u = document.getElementById("ana-ubah"); if (u) u.hidden = false;
  u?.addEventListener("click", () => { localStorage.removeItem(KEY); location.reload(); });
}

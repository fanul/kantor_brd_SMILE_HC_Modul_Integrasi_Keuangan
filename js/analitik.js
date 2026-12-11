// Pencatat akses (Google Analytics 4). Jalan otomatis setelah password benar, tanpa kotak persetujuan.
// Yang dikirim hanya nama bagian menu, judul halaman, dan menit aktif. Password, isi BRD, dan data pribadi tidak pernah dikirim.
const GA_ID = "G-DS733EYFP7"; // ID pengukuran GA4. Kosong berarti seluruh modul ini tidak aktif.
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

/** Dipanggil sekali setelah password benar (baru dimasukkan maupun kunci tersimpan). */
export function mulaiAnalitik() {
  if (siap || !GA_ID) return;
  siap = true;
  const el = document.createElement("script");
  el.async = true; el.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.append(el);
  gtag("js", new Date());
  gtag("config", GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  try { if (!sessionStorage.getItem("brd.akses")) { sessionStorage.setItem("brd.akses", "1"); gtag("event", "akses_dibuka"); } } catch { gtag("event", "akses_dibuka"); } // penyimpanan sesi bisa diblokir browser
  catatHalaman();
  addEventListener("hashchange", () => setTimeout(catatHalaman, 50));
  // Waktu aktif: satu ketukan per menit selama tab terlihat, supaya lama akses bisa dibaca per menit di laporan.
  setInterval(() => { if (document.visibilityState === "visible") gtag("event", "waktu_aktif", { menit: ++menit, halaman: slugNow() }); }, MENIT);
}

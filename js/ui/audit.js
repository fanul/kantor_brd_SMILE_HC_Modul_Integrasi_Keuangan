// Halaman wizard keputusan audit: pengantar dengan filter, satu temuan per langkah, dan ringkasan yang bisa disalin.
import { jget } from "../state.js";
import { introHtml, stepHtml, ringkasHtml, ringkasanTeks } from "./auditview.js";

const KEY = "brd.audit.v1";
const baca = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const simpan = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* mode privat */ } };

export async function renderAudit(view) {
  const items = await jget("data/audit.json");
  const S = { items, filter: { kel: "semua", ting: "semua", belum: "tidak" }, dec: baca(), list: [], i: -1, mode: "intro" };

  const saring = () => {
    S.list = items.filter((t) => (S.filter.kel === "semua" || t.kel === S.filter.kel) && (S.filter.ting === "semua" || t.ting === S.filter.ting) &&
      (S.filter.belum !== "ya" || !S.dec[t.id]?.o));
  };
  const draw = () => {
    if (S.mode === "intro") saring(); // daftar dibekukan selama wizard supaya urutan tidak bergeser
    view.innerHTML = `<div class="au">${S.mode === "intro" ? introHtml(S) : S.mode === "ringkas" ? ringkasHtml(S) : stepHtml(S)}</div>`;
    if (S.mode === "langkah") view.querySelector(".au-top")?.scrollIntoView({ block: "nearest" });
  };
  const ke = (k) => {
    if (k >= S.list.length) { S.mode = "ringkas"; } else { S.mode = "langkah"; S.i = Math.max(0, k); }
    draw();
    if (S.mode !== "intro") scrollTo({ top: 0 });
  };
  const catat = () => { const c = view.querySelector("[data-c]"); if (c && S.list[S.i]) { const x = (S.dec[S.list[S.i].id] ||= {}); x.c = c.value.trim(); simpan(S.dec); } };

  view.onclick = (e) => {
    const f = e.target.closest("[data-f]"), o = e.target.closest("[data-o]"), a = e.target.closest("[data-a]")?.dataset.a;
    if (f) { S.filter[f.dataset.f] = f.dataset.v; draw(); return; }
    if (o) { catat(); const it = S.list[S.i], x = (S.dec[it.id] ||= {}); x.o = x.o === o.dataset.o ? undefined : o.dataset.o; simpan(S.dec); draw(); return; }
    if (!a) return;
    catat();
    if (a === "mulai") { const first = S.list.findIndex((t) => !S.dec[t.id]?.o); ke(first < 0 ? 0 : first); }
    else if (a === "ringkas") { S.mode = "ringkas"; draw(); }
    else if (a === "intro") { S.mode = "intro"; draw(); }
    else if (a === "next" || a === "skip") ke(S.i + 1);
    else if (a === "prev") ke(S.i - 1);
    else if (a === "ke") ke(+e.target.closest("[data-k]").dataset.k);
    else if (a === "salin") {
      const t = ringkasanTeks(S), ta = view.querySelector(".au-out");
      (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => { e.target.textContent = "Tersalin"; }, () => { ta.select(); document.execCommand?.("copy"); e.target.textContent = "Tersalin"; });
    } else if (a === "unduh") {
      const url = URL.createObjectURL(new Blob([JSON.stringify(S.dec, null, 1)], { type: "application/json" }));
      const l = document.createElement("a"); l.href = url; l.download = "keputusan-audit.json"; l.click(); URL.revokeObjectURL(url);
    } else if (a === "reset") { if (confirm("Hapus semua keputusan di perangkat ini?")) { S.dec = {}; simpan(S.dec); S.mode = "intro"; draw(); } }
  };
  view.oninput = (e) => { if (e.target.matches("[data-c]")) catat(); };
  view.onkeydown = (e) => {
    if (S.mode !== "langkah" || e.target.matches("textarea")) return;
    const n = +e.key;
    if (n >= 1 && n <= S.list[S.i].opsi.length) { view.querySelectorAll("[data-o]")[n - 1].click(); }
    else if (e.key === "ArrowRight") ke(S.i + 1);
    else if (e.key === "ArrowLeft") ke(S.i - 1);
  };
  aktif = (e) => (view.isConnected ? view.onkeydown(e) : (aktif = null));
  draw();
}

// Satu pendengar papan ketik untuk seluruh sesi, karena tombol yang difokus hilang saat layar digambar ulang.
let aktif = null;
document.addEventListener("keydown", (e) => aktif?.(e));

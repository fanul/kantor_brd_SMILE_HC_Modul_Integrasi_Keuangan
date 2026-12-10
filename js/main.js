// Titik masuk: muat data, pasang komponen, jalankan router.
import { state, $, esc, jget } from "./state.js";
import { renderSidebar, initSidebar } from "./ui/sidebar.js";
import { initSearch } from "./ui/search.js";
import { initDialog } from "./ui/dialog.js";
import { route } from "./router.js";
import { loadMeta, tryCached, getBytes, forget } from "./secure.js";
import { promptUnlock } from "./ui/gate.js";
import { initKomentar } from "./ui/komentar.js";
import { mulaiAnalitik } from "./analitik.js";

async function init() {
  await loadMeta();
  if (!(await tryCached())) await promptUnlock();
  mulaiAnalitik();
  const [halaman, kebutuhan, pertanyaan] = await Promise.all(
    ["halaman", "kebutuhan", "pertanyaan"].map((n) => jget(`data/${n}.json`)));
  Object.assign(state, { halaman, kebutuhan, pertanyaan });
  renderSidebar();
  initSidebar();
  initSearch();
  initDialog();
  initKomentar();
  addEventListener("hashchange", route);
  document.addEventListener("click", async (e) => {
    const a = e.target.closest('a[href^="data/"]');
    if (a) {
      e.preventDefault();
      const href = a.getAttribute("href");
      const url = URL.createObjectURL(new Blob([await getBytes(href)], { type: "text/csv" }));
      Object.assign(document.createElement("a"), { href: url, download: href.split("/").pop() }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    if (e.target.closest("#relock")) { forget(); location.reload(); }
  });
  await route();
}

init().catch((e) => {
  $("view").innerHTML = `<div class="callout q">Data gagal dimuat: ${esc(e.message)}. Halaman ini memakai fetch dan enkripsi di browser, jadi buka lewat GitHub Pages atau server lokal (python3 -m http.server), bukan langsung dari file.</div>`;
});

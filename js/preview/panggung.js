// Panggung Preview: web, backend, dan ponsel adalah tiga panel berukuran tetap yang diskalakan.
// Satu panel menjadi fokus (besar di tengah), dua lainnya mengecil di dok bawah. Perpindahan fokus beranimasi zoom.

const NAT = { web: [1000, 690], be: [980, 650], hp: [300, 640] };
const ORDER = ["web", "be", "hp"];

export function mountPanggung(stage, reduced = () => false) {
  const panes = Object.fromEntries([...stage.querySelectorAll(".pv-pane")].map((p) => [p.dataset.p, p]));
  let cur = "web", timer = 0;

  function tata(instan) {
    const SW = stage.clientWidth || 900, SH = stage.clientHeight || 600, gap = 10, top = 44;
    const dock = Math.round(Math.max(110, Math.min(190, SH * 0.22)));
    const aw = SW - 2 * gap, ah = SH - dock - top - 2 * gap;
    const lebar = (k, maks) => Math.round(Math.min(maks, Math.max(NAT[k][0], (aw * NAT[k][1]) / ah)));
    // lebar web dan backend mengikuti rasio panggung supaya UI mengisi layar, bukan berlebihan di tengah
    const nat = { web: [lebar("web", 1800), NAT.web[1]], be: [lebar("be", 1500), NAT.be[1]], hp: NAT.hp };
    stage.classList.toggle("tanpa-jeda", !!instan || reduced());
    for (const k of ORDER) panes[k].style.width = `${nat[k][0]}px`;
    let kanan = SW - gap;
    for (const k of ORDER.filter((x) => x !== cur).reverse()) {
      const [w, h] = nat[k], s = (dock - 2 * gap) / h;
      kanan -= w * s;
      place(k, kanan, SH - gap - h * s, s, true);
      kanan -= gap;
    }
    const [w, h] = nat[cur], s = Math.min(aw / w, ah / h);
    place(cur, (SW - w * s) / 2, top + gap + (ah - h * s) / 2, s, false);
  }

  function place(k, x, y, s, mini) {
    const p = panes[k];
    p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
    p.classList.toggle("mini", mini);
    p.classList.toggle("fokus", !mini);
    p.style.zIndex = mini ? 3 : 2;
    p.querySelector(".pv-pane-lbl").hidden = !mini;
  }

  /** Pindah fokus. Janji selesai setelah animasi zoom berakhir. */
  function fokus(nama, instan = false) {
    if (!panes[nama]) return Promise.resolve();
    const sama = nama === cur;
    cur = nama; stage.dataset.fokus = nama;
    tata(instan);
    if (sama || instan || reduced()) return Promise.resolve();
    clearTimeout(timer);
    return new Promise((r) => { timer = setTimeout(r, 950); });
  }

  stage.addEventListener("click", (e) => { const b = e.target.closest(".pv-pane-lbl"); if (b) fokus(b.closest(".pv-pane").dataset.p); });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => tata(true)).observe(stage);
  tata(true);
  return { fokus, sekarang: () => cur, tata };
}

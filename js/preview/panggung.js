// Panggung Preview: web, backend, dan ponsel adalah tiga panel berukuran tetap yang diskalakan.
// Satu panel menjadi fokus (besar di tengah), dua lainnya mengecil di dok bawah. Perpindahan fokus beranimasi zoom.
// Panel fokus juga bisa diperbesar (zoom 1x sampai 4x) dan digeser: tombol, Ctrl + roda, roda saat sudah diperbesar, Spasi + seret.

const NAT = { web: [1000, 690], be: [980, 650], hp: [300, 640] };
const ORDER = ["web", "be", "hp"];
const ZMAX = 4, GAP = 10, TOP = 44;

export function mountPanggung(stage, reduced = () => false, onZoom = () => {}) {
  const panes = Object.fromEntries([...stage.querySelectorAll(".pv-pane")].map((p) => [p.dataset.p, p]));
  let cur = "web", timer = 0, tzm = 0, z = 1, dx = 0, dy = 0, spasi = false, hover = false, seret = null;

  function ukur() {
    const SW = stage.clientWidth || 900, SH = stage.clientHeight || 600;
    const dock = Math.round(Math.max(110, Math.min(190, SH * 0.22)));
    const aw = SW - 2 * GAP, ah = SH - dock - TOP - 2 * GAP;
    const lebar = (k, maks) => Math.round(Math.min(maks, Math.max(NAT[k][0], (aw * NAT[k][1]) / ah)));
    // lebar web dan backend mengikuti rasio panggung supaya UI mengisi layar, bukan berlebihan di tengah
    const nat = { web: [lebar("web", 1800), NAT.web[1]], be: [lebar("be", 1500), NAT.be[1]], hp: NAT.hp };
    return { SW, SH, dock, aw, ah, nat };
  }

  /** Skala dan posisi tengah panel fokus pada zoom zz. Saat diperbesar, panel boleh memakai seluruh tinggi panggung. */
  function dasar(g, zz) {
    const [w, h] = g.nat[cur], rh = zz > 1 ? g.SH - TOP - 2 * GAP : g.ah, s = Math.min(g.aw / w, g.ah / h) * zz;
    return { s, W: w * s, H: h * s, rh, x0: (g.SW - w * s) / 2, y0: TOP + GAP + (rh - h * s) / 2 };
  }

  function tata(instan) {
    const g = ukur(), { SW, SH, dock, aw } = g;
    stage.classList.toggle("tanpa-jeda", !!instan || reduced());
    for (const k of ORDER) panes[k].style.width = `${g.nat[k][0]}px`;
    let kanan = SW - GAP;
    for (const k of ORDER.filter((x) => x !== cur).reverse()) {
      const [w, h] = g.nat[k], s = (dock - 2 * GAP) / h;
      kanan -= w * s;
      place(k, kanan, SH - GAP - h * s, s, true);
      kanan -= GAP;
    }
    const b = dasar(g, z);
    // geser dibatasi supaya panel tidak lepas dari panggung; panel yang muat selalu di tengah
    const x = b.W > aw ? Math.min(GAP, Math.max(SW - GAP - b.W, b.x0 + dx)) : b.x0;
    const y = b.H > b.rh ? Math.min(TOP + GAP, Math.max(TOP + GAP + b.rh - b.H, b.y0 + dy)) : b.y0;
    dx = x - b.x0; dy = y - b.y0;
    place(cur, x, y, b.s, false);
    stage.classList.toggle("diperbesar", z > 1);
  }

  function place(k, x, y, s, mini) {
    const p = panes[k];
    p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
    p.classList.toggle("mini", mini);
    p.classList.toggle("fokus", !mini);
    p.classList.toggle("sembunyi", mini && z > 1);
    p.style.zIndex = mini ? 3 : 2;
    p.querySelector(".pv-pane-lbl").hidden = !mini;
  }

  /** Gerak zoom dan geser dibuat singkat, tidak selambat perpindahan fokus. */
  function cepat() {
    stage.classList.add("zm");
    clearTimeout(tzm);
    tzm = setTimeout(() => stage.classList.remove("zm"), 300);
  }

  /** Ubah zoom ke zz dengan titik (cx, cy) di koordinat panggung tetap di tempatnya. */
  function zoomKe(zz, cx, cy) {
    zz = Math.min(ZMAX, Math.max(1, Math.round(zz * 100) / 100));
    if (zz === z) return;
    const g = ukur(), a = dasar(g, z), u = (cx - a.x0 - dx) / a.s, v = (cy - a.y0 - dy) / a.s;
    z = zz;
    const b = dasar(g, z);
    dx = z === 1 ? 0 : cx - u * b.s - b.x0;
    dy = z === 1 ? 0 : cy - v * b.s - b.y0;
    cepat(); tata(); onZoom(z);
  }
  const tengah = () => [stage.clientWidth / 2, (stage.clientHeight + TOP) / 2];
  const zoom = (f) => zoomKe(f === 0 ? 1 : z * f, ...tengah());
  const titik = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  /** Pindah fokus. Janji selesai setelah animasi zoom berakhir. */
  function fokus(nama, instan = false) {
    if (!panes[nama]) return Promise.resolve();
    const sama = nama === cur;
    if (!sama && z !== 1) { z = 1; dx = dy = 0; onZoom(z); }
    cur = nama; stage.dataset.fokus = nama;
    tata(instan);
    if (sama || instan || reduced()) return Promise.resolve();
    clearTimeout(timer);
    return new Promise((r) => { timer = setTimeout(r, 950); });
  }

  /** Untuk tur: bila elemen yang dituju keluar dari bagian panel yang tampak, geser panel sampai elemen di tengah. */
  function jangkau(el) {
    if (z === 1) return Promise.resolve();
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(), m = 40;
    if (r.left > s.left + m && r.right < s.right - m && r.top > s.top + TOP + m && r.bottom < s.bottom - m) return Promise.resolve();
    dx += s.left + s.width / 2 - (r.left + r.width / 2);
    dy += s.top + (s.height + TOP) / 2 - (r.top + r.height / 2);
    cepat(); tata();
    return new Promise((ok) => setTimeout(ok, reduced() ? 0 : 280));
  }

  stage.addEventListener("click", (e) => { const b = e.target.closest(".pv-pane-lbl"); if (b) fokus(b.closest(".pv-pane").dataset.p); });
  stage.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomKe(z * Math.exp(-e.deltaY * 0.0025), ...titik(e)); }
    else if (z > 1) { e.preventDefault(); dx -= e.deltaX; dy -= e.deltaY; cepat(); tata(); }
  }, { passive: false });
  // Fokus yang tertinggal di tombol zoom dilepas saat penunjuk masuk panggung, supaya Spasi dipakai untuk menggeser, bukan menekan tombol itu lagi.
  stage.addEventListener("pointerenter", () => { hover = true; const a = document.activeElement; if (a?.closest?.(".pv-zm")) a.blur(); });
  stage.addEventListener("pointerleave", () => { hover = false; });
  stage.addEventListener("pointerdown", (e) => {
    if (z === 1 || !(spasi || e.button === 1)) return;
    e.preventDefault();
    seret = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture?.(e.pointerId);
    stage.classList.add("menyeret");
  });
  stage.addEventListener("pointermove", (e) => {
    if (!seret) return;
    dx += e.clientX - seret.x; dy += e.clientY - seret.y;
    seret = { x: e.clientX, y: e.clientY };
    tata(true);
  });
  const lepas = () => { seret = null; stage.classList.remove("menyeret"); };
  stage.addEventListener("pointerup", lepas);
  stage.addEventListener("pointercancel", lepas);
  const tombol = (e) => {
    if (e.code !== "Space" || e.target.closest?.("input,textarea,select,button,[contenteditable]")) return;
    if (e.type === "keydown" && hover && z > 1) e.preventDefault();
    spasi = e.type === "keydown" && hover && z > 1;
    stage.classList.toggle("siap-geser", spasi);
  };
  document.addEventListener("keydown", tombol);
  document.addEventListener("keyup", tombol);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => tata(true)).observe(stage);
  tata(true);
  return { fokus, sekarang: () => cur, tata, zoom, zoomKe, jangkau, nilai: () => z,
           lepasPapan: () => { document.removeEventListener("keydown", tombol); document.removeEventListener("keyup", tombol); } };
}

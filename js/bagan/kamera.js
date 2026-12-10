// Kamera bagan: geser dengan seret, zoom, dan perpindahan halus ke satu area.

const MIN = 0.22, MAX = 3;
const raf = (f) => (window.requestAnimationFrame ? window.requestAnimationFrame(f) : setTimeout(() => f(performance.now()), 16));
const caf = (id) => (window.cancelAnimationFrame ? window.cancelAnimationFrame(id) : clearTimeout(id));

export class Kamera {
  constructor(host, svg, box, { wheel = false, reduced = () => false } = {}) {
    this.host = host; this.svg = svg; this.box = box; this.reduced = reduced; this.wheel = wheel;
    this.vb = { ...box }; this.touched = false; this.raf = 0; this.inset = 0;
    host.append(svg);
    this.bind();
  }

  size() {
    const r = this.host.getBoundingClientRect();
    return { w: r.width || 760, h: r.height || 460 };
  }

  get z() { return this.size().w / this.vb.w; }

  apply() {
    const v = this.vb;
    this.svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
  }

  // Kotak viewBox yang berpusat di (cx, cy) dengan skala z (piksel per satuan), mengikuti rasio layar.
  at(cx, cy, z) {
    const s = this.size();
    z = Math.min(MAX, Math.max(MIN, z));
    const w = s.w / z, h = s.h / z;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }

  fitScale() {
    const s = this.size(), b = this.box;
    return Math.min(s.w / b.w, s.h / b.h);
  }

  fit(anim = false) {
    const b = this.box, s = this.size();
    const zc = this.fitScale();
    const z = Math.min(1.1, Math.max(zc, Math.min(0.72, s.w / b.w)));
    const v = this.at(0, 0, z);
    v.x = b.w > v.w ? b.x : b.x + (b.w - v.w) / 2;
    v.y = b.h > v.h ? b.y : b.y + (b.h - v.h) / 2;
    this.go(v, anim);
  }

  all(anim = true) {
    const b = this.box;
    this.touched = true;
    this.go(this.at(b.x + b.w / 2, b.y + b.h / 2, this.fitScale()), anim);
  }

  // Meliputi kotak r={x,y,w,h} dengan ruang tambahan; skala dibatasi supaya teks tetap terbaca.
  focus(r, { pad = 70, max = 1.25, min = 0.5 } = {}) {
    const s = this.size(), ins = Math.min(this.inset || 0, s.h * 0.5);
    const z = Math.min(max, Math.max(min, Math.min(s.w / (r.w + pad * 2), (s.h - ins) / (r.h + pad * 2))));
    const v = this.at(r.x + r.w / 2, r.y + r.h / 2, z);
    v.y += ins / 2 / z; // sasaran berada di tengah area yang tidak tertutup keterangan
    this.go(v, true);
  }

  go(to, anim) {
    caf(this.raf);
    if (!anim || this.reduced()) { this.vb = to; this.apply(); return; }
    const from = { ...this.vb }, t0 = performance.now(), dur = 780;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      for (const k of ["x", "y", "w", "h"]) this.vb[k] = from[k] + (to[k] - from[k]) * e;
      this.apply();
      if (t < 1) this.raf = raf(tick);
    };
    this.raf = raf(tick);
  }

  zoomBy(f, px, py) {
    const s = this.size(), v = this.vb;
    const z = Math.min(MAX, Math.max(MIN, this.z * f));
    const fx = px == null ? 0.5 : px, fy = py == null ? 0.5 : py;
    const cx = v.x + v.w * fx, cy = v.y + v.h * fy;
    const w = s.w / z, h = s.h / z;
    this.touched = true;
    this.go({ x: cx - w * fx, y: cy - h * fy, w, h }, false);
  }

  bind() {
    const h = this.host;
    let drag = null;
    h.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest(".bn, .bg-cap")) return;
      drag = { x: e.clientX, y: e.clientY, vb: { ...this.vb } };
      h.setPointerCapture?.(e.pointerId);
      h.classList.add("grab");
    });
    h.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const z = this.size().w / drag.vb.w;
      this.touched = true;
      caf(this.raf);
      this.vb = { ...drag.vb, x: drag.vb.x - (e.clientX - drag.x) / z, y: drag.vb.y - (e.clientY - drag.y) / z };
      this.apply();
    });
    const end = () => { drag = null; h.classList.remove("grab"); };
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
    h.addEventListener("wheel", (e) => {
      if (!this.wheel && !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const r = h.getBoundingClientRect();
      this.zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    }, { passive: false });
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { if (!this.touched && !this.playing) this.fit(false); }).observe(h);
  }
}

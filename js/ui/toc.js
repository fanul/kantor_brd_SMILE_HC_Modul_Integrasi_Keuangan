// Bagian yang bisa dilipat dan deretan chip "Di halaman ini" dengan penanda posisi baca.
import { $, esc } from "../state.js";

let spy = null;

export function makeSections(view) {
  for (const sec of view.querySelectorAll(".sec")) {
    const h = sec.querySelector(":scope>h2");
    if (!h) continue;
    h.tabIndex = 0;
    h.setAttribute("role", "button");
    h.setAttribute("aria-expanded", "true");
    const toggle = () => {
      const shut = sec.classList.toggle("shut");
      h.setAttribute("aria-expanded", String(!shut));
    };
    h.addEventListener("click", toggle);
    h.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
  }
}

export function openSection(el) {
  const sec = el?.closest(".sec");
  if (sec?.classList.contains("shut")) {
    sec.classList.remove("shut");
    sec.querySelector(":scope>h2")?.setAttribute("aria-expanded", "true");
  }
}

export function renderChips(view) {
  const secs = [...view.querySelectorAll(".sec")];
  const box = $("chips");
  spy?.disconnect();
  if (secs.length < 3) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = secs.map((s) => {
    const t = s.querySelector("h2").textContent.replace(/^[\d.]+\s*/, "");
    return `<a href="#${s.id}" data-id="${s.id}">${esc(t)}</a>`;
  }).join("");
  box.onclick = (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    e.preventDefault();
    const s = view.querySelector("#" + CSS.escape(a.dataset.id));
    openSection(s);
    s?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  spy = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      for (const a of box.children) a.classList.toggle("on", a.dataset.id === en.target.id);
    }
  }, { rootMargin: "-20% 0px -70% 0px" });
  secs.forEach((s) => spy.observe(s));
}

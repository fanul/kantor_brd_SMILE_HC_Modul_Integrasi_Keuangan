// Alat kecil untuk semua mockup: format rupiah, bingkai perangkat, dan grup tombol pil.
export const rp = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");

/** Bingkai jendela web atau ponsel. */
export function frame(kind, title, body) {
  const bar = kind === "phone" ? '<i class="notch"></i>' : `<div class="wb"><i></i><i></i><i></i><span>${title}</span></div>`;
  return `<div class="mk dev ${kind}">${bar}<div class="mkb">${body}</div></div>`;
}

/** Grup tombol pil. opts: [[nilai, label]]. Mengembalikan HTML; pasang dengan bindPills. */
export const pills = (name, opts, cur) => `<div class="mp" data-pill="${name}">` +
  opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join("") + "</div>";

export function bindPills(root, onPick) {
  root.querySelectorAll("[data-pill]").forEach((g) => g.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    onPick(g.dataset.pill, b.dataset.v);
  }));
}

export const chip = (txt, tone = "") => `<span class="mc ${tone}">${txt}</span>`;
export const todayIso = (add = 0) => { const d = new Date(); d.setDate(d.getDate() + add); return d.toISOString().slice(0, 10); };

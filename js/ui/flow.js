// Diagram alur: sumber teks diubah menjadi bagan SVG buatan sendiri (js/bagan) dengan kamera dan pemutar langkah.
import { showDialog } from "./dialog.js";
import { buatBagan, sumberTeks } from "../bagan/panel.js";

function zoom(src, fig) {
  const b = buatBagan(src, { besar: true });
  if (b) showDialog({ icon: "expand", title: "Diagram", subtitle: fig.querySelector("figcaption")?.textContent || "", body: b.el });
}

export async function renderFlows(view) {
  const figs = [...view.querySelectorAll("figure.diagram")];
  if (!figs.length) return;
  try { await document.fonts?.ready; } catch { /* lanjut dengan font bawaan */ }
  for (const fig of figs) {
    const pre = fig.querySelector("pre.mermaid");
    if (!pre) continue;
    const src = sumberTeks(pre);
    try {
      const b = buatBagan(src, { onBesar: () => zoom(src, fig) });
      if (!b) throw new Error("kosong");
      pre.replaceWith(b.el);
    } catch (e) {
      console.warn("Diagram gagal dibuat", e);
      fig.insertAdjacentHTML("afterbegin", '<p class="sm">Diagram tidak dapat dimuat. Teks sumbernya tetap tertera di bawah.</p>');
    }
  }
}

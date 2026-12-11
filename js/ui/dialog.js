// Satu dialog untuk detail kebutuhan, diagram besar, dan catatan.
import { $, setAccent } from "../state.js";
import { iconSvg } from "./icons.js";

export function showDialog({ icon, title, subtitle, body, accent }) {
  if (accent) setAccent(accent.a, accent.t);
  $("di").innerHTML = iconSvg(icon || "doc");
  $("dt").textContent = title;
  $("dp").textContent = subtitle || "";
  if (typeof body === "string") $("db").innerHTML = body;
  else $("db").replaceChildren(body);
  try { $("dlg").showModal(); } catch { $("dlg").setAttribute("open", ""); }
  $("dx").focus();
}

export function closeDialog() {
  try { $("dlg").close(); } catch { $("dlg").removeAttribute("open"); }
}

export function initDialog() {
  $("dx").addEventListener("click", closeDialog);
  $("dlg").addEventListener("click", (e) => {
    // Klik di luar kartu, atau pada link ke halaman lain di dalam dialog, menutup dialog.
    if (e.target === $("dlg") || e.target.closest?.('#db a[href^="#/"]')) closeDialog();
  });
}

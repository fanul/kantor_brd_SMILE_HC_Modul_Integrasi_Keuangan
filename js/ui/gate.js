// Layar kata sandi. Hanya muncul bila perangkat belum punya kunci yang tersimpan.
import { unlock } from "../secure.js";

export function promptUnlock() {
  return new Promise((done) => {
    const el = document.createElement("div");
    el.className = "gate";
    el.innerHTML = `<form class="gbox" autocomplete="off"><div class="logo g-logo"><svg width="46" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" fill="#7d68dc"/><path d="M17 24l5 5 9-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      <h1>BRD Modul Keuangan</h1><p>Isi dokumen ini internal. Masukkan kata sandi untuk membuka.</p>
      <input type="password" id="gp" placeholder="Kata sandi" autocomplete="current-password" aria-label="Kata sandi" required>
      <label class="ck"><input type="checkbox" id="gr" checked> Ingat di perangkat ini</label>
      <button class="mk-btn" id="gb" type="submit">Buka</button><p class="gerr" id="ge" role="alert"></p></form>`;
    document.body.append(el);
    const $ = (q) => el.querySelector(q);
    $("#gp").focus();
    el.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      $("#gb").disabled = true;
      $("#ge").textContent = "Memeriksa…";
      const ok = await unlock($("#gp").value, $("#gr").checked);
      if (ok) { el.remove(); done(); return; }
      $("#gb").disabled = false;
      $("#ge").textContent = "Kata sandi salah. Coba lagi.";
      $("#gp").select();
    };
  });
}

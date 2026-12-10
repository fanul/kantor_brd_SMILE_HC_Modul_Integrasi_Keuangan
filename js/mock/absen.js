// Mockup ponsel: absensi SPPD dengan geo-tagging, radius, dan mode satu kali atau harian.
import { frame, pills, bindPills, chip } from "./kit.js";

export function mountAbsen(el) {
  const s = { mode: "sekali", jarak: 120, radius: 300, state: "idle" };
  el.innerHTML = `<div class="mk2 phones"><div class="mk-col">
    <label>Mode absen (diatur admin)</label>${pills("mode", [["sekali", "Satu kali per SPPD"], ["harian", "Harian per orang"]], s.mode)}
    <label>Posisi Anda dari titik tujuan: <b id="jv"></b> m</label><input type="range" id="jr" min="0" max="1200" step="20" value="${s.jarak}">
    <label>Radius lokasi dinas (default admin): <b>${s.radius} m</b></label>
    <p class="sm">Bila tujuan hanya tertulis nama kota, radius diturunkan dari luas kota. Tujuan bisa dipilih dari peta dan disimpan sebagai preferensi.</p></div>
    ${frame("phone", "", `<div class="ph"><div class="ph-h"><b>Smile-Absen</b><span>Rabu, 16 Des 2026</span></div>
    <div class="ph-card"><small>SPPD hari ini</small><b>Rapat kerja Kanwil Jawa Timur</b><span>SPPD/0482/12/2026 · Surabaya</span></div>
    <div class="mk-map" id="mp"><i class="rad" id="rd"></i><i class="pin" id="pn"></i></div>
    <div id="st" class="ph-st" aria-live="polite"></div><button class="mk-btn" id="go">Absen di lokasi dinas</button></div>`)}</div>`;
  const $ = (q) => el.querySelector(q);
  const view = () => {
    $("#jv").textContent = s.jarak;
    const ratio = Math.min(1, s.jarak / 1200), inside = s.jarak <= s.radius;
    $("#pn").style.cssText = `left:${50 + ratio * 38}%;top:${50 - ratio * 20}%`;
    $("#rd").style.setProperty("--r", `${(s.radius / 1200) * 76}%`);
    $("#pn").className = "pin " + (inside ? "in" : "out");
    const t = {
      idle: chip(inside ? "Dalam radius" : "Di luar radius", inside ? "ok" : "warn"),
      lock: chip("Mengunci GPS…", "info"),
      done: chip("Absen tercatat 08:02, lokasi valid", "ok"),
      need: s.mode === "harian" ? chip("Di luar radius. Ajukan persetujuan atasan.", "warn") : chip("Di luar radius. Mode satu kali: cukup pernah absen sekali.", "info"),
      ask: chip("Menunggu persetujuan atasan", "info"),
    };
    $("#st").innerHTML = t[s.state];
    $("#go").textContent = s.state === "need" && s.mode === "harian" ? "Ajukan persetujuan atasan" : "Absen di lokasi dinas";
  };
  $("#jr").oninput = (e) => { s.jarak = +e.target.value; s.state = "idle"; view(); };
  bindPills(el, (n, v) => { s[n] = v; s.state = "idle"; view(); });
  $("#go").onclick = () => {
    if (s.state === "need" && s.mode === "harian") { s.state = "ask"; view(); return; }
    s.state = "lock"; view();
    setTimeout(() => { s.state = s.jarak <= s.radius ? "done" : "need"; view(); }, 900);
  };
  view();
}

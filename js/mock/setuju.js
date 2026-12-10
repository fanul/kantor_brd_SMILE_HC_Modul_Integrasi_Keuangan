// Mockup web: kotak masuk persetujuan atasan, dengan penanda backdate, lewat pagu, dan SPPD anak.
import { frame, pills, bindPills, chip } from "./kit.js";

const ITEMS = [
  { id: "SPPD/0482", who: "Dewi Lestari, Grade 12", what: "Rapat kerja Kanwil Jawa Timur, 3 hari", tags: [] },
  { id: "SPPD/0483", who: "Raka Pratama, Grade 14", what: "Audit unit, 2 hari, mulai 2 hari lalu", tags: [["Backdate 2 hari", "warn"]] },
  { id: "SPPD/0484", who: "Sari Wulandari, Kabid", what: "Hotel melebihi pagu Rp1.200.000", tags: [["Lewat pagu", "bad"]], pagu: true },
  { id: "SPPD/0485 (anak)", who: "Bima Saputra, Grade 10", what: "Anak dari SPPD induk LND, pelatihan kepemimpinan", tags: [["SPPD anak", "info"], ["Anggaran cabang", "info"]] },
];

export function mountSetuju(el) {
  const s = { role: "kabid", dec: {} };
  el.innerHTML = frame("web", "Persetujuan SPPD", `<div class="mk-col"><label>Anda masuk sebagai (demo)</label>
    ${pills("role", [["kabid", "Kepala Bidang"], ["kacab", "Kepala Kantor Cabang"]], s.role)}<ul class="mk-list" id="li"></ul></div>`);
  const draw = () => {
    el.querySelector("#li").innerHTML = ITEMS.map((x) => {
      const d = s.dec[x.id], blocked = x.pagu && s.role !== "kacab";
      return `<li><div><b>${x.id}</b> ${x.tags.map((t) => chip(t[0], t[1])).join("")}<br><span>${x.who}</span><br><small>${x.what}</small></div>` +
        (d ? `<div>${chip(d === "ok" ? "Disetujui" : "Ditolak", d === "ok" ? "ok" : "bad")}</div>` :
          `<div class="acts"><button class="mk-btn ghost" data-r="${x.id}">Tolak</button><button class="mk-btn" data-a="${x.id}" ${blocked ? 'disabled title="Hanya pejabat tertinggi unit"' : ""}>Setujui</button></div>`) +
        (blocked && !d ? '<p class="sm">Surat lewat pagu hanya boleh dari Kepala Kantor Cabang, Kepala Kantor Wilayah, atau Deputi Direktur.</p>' : "") + "</li>";
    }).join("");
  };
  el.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]"), r = e.target.closest("[data-r]");
    if (a) s.dec[a.dataset.a] = "ok";
    if (r) s.dec[r.dataset.r] = "no";
    if (a || r) draw();
  });
  bindPills(el, (n, v) => { s[n] = v; draw(); });
  draw();
}

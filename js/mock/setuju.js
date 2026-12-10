// Mockup web: kotak masuk persetujuan atasan, dengan penanda backdate, lewat pagu, SPPD anak, dan pop-up detail.
import { jget } from "../state.js";
import { showDialog } from "../ui/dialog.js";
import { frame, pills, bindPills, chip, rp } from "./kit.js";

// peg: indeks pegawai contoh (mockdata), hari: lama SPPD, malam dan hotel: hotel per malam, tiket: sudah dipesan atau belum
const ITEMS = [
  { id: "SPPD/0482", peg: 0, what: "Rapat kerja Kanwil Jawa Timur, 3 hari", rute: "Jakarta - Surabaya", moda: "pesawat", hari: 3, malam: 2, hotel: 1000000, tiket: 0, tags: [] },
  { id: "SPPD/0483", peg: 1, what: "Audit unit, 2 hari, mulai 2 hari lalu", rute: "Bandung - Cirebon", moda: "ka", hari: 2, malam: 0, hotel: 0, tiket: 280000, tags: [["Backdate 2 hari", "warn"]] },
  { id: "SPPD/0484", peg: 2, what: "Hotel melebihi pagu Rp1.200.000", rute: "Jakarta - Makassar", moda: "pesawat", hari: 3, malam: 2, hotel: 1500000, tiket: 0, pagu: true, tags: [["Lewat pagu", "bad"]] },
  { id: "SPPD/0485 (anak)", peg: 3, what: "Anak dari SPPD induk LND, pelatihan kepemimpinan", rute: "Jakarta - Bogor", moda: "bus", hari: 4, malam: 0, hotel: 0, tiket: 0, induk: "SPPD/0470", tags: [["SPPD anak", "info"], ["Anggaran cabang", "info"]] },
];

export async function mountSetuju(el) {
  const D = await jget("data/mockdata.json");
  const s = { role: "kabid", dec: {} };
  const row = (a, b, c = "") => `<tr><td>${a}</td><td>${b}</td><td class="r">${c}</td></tr>`;
  const NONE = '<span class="mut">Belum ada rincian</span>';

  function detail(x) {
    const p = D.pegawai[x.peg], g = D.uangSaku.find((u) => u[0] === p.k);
    const saku = g[2] * x.hari, help = D.bantuan[x.moda] || 0, hotel = x.hotel * x.malam;
    const rows = [
      row("Uang saku", `${x.hari} hari × ${rp(g[2])}`, rp(saku)),
      row("Bantuan transportasi", x.moda === "bus" ? "Bus: tidak diberikan" : `Moda ${x.moda === "ka" ? "kereta api" : x.moda}`, rp(help)),
      row("Hotel", x.malam ? `${x.malam} malam × ${rp(x.hotel)} (pagu ${rp(g[5])})` : "Tidak menginap", x.malam ? rp(hotel) : "-"),
      row("Tiket", x.tiket ? "Sudah dipesan" : "Belum dipesan", x.tiket ? rp(x.tiket) : NONE),
    ];
    const total = saku + help + hotel + x.tiket, over = x.malam && x.hotel > g[5];
    const box = document.createElement("div");
    box.className = "dtl";
    box.innerHTML = `<dl><dt>Peserta</dt><dd>${p.n}, ${p.g} (dari database karyawan)</dd><dt>Rute</dt><dd>${x.rute}</dd><dt>Keperluan</dt><dd>${x.what}</dd>
      ${x.induk ? `<dt>SPPD induk</dt><dd>${x.induk}</dd>` : ""}<dt>Penanda</dt><dd>${x.tags.map((t) => chip(t[0], t[1])).join("") || chip("Tidak ada", "ok")}</dd></dl>
      <h4>Rincian biaya</h4><table class="dt-tab"><tbody>${rows.join("")}</tbody><tfoot>${row("<b>Estimasi sementara</b>", "", `<b>${rp(total)}</b>`)}</tfoot></table>
      ${over ? `<p class="sm">Hotel melebihi pagu ${rp(x.hotel - g[5])} per malam. Diperlukan surat lewat pagu dari pejabat tertinggi unit.</p>` : ""}
      <p class="sm">Rincian bertambah setelah pemesanan dan klaim. Komponen yang belum ada tetap ditampilkan.</p>`;
    showDialog({ icon: "doc", title: x.id, subtitle: "Detail SPPD", body: box });
  }

  el.innerHTML = frame("web", "Persetujuan SPPD", `<div class="mk-col"><label>Anda masuk sebagai (demo)</label>
    ${pills("role", [["kabid", "Kepala Bidang"], ["kacab", "Kepala Kantor Cabang"]], s.role)}<ul class="mk-list" id="li"></ul></div>`);
  const draw = () => {
    el.querySelector("#li").innerHTML = ITEMS.map((x) => {
      const d = s.dec[x.id], blocked = x.pagu && s.role !== "kacab", p = D.pegawai[x.peg];
      return `<li><div><b>${x.id}</b> ${x.tags.map((t) => chip(t[0], t[1])).join("")}<br><span>${p.n}, ${p.g}</span><br><small>${x.what}</small><br>` +
        `<button class="mk-btn ghost sm" data-d="${x.id}">Detail</button></div>` +
        (d ? `<div>${chip(d === "ok" ? "Disetujui" : "Ditolak", d === "ok" ? "ok" : "bad")}</div>` :
          `<div class="acts"><button class="mk-btn ghost" data-r="${x.id}">Tolak</button><button class="mk-btn" data-a="${x.id}" ${blocked ? 'disabled title="Hanya pejabat tertinggi unit"' : ""}>Setujui</button></div>`) +
        (blocked && !d ? '<p class="sm">Surat lewat pagu hanya boleh dari Kepala Kantor Cabang, Kepala Kantor Wilayah, atau Deputi Direktur.</p>' : "") + "</li>";
    }).join("");
  };
  el.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]"), r = e.target.closest("[data-r]"), d = e.target.closest("[data-d]");
    if (d) detail(ITEMS.find((x) => x.id === d.dataset.d));
    if (a) s.dec[a.dataset.a] = "ok";
    if (r) s.dec[r.dataset.r] = "no";
    if (a || r) draw();
  });
  bindPills(el, (n, v) => { s[n] = v; draw(); });
  draw();
}

// Mockup web: kotak masuk persetujuan SPPD dalam negeri (atasan langsung lalu Kepala Unit Kerja), dengan penanda backdate,
// lewat pagu, SPPD anak, dan pop-up detail. x.tahap: giliran saat ini; x.satu: atasan langsung sekaligus Kepala Unit Kerja.
import { jget } from "../state.js";
import { showDialog } from "../ui/dialog.js";
import { frame, pills, bindPills, chip, rp } from "./kit.js";

export async function mountSetuju(el) {
  const D = await jget("data/mockdata.json");
  const ITEMS = D.setuju; // peg: indeks pegawai contoh, hari: lama SPPD, malam dan hotel: hotel per malam, tiket: sudah dipesan atau belum
  const s = { role: "atasan", dec: {}, tahap: Object.fromEntries(ITEMS.map((x) => [x.id, x.tahap || "atasan"])) };
  const TAHAP = { atasan: "atasan langsung", kepala: "Kepala Unit Kerja" };
  const posisi = (x) => (x.satu ? chip("Atasan langsung sekaligus Kepala Unit Kerja: 1 tahap", "info") : chip(`Tahap ${s.tahap[x.id] === "atasan" ? 1 : 2} dari 2: ${TAHAP[s.tahap[x.id]]}`, "info"));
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
      ${x.induk ? `<dt>SPPD induk</dt><dd>${x.induk}</dd>` : ""}<dt>Persetujuan</dt><dd>${posisi(x)}</dd><dt>Penanda</dt><dd>${x.tags.map((t) => chip(t[0], t[1])).join("") || chip("Tidak ada", "ok")}</dd></dl>
      <h4>Rincian biaya</h4><table class="dt-tab"><tbody>${rows.join("")}</tbody><tfoot>${row("<b>Estimasi sementara</b>", "", `<b>${rp(total)}</b>`)}</tfoot></table>
      ${over ? `<p class="sm">Hotel melebihi pagu ${rp(x.hotel - g[5])} per malam. Diperlukan surat lewat pagu dari pejabat tertinggi unit.</p>` : ""}
      <p class="sm">Rincian bertambah setelah pemesanan dan klaim. Komponen yang belum ada tetap ditampilkan.</p>`;
    showDialog({ icon: "doc", title: x.id, subtitle: "Detail SPPD", body: box });
  }

  el.innerHTML = frame("web", "Persetujuan SPPD", `<div class="mk-col"><label>Anda masuk sebagai (demo)</label>
    ${pills("role", [["atasan", "Atasan langsung"], ["kepala", "Kepala Unit Kerja"]], s.role)}<ul class="mk-list" id="li"></ul></div>`);
  const draw = () => {
    el.querySelector("#li").innerHTML = ITEMS.map((x) => {
      const d = s.dec[x.id], p = D.pegawai[x.peg], giliran = x.satu || s.tahap[x.id] === s.role;
      const blocked = x.pagu && s.role !== "kepala", tunggu = !giliran && !d;
      return `<li><div><b>${x.id}</b> ${posisi(x)} ${x.tags.map((t) => chip(t[0], t[1])).join("")}<br><span>${p.n}, ${p.g}</span><br><small>${x.what}</small><br>` +
        `<button class="mk-btn ghost sm" data-d="${x.id}">Detail</button></div>` +
        (d ? `<div>${chip(d === "ok" ? "Disetujui" : "Ditolak", d === "ok" ? "ok" : "bad")}</div>` :
          `<div class="acts"><button class="mk-btn ghost" data-r="${x.id}" ${tunggu ? "disabled" : ""}>Tolak</button><button class="mk-btn" data-a="${x.id}" ${blocked || tunggu ? `disabled title="${tunggu ? `Giliran ${TAHAP[s.tahap[x.id]]}` : "Hanya pejabat tertinggi unit"}"` : ""}>Setujui</button></div>`) +
        (tunggu ? `<p class="sm">${s.tahap[x.id] === "kepala" ? "Atasan langsung sudah menyetujui. " : ""}Menunggu ${TAHAP[s.tahap[x.id]]}.</p>` : "") +
        (blocked && !d && !tunggu ? '<p class="sm">Surat lewat pagu hanya boleh dari Kepala Kantor Cabang, Kepala Kantor Wilayah, atau Deputi Direktur.</p>' : "") + "</li>";
    }).join("");
  };
  el.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]"), r = e.target.closest("[data-r]"), d = e.target.closest("[data-d]");
    if (d) detail(ITEMS.find((x) => x.id === d.dataset.d));
    if (a) { // atasan langsung meneruskan ke Kepala Unit Kerja; tahap terakhir menyetujui
      const x = ITEMS.find((i) => i.id === a.dataset.a);
      if (!x.satu && s.tahap[x.id] === "atasan") s.tahap[x.id] = "kepala"; else s.dec[x.id] = "ok";
    }
    if (r) s.dec[r.dataset.r] = "no";
    if (a || r) draw();
  });
  bindPills(el, (n, v) => { s[n] = v; draw(); });
  draw();
}

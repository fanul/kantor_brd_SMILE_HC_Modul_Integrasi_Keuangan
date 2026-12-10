// Mockup web (Pelatihan): SPPD induk massal dari LND dan SPPD anak dari kantor cabang.
import { frame, pills, bindPills, chip } from "./kit.js";

const ORANG = [["Dewi Lestari", "Surabaya"], ["Bima Saputra", "Bogor"], ["Hendra Gunawan", "Bandung"]];

export function mountIndukAnak(el) {
  const s = { src: ORANG.map(() => "lnd") };
  el.innerHTML = frame("web", "SPPD induk dan anak", `<div class="mk-col"><p class="sm">Pilih anggaran yang menanggung komponen setiap peserta.</p><div id="r"></div><div id="o"></div></div>`);
  const draw = () => {
    el.querySelector("#r").innerHTML = ORANG.map(([n, k], i) => `<label>${n}, ${k}</label>${pills("p" + i, [["lnd", "Anggaran LND"], ["cab", "Anggaran cabang"]], s.src[i])}`).join("");
    bindPills(el.querySelector("#r"), (name, v) => { s.src[+name.slice(1)] = v; draw(); });
    const anak = s.src.filter((x) => x === "cab").length;
    el.querySelector("#o").innerHTML = `<h4>SPPD/0470, induk massal (LND)</h4><ul class="mk-list">` +
      ORANG.map(([n], i) => (s.src[i] === "cab" ? `<li><div><b>SPPD anak ${n}</b><br><small>Diterbitkan kantor cabang</small></div>${chip("Anggaran cabang", "info")}</li>` : "")).join("") + "</ul>" +
      (anak ? chip("Satu persetujuan berjenjang untuk induk dan anak (SPD-62)", "ok") : chip("Semua komponen memakai anggaran LND: tanpa SPPD anak", "warn"));
  };
  draw();
}

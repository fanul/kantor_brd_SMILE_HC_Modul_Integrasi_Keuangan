// Penghitung rumus kecil untuk prototipe Preview. Rumus berasal dari data/preview.json (terenkripsi, ditulis tim sendiri).
// Isi rumus dibatasi: tidak boleh ada titik koma, kurung kurawal, backtick, atau kata kunci berbahaya.

const BAD = /[{};`\\]|=>|\b(constructor|prototype|this|function|window|document|globalThis|import|eval|Function)\b|__/;
const cache = new Map();

export function ev(expr, ctx) {
  if (typeof expr !== "string") return expr;
  if (BAD.test(expr)) throw new Error("Rumus tidak diizinkan: " + expr);
  let fn = cache.get(expr);
  if (!fn) { fn = new Function("c", `with(c){return (${expr})}`); cache.set(expr, fn); }
  try { return fn(ctx); } catch { return undefined; }
}

export const num = (v) => (Number.isFinite(+v) ? +v : 0);

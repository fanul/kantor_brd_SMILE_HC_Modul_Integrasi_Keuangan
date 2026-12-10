// Penyusunan berlapis: lapisan, urutan, lalu koordinat pada sumbu kedalaman (d) dan sumbu lebar (b).

function breakCycles(ids, links) {
  const out = Object.fromEntries(ids.map((i) => [i, []]));
  links.forEach((l) => out[l.a].push(l));
  const st = {};
  const dfs = (id) => {
    st[id] = 1;
    for (const l of out[id]) { if (st[l.b] === 1) l.rev = true; else if (!st[l.b]) dfs(l.b); }
    st[id] = 2;
  };
  const hasIn = new Set(links.map((l) => l.b));
  ids.filter((i) => !hasIn.has(i)).concat(ids).forEach((i) => { if (!st[i]) dfs(i); });
}

function assignLayers(ids, links) {
  const layer = Object.fromEntries(ids.map((i) => [i, 0]));
  for (let k = 0; k < ids.length; k++) {
    let ch = false;
    for (const l of links) {
      const [u, v] = l.rev ? [l.b, l.a] : [l.a, l.b];
      if (layer[v] < layer[u] + 1) { layer[v] = layer[u] + 1; ch = true; }
    }
    if (!ch) break;
  }
  return layer;
}

function sweep(layers, up, dn, pos) {
  for (let it = 0; it < 8; it++) {
    const down = it % 2 === 0;
    for (const arr of down ? layers.slice(1) : layers.slice(0, -1).reverse()) {
      const nb = down ? up : dn;
      const sc = new Map(arr.map((n, i) => [n, nb[n.id].length ? nb[n.id].reduce((s, m) => s + pos[m.id], 0) / nb[n.id].length : i]));
      arr.sort((a, b) => sc.get(a) - sc.get(b));
      arr.forEach((n, i) => { pos[n.id] = i; });
    }
  }
}

function breadth(layers, up, dn, gap) {
  layers.forEach((arr) => {
    let c = 0;
    arr.forEach((n) => { n.b = c + n.bb / 2; c += n.bb + gap; });
    arr.forEach((n) => { n.b -= (c - gap) / 2; });
  });
  for (let it = 0; it < 8; it++) {
    const down = it % 2 === 0;
    for (const arr of down ? layers.slice(1) : layers.slice(0, -1).reverse()) {
      const nb = down ? up : dn;
      arr.forEach((n) => { const o = nb[n.id]; n.want = o.length ? o.reduce((s, m) => s + m.b, 0) / o.length : n.b; });
      let prev = null;
      arr.forEach((n) => { n.b = prev ? Math.max(n.want, prev.b + (prev.bb + n.bb) / 2 + gap) : n.want; prev = n; });
      const d = arr.reduce((s, n) => s + (n.want - n.b), 0) / arr.length;
      arr.forEach((n) => { n.b += d; });
    }
  }
}

// units: [{id, dd, bb}], links: [{a, b}]. Mengisi unit.layer/d/b dan link.path (urutan gambar, termasuk titik antara).
export function layered(units, rawLinks, { gapD, gapB }) {
  const ids = units.map((u) => u.id);
  const U = Object.fromEntries(units.map((u) => [u.id, u]));
  const links = rawLinks.filter((l) => l.a !== l.b && U[l.a] && U[l.b]);
  breakCycles(ids, links);
  const layer = assignLayers(ids, links);
  units.forEach((u) => { u.layer = layer[u.id]; });
  const top = Math.max(0, ...units.map((u) => u.layer));
  const layers = Array.from({ length: top + 1 }, () => []);
  units.forEach((u) => layers[u.layer].push(u));
  const up = {}, dn = {};
  units.forEach((u) => { up[u.id] = []; dn[u.id] = []; });
  let k = 0;
  const mids = [];
  for (const l of links) {
    const [u, v] = l.rev ? [l.b, l.a] : [l.a, l.b];
    const chain = [U[u]];
    for (let i = layer[u] + 1; i < layer[v]; i++) {
      const m = { id: "~" + k++, dd: 0, bb: 12, layer: i, mid: true };
      U[m.id] = m; up[m.id] = []; dn[m.id] = []; layers[i].push(m); mids.push(m); chain.push(m);
    }
    chain.push(U[v]);
    for (let i = 0; i < chain.length - 1; i++) { dn[chain[i].id].push(chain[i + 1]); up[chain[i + 1].id].push(chain[i]); }
    l.path = l.rev ? chain.reverse() : chain;
  }
  const pos = {};
  layers.forEach((a) => a.forEach((n, i) => { pos[n.id] = i; }));
  sweep(layers, up, dn, pos);
  breadth(layers, up, dn, gapB);
  let cum = 0;
  layers.forEach((arr) => {
    const size = Math.max(0, ...arr.map((n) => n.dd));
    arr.forEach((n) => { n.d = cum + size / 2; });
    cum += size + gapD;
  });
  return { links, mids, layers };
}

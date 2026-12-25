/* CappySimGraph · rysowanie: wierzchołki i stany, krawędzie proste, łukowe i pętle, wagi, stany algorytmu, SVG do eksportu */
'use strict';
(function () {
const { esc, F } = KG; const R = () => KG.R;
const PAL = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#84cc16', '#f97316', '#6366f1'];
KG.PAL = PAL;
KG.styleOf = (o = {}) => {
  const mono = !!o.mono; const dark = !mono && !o.export && document.body.classList.contains('dark');
  return { mono, dark, ink: mono ? '#000' : dark ? '#e2e8f0' : '#1e293b', node: mono ? '#fff' : dark ? '#1e293b' : '#ffffff', edge: mono ? '#000' : dark ? '#94a3b8' : '#475569', lblBg: mono ? '#fff' : dark ? '#0f172a' : '#ffffff', muted: mono ? '#000' : '#64748b' };
};
/* kolory stanów z animacji algorytmu */
const NODE = { cur: ['#fbbf24', '#b45309'], queue: ['#bfdbfe', '#2563eb'], seen: ['#e0e7ff', '#6366f1'], done: ['#bbf7d0', '#15803d'], path: ['#fde68a', '#b45309'], reject: ['#fecaca', '#dc2626'], active: ['#fde047', '#a16207'], accept: ['#86efac', '#15803d'], dead: ['#e5e7eb', '#9ca3af'] };
const EDGE = { tree: ['#16a34a', 4], cur: ['#f59e0b', 4.5], reject: ['#ef4444', 2.5, '6 5'], path: ['#eab308', 6], back: ['#a855f7', 2.5, '6 4'], cand: ['#3b82f6', 3.5], mst: ['#16a34a', 5], used: ['#f59e0b', 4], flow: ['#2563eb', 3.5], cut: ['#dc2626', 3, '3 4'], dim: ['#cbd5e1', 1.4] };
for (const T of [NODE, EDGE]) Object.setPrototypeOf(T, null); // nieznany stan (np. „constructor”) nie trafia na pola wbudowane
const MONO_E = { tree: [3.2], cur: [4.5], reject: [1.4, '2 4'], path: [5.5], back: [2, '7 4'], cand: [3, '1 3'], mst: [4], used: [4], flow: [3], cut: [2.5, '3 4'], dim: [1, '1 4'] };

/* ---------- geometria krawędzi ---------- */
KG.edgeGeom = (e, P = KG.P) => {
  const A = P.nodes.find(n => n.id === e.a), B = P.nodes.find(n => n.id === e.b); if (!A || !B) return null; const r = R();
  if (A === B) { const x = A.x, y = A.y; const a1 = (-120 * Math.PI) / 180, a2 = (-60 * Math.PI) / 180; const p1 = [x + r * Math.cos(a1), y + r * Math.sin(a1)], p2 = [x + r * Math.cos(a2), y + r * Math.sin(a2)];
    const c1 = [x - 34, y - r - 52], c2 = [x + 34, y - r - 52]; return { loop: true, d: `M${F(p1[0])} ${F(p1[1])}C${F(c1[0])} ${F(c1[1])} ${F(c2[0])} ${F(c2[1])} ${F(p2[0])} ${F(p2[1])}`, end: p2, dir: [p2[0] - c2[0], p2[1] - c2[1]], lbl: [x, y - r - 46] }; }
  // grupa krawędzi między tą samą parą wierzchołków → rozsuwamy łukami
  const lo = A.id < B.id ? A : B, hi = lo === A ? B : A; const grp = P.edges.filter(x => (x.a === lo.id && x.b === hi.id) || (x.a === hi.id && x.b === lo.id)).sort((x, y) => (x.id < y.id ? -1 : 1)); const n = grp.length; const i = grp.indexOf(e);
  let k = n > 1 ? (i - (n - 1) / 2) * 38 : 0; if (A !== lo) k = -k;
  const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; const mx = (A.x + B.x) / 2 + nx * k * 1.4, my = (A.y + B.y) / 2 + ny * k * 1.4;
  const dir1 = k ? [mx - A.x, my - A.y] : [dx, dy], dir2 = k ? [B.x - mx, B.y - my] : [dx, dy]; const l1 = Math.hypot(...dir1) || 1, l2 = Math.hypot(...dir2) || 1;
  const p1 = [A.x + dir1[0] / l1 * r, A.y + dir1[1] / l1 * r], p2 = [B.x - dir2[0] / l2 * (r + (P.directed ? 2 : 0)), B.y - dir2[1] / l2 * (r + (P.directed ? 2 : 0))];
  const d = k ? `M${F(p1[0])} ${F(p1[1])}Q${F(mx)} ${F(my)} ${F(p2[0])} ${F(p2[1])}` : `M${F(p1[0])} ${F(p1[1])}L${F(p2[0])} ${F(p2[1])}`;
  const lbl = k ? [(p1[0] + 2 * mx + p2[0]) / 4, (p1[1] + 2 * my + p2[1]) / 4] : [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  return { d, end: p2, dir: dir2, lbl, k };
};
const arrow = (end, dir, col, w) => { const L = Math.hypot(...dir) || 1, ux = dir[0] / L, uy = dir[1] / L; const s = 9 + w; const bx = end[0] - ux * s, by = end[1] - uy * s; return `<path d="M${F(end[0] + ux * 2)} ${F(end[1] + uy * 2)}L${F(bx - uy * s * 0.5)} ${F(by + ux * s * 0.5)}L${F(bx + uy * s * 0.5)} ${F(by - ux * s * 0.5)}Z" fill="${col}"/>`; };
const lblBox = (x, y, text, S, o = {}) => { const L = String(text).split('\n'); const w = Math.max(...L.map(l => KG.measure(l, 13, true))) + 10, h = L.length * 16 + 4; return `<g class="elbl"${o.id ? ` data-el="${esc(o.id)}"` : ''}><rect x="${F(x - w / 2)}" y="${F(y - h / 2)}" width="${F(w)}" height="${h}" rx="6" fill="${o.bg || S.lblBg}" stroke="${o.stroke || (S.mono ? '#000' : S.dark ? '#334155' : '#e2e8f0')}"/>${L.map((l, i) => `<text x="${F(x)}" y="${F(y - h / 2 + 14 + i * 16)}" font-size="13" font-weight="700" text-anchor="middle" fill="${o.fill || S.ink}" font-family="${esc(KG.MONO)}">${esc(l)}</text>`).join('')}</g>`; };

/** cały graf / automat; o.frame – stan z animacji algorytmu, o.ed – edytor (pola do łapania), o.sel – zaznaczone */
KG.drawAll = (S, o = {}) => {
  const P = KG.P; const fr = o.frame || {}; const fn = fr.n || {}, fe = fr.e || {}, fb = fr.b || {}, fl = fr.l || {}; let edges = '', labels = '', nodes = '';
  for (const e of P.edges) {
    const g = KG.edgeGeom(e); if (!g) continue; const st = fe[e.id]; const sel = o.sel && o.sel.has(e.id);
    let col = S.edge, w = 2.2, dash = '';
    if (EDGE[st]) { if (S.mono) { [w, dash] = [MONO_E[st][0], MONO_E[st][1] || '']; col = '#000'; } else [col, w, dash] = [EDGE[st][0], EDGE[st][1], EDGE[st][2] || '']; }
    edges += `<g class="kg-e${sel ? ' sel' : ''}" data-e="${esc(e.id)}">${o.ed ? `<path d="${g.d}" stroke="transparent" stroke-width="14" fill="none"/>` : ''}${sel ? `<path d="${g.d}" stroke="#a855f7" stroke-width="${w + 6}" opacity=".35" fill="none" stroke-linecap="round"/>` : ''}<path d="${g.d}" stroke="${col}" stroke-width="${w}" fill="none"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linecap="round"/>${P.directed ? arrow(g.end, g.dir, col, Math.min(w, 4)) : ''}</g>`;
    const txt = fl[e.id] != null ? fl[e.id] : KG.wLabel(e); if (txt !== '') labels += lblBox(g.lbl[0], g.lbl[1], KG.isTM() ? String(txt).split(/\s*\|\s*/).join('\n') : txt, S, { id: e.id, fill: st && !S.mono && EDGE[st] ? EDGE[st][0] : undefined, stroke: st && !S.mono && EDGE[st] ? EDGE[st][0] : undefined });
  }
  const r = R();
  for (const nd of P.nodes) {
    const st = fn[nd.id]; let fill = S.node, stroke = S.ink, sw = 2.2;
    if (typeof st === 'number') { fill = S.mono ? '#fff' : PAL[st % PAL.length]; stroke = S.mono ? '#000' : KG.mix(PAL[st % PAL.length], '#000000', 0.3); }
    else if (st && NODE[st]) { if (S.mono) { fill = st === 'cur' || st === 'active' ? '#d4d4d4' : st === 'done' || st === 'accept' ? '#efefef' : '#fff'; sw = st === 'cur' || st === 'active' || st === 'path' ? 4 : 2.6; } else [fill, stroke] = NODE[st]; }
    const sel = o.sel && o.sel.has(nd.id); const x = +nd.x || 0, y = +nd.y || 0;
    let s = `<g class="kg-n${sel ? ' sel' : ''}" data-n="${esc(nd.id)}">`;
    if (sel) s += `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="#a855f7" stroke-width="3" stroke-dasharray="5 4"/>`;
    if (KG.isAuto() && nd.start) s += `<path d="M${x - r - 34} ${y}H${x - r - 3}" stroke="${S.ink}" stroke-width="2.2"/>${arrow([x - r - 1, y], [1, 0], S.ink, 2)}`;
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if (KG.isAuto() && nd.accept) s += `<circle cx="${x}" cy="${y}" r="${r - 5}" fill="none" stroke="${stroke}" stroke-width="1.8"/>`;
    if (typeof st === 'number' && S.mono) s += `<text x="${x}" y="${y + r + 14}" font-size="11" text-anchor="middle" fill="#000">k${st + 1}</text>`;
    const lab = String(nd.label); const fs = lab.length > 4 ? 10.5 : lab.length > 2 ? 12.5 : 15;
    s += `<text x="${x}" y="${y + fs * 0.36}" font-size="${fs}" font-weight="800" text-anchor="middle" fill="${typeof st === 'number' && !S.mono ? '#fff' : S.mono ? '#000' : st && NODE[st] ? '#1e293b' : S.ink}" font-family="${esc(KG.FONT)}">${esc(lab)}</text>`;
    if (fb[nd.id] != null && fb[nd.id] !== '') { const b = String(fb[nd.id]); const bw = Math.max(20, KG.measure(b, 12, true) + 10); s += `<g><rect x="${F(x + r - 8)}" y="${F(y - r - 14)}" width="${F(bw)}" height="20" rx="10" fill="${S.mono ? '#fff' : '#1e293b'}" stroke="${S.mono ? '#000' : '#fff'}" stroke-width="1.5"/><text x="${F(x + r - 8 + bw / 2)}" y="${F(y - r)}" font-size="12" font-weight="800" text-anchor="middle" fill="${S.mono ? '#000' : '#fde047'}" font-family="${esc(KG.MONO)}">${esc(b)}</text></g>`; }
    if (o.ed) s += `<circle class="hit" cx="${x}" cy="${y}" r="${r + 4}" fill="transparent"/>`;
    nodes += s + '</g>';
  }
  return edges + labels + nodes;
};
KG.bounds = (P = KG.P) => {
  const keep = KG.P; KG.P = P; let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; const r = R() + 6;
  for (const n of P.nodes) { x1 = Math.min(x1, n.x - r - (P.mode === 'auto' && n.start ? 40 : 0)); y1 = Math.min(y1, n.y - r - 16); x2 = Math.max(x2, n.x + r + 26); y2 = Math.max(y2, n.y + r + 16); }
  for (const e of P.edges) { const g = KG.edgeGeom(e, P); if (!g) continue; const lw = KG.measure(KG.wLabel(e), 13, true) / 2 + 10; x1 = Math.min(x1, g.lbl[0] - lw); x2 = Math.max(x2, g.lbl[0] + lw); y1 = Math.min(y1, g.lbl[1] - 14); y2 = Math.max(y2, g.lbl[1] + 14); if (g.loop) y1 = Math.min(y1, g.lbl[1] - 16); }
  KG.P = keep; if (!isFinite(x1)) return { x: 0, y: 0, w: 300, h: 200 }; return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
};
KG.svg = (o = {}) => {
  const S = KG.styleOf({ mono: o.mono, export: true }); const b = KG.bounds(); const pad = o.pad ?? 20; const th = o.title ? 34 : 0; const W = Math.ceil(b.w + pad * 2), H = Math.ceil(b.h + pad * 2 + th);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${esc(KG.FONT)}"><rect width="${W}" height="${H}" fill="#ffffff"/>${o.title ? `<text x="${pad}" y="${pad + 6}" font-size="18" font-weight="700" fill="${S.mono ? '#000' : '#1e293b'}">${esc(o.title)}</text>` : ''}<g transform="translate(${F(pad - b.x)},${F(pad - b.y + th)})">${KG.drawAll(S, { frame: o.frame })}</g></svg>`;
};
KG.mix = (hex, w, k) => { const p = h => parseInt(String(h).replace('#', '').padEnd(6, '0').slice(0, 6), 16); const a = p(hex), b = p(w); const c = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };
})();

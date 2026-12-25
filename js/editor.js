/* CappySimGraph · edytor: narzędzia (zaznacz, wierzchołek, krawędź, gumka), przesuwanie, krawędzie przeciąganiem, edycja etykiet w miejscu */
'use strict';
(function () {
const { t, $, clamp, uid, deep } = KG;
const ED = KG.ed = { sel: new Set(), tool: 'select', clip: null };
const view = () => { if (!KG.P.view) KG.P.view = { x: 40, y: 30, z: 1 }; return KG.P.view; };
ED.view = view;
const SR = () => $('#stage').getBoundingClientRect();
ED.toWorld = (cx, cy) => { const r = SR(), v = view(); return { x: (cx - r.left - v.x) / v.z, y: (cy - r.top - v.y) / v.z }; };
ED.toScreen = (x, y) => { const r = SR(), v = view(); return { x: r.left + v.x + x * v.z, y: r.top + v.y + y * v.z }; };
const applyView = () => { const v = view(); const tr = `translate(${v.x},${v.y}) scale(${v.z})`; $('#world').setAttribute('transform', tr); $('#over').setAttribute('transform', tr); const st = $('#stage'); st.style.backgroundSize = `${24 * v.z}px ${24 * v.z}px`; st.style.backgroundPosition = `${v.x}px ${v.y}px`; $('#zoomLbl').textContent = Math.round(v.z * 100) + '%'; };
ED.applyView = applyView;
ED.zoomAt = (z, cx, cy) => { const r = SR(), v = view(); z = clamp(z, 0.25, 4); if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; } const wx = (cx - r.left - v.x) / v.z, wy = (cy - r.top - v.y) / v.z; v.z = z; v.x = cx - r.left - wx * z; v.y = cy - r.top - wy * z; applyView(); KG.app.saveView(); };
ED.fit = () => { const b = KG.bounds(); const r = SR(); if (!r.width) return; const z = clamp(Math.min((r.width - 60) / Math.max(b.w, 120), (r.height - 60) / Math.max(b.h, 120)), 0.3, 1.5); const v = view(); v.z = z; v.x = r.width / 2 - (b.x + b.w / 2) * z; v.y = r.height / 2 - (b.y + b.h / 2) * z; applyView(); KG.app.saveView(); };
ED.setTool = tool => { ED.tool = tool; document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool)); $('#stage').dataset.tool = tool; };

/* ---------- rysowanie ---------- */
KG.render = () => {
  for (const id of [...ED.sel]) if (!KG.node(id) && !KG.edge(id)) ED.sel.delete(id);
  const S = KG.styleOf(); const fr = KG.player && KG.player.frame(); const pick = KG.ui && KG.ui.pickMarks ? KG.ui.pickMarks() : '';
  $('#world').innerHTML = KG.drawAll(S, { ed: true, sel: ED.sel, frame: fr }) + pick; applyView(); KG.ui && KG.ui.afterRender();
};

/* ---------- operacje ---------- */
ED.selNodes = () => [...ED.sel].map(KG.node).filter(Boolean);
ED.selEdges = () => [...ED.sel].map(KG.edge).filter(Boolean);
ED.select = ids => { ED.sel = new Set(ids); KG.render(); };
ED.addNode = (x, y) => { const n = KG.newNode(Math.round(x), Math.round(y)); if (KG.isAuto() && !KG.P.nodes.length) n.start = true; KG.change(() => KG.P.nodes.push(n)); ED.select([n.id]); return n; };
ED.addEdge = (a, b, quiet) => {
  if (KG.isAuto()) { const ex = KG.P.edges.find(e => e.a === a && e.b === b); if (ex) { if (!quiet) ED.editEdge(ex.id); return ex; } }
  else if (a === b && !KG.P.allowLoops) { KG.ui.toast('ℹ️ ' + t('W grafie pętle są wyłączone – włącz je w panelu grafu.', 'Loops are off for graphs – enable them in the graph panel.')); return null; }
  else if (KG.edgeBetween(a, b) && !KG.P.multi) { const ex = KG.edgeBetween(a, b); ED.select([ex.id]); KG.ui.toast('ℹ️ ' + t('Ta krawędź już istnieje.', 'This edge already exists.')); return ex; }
  const e = KG.newEdge(a, b, KG.isAuto() ? { label: KG.isTM() ? '_→_,R' : (KG.au.alphabet()[0] || 'a') } : {}); KG.change(() => KG.P.edges.push(e)); ED.select([e.id]);
  if (!quiet && (KG.isAuto() || KG.P.weighted)) setTimeout(() => ED.editEdge(e.id, true), 20); return e;
};
ED.del = () => { if (!ED.sel.size) return; const ids = new Set(ED.sel); KG.change(() => { KG.P.nodes = KG.P.nodes.filter(n => !ids.has(n.id)); KG.P.edges = KG.P.edges.filter(e => !ids.has(e.id) && !ids.has(e.a) && !ids.has(e.b)); }); ED.select([]); };
ED.copy = cut => { const N = ED.selNodes(); if (!N.length) return; const ids = new Set(N.map(n => n.id)); ED.clip = { nodes: deep(N), edges: deep(KG.P.edges.filter(e => ids.has(e.a) && ids.has(e.b))) }; if (cut) ED.del(); else KG.ui.toast('📋 ' + t('Skopiowano', 'Copied') + ': ' + N.length); };
ED.paste = () => { const c = ED.clip; if (!c) return; const map = new Map(); const N = c.nodes.map(n => { const x = Object.assign(deep(n), { id: uid('n'), x: n.x + 40, y: n.y + 40, start: false }); map.set(n.id, x.id); return x; });
  const E = c.edges.map(e => Object.assign(deep(e), { id: uid('e'), a: map.get(e.a), b: map.get(e.b) })); KG.change(() => { N.forEach(n => { if (KG.P.nodes.some(m => m.label === n.label)) n.label = KG.nextLabel(); KG.P.nodes.push(n); }); KG.P.edges.push(...E); }); ED.clip = { nodes: deep(N), edges: deep(E) }; ED.select(N.map(n => n.id)); };

/* ---------- edycja w miejscu ---------- */
const inline = (x, y, val, cb, w = 120) => {
  const i = document.createElement('input'); i.className = 'ied'; i.value = val; const p = ED.toScreen(x, y); Object.assign(i.style, { left: p.x - w / 2 + 'px', top: p.y - 16 + 'px', width: w + 'px' }); document.body.appendChild(i); i.focus(); i.select();
  let done = false; const fin = ok => { if (done) return; done = true; const v = i.value; i.remove(); if (ok) cb(v); }; i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); }); i.addEventListener('blur', () => fin(true));
};
ED.editNode = id => { const n = KG.node(id); if (!n) return; inline(n.x, n.y, n.label, v => { v = v.trim(); if (!v || v === n.label) return; if (KG.P.nodes.some(m => m !== n && m.label === v)) { KG.ui.toast('⛔ ' + t('Taka nazwa już jest.', 'This name is taken.'), 'err'); return; } KG.change(() => { n.label = v.slice(0, 14); }); }, 110); };
ED.editEdge = (id, fresh) => {
  const e = KG.edge(id); if (!e) return; const g = KG.edgeGeom(e); const auto = KG.isAuto(); if (!auto && !KG.P.weighted) return;
  inline(g.lbl[0], g.lbl[1], auto ? e.label : String(e.w), v => { if (auto) { v = v.trim(); if (!v && !fresh) return; KG.change(() => { e.label = v || 'ε'; }); } else { const w = parseFloat(String(v).replace(',', '.')); if (!isFinite(w)) { KG.ui.toast('⛔ ' + t('Waga musi być liczbą.', 'The weight must be a number.'), 'err'); return; } KG.change(() => { e.w = w; }); } }, KG.isTM() ? 200 : 90);
};

/* ---------- mysz ---------- */
let D = null; let space = false;
const nodeAt = (x, y) => { let best = null, bd = KG.R + 6; for (const n of KG.P.nodes) { const d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = n; } } return best; };
function down(ev) {
  const st = $('#stage'); st.focus({ preventScroll: true }); KG.ui.closeMenus && KG.ui.closeMenus(); const w = ED.toWorld(ev.clientX, ev.clientY);
  if (ev.button === 1 || space) { D = { k: 'pan', sx: ev.clientX, sy: ev.clientY, vx: view().x, vy: view().y }; st.setPointerCapture(ev.pointerId); ev.preventDefault(); return; }
  if (ev.button !== 0) return;
  const ng = ev.target.closest('.kg-n'); const eg = ev.target.closest('.kg-e, .elbl'); const n = ng ? KG.node(ng.dataset.n) : null; const eid = eg ? eg.dataset.e || eg.dataset.el : null;
  if (KG.ui.pick && n) { KG.ui.picked(n.id); return; }
  if (ED.tool === 'del') { if (n) { ED.sel = new Set([n.id]); ED.del(); } else if (eid) { ED.sel = new Set([eid]); ED.del(); } return; }
  if (n && (ED.tool === 'edge' || ev.shiftKey || ev.altKey)) { D = { k: 'edge', from: n, x: w.x, y: w.y }; st.setPointerCapture(ev.pointerId); return; }
  if (n) { if (ev.ctrlKey || ev.metaKey) { ED.sel.has(n.id) ? ED.sel.delete(n.id) : ED.sel.add(n.id); KG.render(); return; } const ch = !ED.sel.has(n.id); if (ch) ED.sel = new Set([n.id]); D = { k: 'move', sx: w.x, sy: w.y, start: ED.selNodes().map(m => [m, m.x, m.y]), moved: false }; st.setPointerCapture(ev.pointerId); if (ch) KG.render(); return; }
  if (eid) { const ch = !(ED.sel.size === 1 && ED.sel.has(eid)); ED.sel = ev.ctrlKey ? new Set([...ED.sel, eid]) : new Set([eid]); if (ch || ev.ctrlKey) KG.render(); return; }
  if (ED.tool === 'node') { ED.addNode(w.x, w.y); return; }
  if (!ev.ctrlKey && !ev.shiftKey) ED.sel.clear(); D = { k: 'rub', x0: w.x, y0: w.y, keep: new Set(ED.sel) }; st.setPointerCapture(ev.pointerId); KG.render();
}
function move(ev) {
  if (!D) return; const w = ED.toWorld(ev.clientX, ev.clientY);
  if (D.k === 'pan') { const v = view(); v.x = D.vx + ev.clientX - D.sx; v.y = D.vy + ev.clientY - D.sy; applyView(); return; }
  if (D.k === 'move') { const dx = w.x - D.sx, dy = w.y - D.sy; if (!D.moved && Math.hypot(dx, dy) < 3) return; if (!D.moved) { D.moved = true; KG.pushHist(); } const snap = !ev.altKey && KG.prefs.snap !== false; D.start.forEach(([m, x, y]) => { m.x = snap ? Math.round((x + dx) / 12) * 12 : Math.round(x + dx); m.y = snap ? Math.round((y + dy) / 12) * 12 : Math.round(y + dy); }); KG.render(); return; }
  if (D.k === 'edge') { const tg = nodeAt(w.x, w.y); D.to = tg; const pt = n => ({ x: +n.x || 0, y: +n.y || 0 }), a = pt(D.from), b = pt(tg || w); $('#over').innerHTML = `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="eprev${tg ? ' ok' : ''}"/>${tg ? `<circle cx="${b.x}" cy="${b.y}" r="${KG.R + 5}" class="ntarget"/>` : `<circle cx="${b.x}" cy="${b.y}" r="${KG.R}" class="nghost"/>`}`; return; }
  if (D.k === 'rub') { const x = Math.min(D.x0, w.x), y = Math.min(D.y0, w.y), W = Math.abs(w.x - D.x0), H = Math.abs(w.y - D.y0); D.r = { x, y, w: W, h: H }; $('#over').innerHTML = `<rect class="rub" x="${x}" y="${y}" width="${W}" height="${H}"/>`; }
}
function up(ev) {
  const d = D; D = null; $('#over').innerHTML = ''; if (!d) return; const w = ED.toWorld(ev.clientX, ev.clientY);
  if (d.k === 'pan') { KG.app.saveView(); return; }
  if (d.k === 'move') { if (d.moved) { KG.render(); KG.dirty(); } return; }
  if (d.k === 'edge') { const tg = nodeAt(w.x, w.y); if (tg) { if (tg === d.from && Math.hypot(w.x - d.x, w.y - d.y) < 4 && !KG.isAuto()) return; ED.addEdge(d.from.id, tg.id); } else if (Math.hypot(w.x - d.x, w.y - d.y) > 40) { const n = KG.newNode(w.x, w.y); const e = KG.newEdge(d.from.id, n.id, KG.isAuto() ? { label: KG.isTM() ? '_→_,R' : (KG.au.alphabet()[0] || 'a') } : {}); KG.change(() => { KG.P.nodes.push(n); KG.P.edges.push(e); }); ED.select([e.id]); if (KG.isAuto() || KG.P.weighted) setTimeout(() => ED.editEdge(e.id, true), 20); } return; }
  if (d.k === 'rub') { if (d.r && (d.r.w > 3 || d.r.h > 3)) { const r = d.r; const S = new Set(d.keep); for (const n of KG.P.nodes) if (n.x >= r.x && n.x <= r.x + r.w && n.y >= r.y && n.y <= r.y + r.h) S.add(n.id); ED.sel = S; } KG.render(); }
}
function dbl(ev) {
  const tg = document.elementFromPoint(ev.clientX, ev.clientY) || ev.target; const ng = tg.closest('.kg-n'); const eg = tg.closest('.kg-e, .elbl');
  if (ng) return ED.editNode(ng.dataset.n); if (eg) return ED.editEdge(eg.dataset.e || eg.dataset.el);
  if (ED.tool === 'select') { const w = ED.toWorld(ev.clientX, ev.clientY); ED.addNode(w.x, w.y); }
}
function wheel(ev) { ev.preventDefault(); if (ev.ctrlKey || ev.metaKey) { ED.zoomAt(view().z * Math.pow(1.0018, -ev.deltaY), ev.clientX, ev.clientY); return; } const v = view(); v.x -= ev.deltaX; v.y -= ev.deltaY; applyView(); clearTimeout(wheel.t); wheel.t = setTimeout(() => KG.app.saveView(), 300); }
function keys(ev) {
  if (document.querySelector('.modal-wrap') || document.querySelector('.ied')) return; const tag = (ev.target.tagName || '').toLowerCase(); if (/input|textarea|select/.test(tag)) return;
  const k = ev.key, K = k.toLowerCase(), ctrl = ev.ctrlKey || ev.metaKey;
  if (ctrl) { if (K === 's') { ev.preventDefault(); KG.app.save(ev.shiftKey); } else if (K === 'o') { ev.preventDefault(); KG.app.open(); } else if (K === 'p') { ev.preventDefault(); KG.ui.printDlg(); } else if (K === 'e') { ev.preventDefault(); KG.ui.exportDlg(); } else if (K === 'z') { ev.preventDefault(); ev.shiftKey ? KG.ui.redo() : KG.ui.undo(); } else if (K === 'y') { ev.preventDefault(); KG.ui.redo(); } else if (K === 'c') { ev.preventDefault(); ED.copy(); } else if (K === 'x') { ev.preventDefault(); ED.copy(true); } else if (K === 'v') { ev.preventDefault(); ED.paste(); } else if (K === 'a') { ev.preventDefault(); ED.select(KG.P.nodes.map(n => n.id)); } else if (K === '0') { ev.preventDefault(); ED.fit(); } return; }
  if (k === ' ' && !ev.repeat) { space = true; $('#stage').classList.add('panning'); ev.preventDefault(); return; }
  if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); ED.del(); }
  else if (k === 'Escape') { const idle = !ED.sel.size && !KG.ui.pick && ED.tool === 'select'; if (KG.ui.pick) KG.ui.picked(null); ED.select([]); ED.setTool('select'); if (idle && document.body.classList.contains('embed') && parent !== window) parent.postMessage({ kapilab: 'close' }, '*'); } // w kursie: Esc bez zaznaczenia zamyka okno laboratorium
  else if (K === 'v') ED.setTool('select'); else if (K === 'n') ED.setTool('node'); else if (K === 'e') ED.setTool('edge'); else if (K === 'd') ED.setTool('del');
  else if (k === 'F2' && ED.sel.size === 1) { const id = [...ED.sel][0]; KG.node(id) ? ED.editNode(id) : ED.editEdge(id); }
  else if (k === 'F1') { ev.preventDefault(); KG.ui.help(); }
  else if (k === 'ArrowRight' && KG.player && KG.player.has()) { ev.preventDefault(); KG.player.step(1); } else if (k === 'ArrowLeft' && KG.player && KG.player.has()) { ev.preventDefault(); KG.player.step(-1); }
  else if (k === '+' || k === '=') ED.zoomAt(view().z * 1.2); else if (k === '-') ED.zoomAt(view().z / 1.2);
}
ED.init = () => {
  const st = $('#stage'); st.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); st.addEventListener('dblclick', dbl); st.addEventListener('wheel', wheel, { passive: false });
  st.addEventListener('contextmenu', ev => { ev.preventDefault(); KG.ui.contextMenu(ev); }); document.addEventListener('keydown', keys); document.addEventListener('keyup', ev => { if (ev.key === ' ') { space = false; $('#stage').classList.remove('panning'); } }); window.addEventListener('resize', applyView); ED.setTool('select');
};
})();

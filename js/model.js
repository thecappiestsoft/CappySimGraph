/* KapiSimGraph · model: graf albo automat (wierzchołki/stany, krawędzie/przejścia), historia zmian */
'use strict';
(function () {
const { t, uid, deep } = KG;
KG.FORMAT = 'KapiSimGraph'; KG.VERSION = 1; KG.EXT = '.KapiSimGraph'; KG.R = 22;
/** mode: 'graph' (graf) albo 'auto' (automat); kind automatu: 'dfa' | 'nfa' | 'tm' */
KG.newProject = (mode = 'graph', kind = 'dfa') => ({ format: KG.FORMAT, version: KG.VERSION, title: mode === 'graph' ? t('Nowy graf', 'New graph') : t('Nowy automat', 'New automaton'), mode, kind, directed: mode === 'auto', weighted: mode === 'graph', labels: 'num', nodes: [], edges: [], words: [], run: {}, view: null });
KG.node = id => KG.P.nodes.find(n => n.id === id) || null;
KG.edge = id => KG.P.edges.find(e => e.id === id) || null;
KG.isAuto = () => KG.P.mode === 'auto';
KG.isTM = () => KG.P.mode === 'auto' && KG.P.kind === 'tm';
/** etykieta nowego wierzchołka: 0, 1, 2… / A, B, C… / q0, q1… */
KG.nextLabel = () => {
  const used = new Set(KG.P.nodes.map(n => n.label));
  if (KG.isAuto()) { for (let i = 0; ; i++) if (!used.has('q' + i)) return 'q' + i; }
  if (KG.P.labels === 'abc') { for (let i = 0; i < 26 * 27; i++) { const s = i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + i % 26); if (!used.has(s)) return s; } }
  for (let i = 0; ; i++) if (!used.has(String(i))) return String(i);
};
KG.newNode = (x, y, o = {}) => Object.assign({ id: uid('n'), x: Math.round(x), y: Math.round(y), label: KG.nextLabel() }, o);
KG.newEdge = (a, b, o = {}) => Object.assign({ id: uid('e'), a, b, w: 1, label: '' }, o);
/** krawędź między a i b (z uwzględnieniem kierunku) */
KG.edgeBetween = (a, b) => KG.P.edges.find(e => (e.a === a && e.b === b) || (!KG.P.directed && e.a === b && e.b === a)) || null;
KG.byLabel = l => KG.P.nodes.find(n => n.label === l) || null;
/** sąsiedzi: [{to, w, e}] – w grafie nieskierowanym w obie strony */
KG.adj = (P = KG.P) => {
  const A = new Map(P.nodes.map(n => [n.id, []]));
  for (const e of P.edges) { if (!A.has(e.a) || !A.has(e.b)) continue; A.get(e.a).push({ to: e.b, w: +e.w || 0, e: e.id }); if (!P.directed && e.a !== e.b) A.get(e.b).push({ to: e.a, w: +e.w || 0, e: e.id }); }
  const lab = id => (P.nodes.find(n => n.id === id) || {}).label || '';
  for (const L of A.values()) L.sort((x, y) => lab(x.to).localeCompare(lab(y.to), 'pl', { numeric: true }));
  return A;
};
/** wierzchołki w kolejności etykiet (0, 1, 2… albo A, B, C…) */
KG.sorted = (P = KG.P) => [...P.nodes].sort((a, b) => a.label.localeCompare(b.label, 'pl', { numeric: true }));
KG.wLabel = e => (KG.isAuto() ? e.label || 'ε' : KG.P.weighted ? String(e.w) : '');

KG.normalize = P => {
  if (!P || P.format !== KG.FORMAT || !Array.isArray(P.nodes)) throw new Error(t('To nie jest plik KapiSimGraph.', 'This is not a KapiSimGraph file.'));
  P = Object.assign(KG.newProject(P.mode || 'graph', P.kind || 'dfa'), P); const ids = new Set();
  P.nodes = P.nodes.filter(n => n && n.id && !ids.has(n.id) && ids.add(n.id)).map(n => Object.assign({ label: '?' }, n, { x: +n.x || 0, y: +n.y || 0 }));
  P.edges = (P.edges || []).filter(e => e && ids.has(e.a) && ids.has(e.b)).map(e => Object.assign({ id: uid('e'), w: 1, label: '' }, e, { w: isFinite(+e.w) ? +e.w : 1 }));
  if (!Array.isArray(P.words)) P.words = []; if (!P.run) P.run = {};
  return P;
};

/* ---------- historia ---------- */
KG.hist = { undo: [], redo: [] };
const snap = () => JSON.stringify(Object.assign({}, KG.P, { view: null }));
KG.pushHist = () => { KG.hist.undo.push(snap()); if (KG.hist.undo.length > 150) KG.hist.undo.shift(); KG.hist.redo = []; };
KG.clearHist = () => { KG.hist.undo = []; KG.hist.redo = []; };
const restore = s => { const v = KG.P.view; KG.P = JSON.parse(s); KG.P.view = v; };
KG.undo = () => { if (!KG.hist.undo.length) return false; KG.hist.redo.push(snap()); restore(KG.hist.undo.pop()); return true; };
KG.redo = () => { if (!KG.hist.redo.length) return false; KG.hist.undo.push(snap()); restore(KG.hist.redo.pop()); return true; };
let lastKey = '', lastAt = 0;
/** każda zmiana: historia, wyczyszczenie animacji algorytmu, rysowanie, autozapis */
KG.change = (fn, o = {}) => { const now = Date.now(); if (!(o.merge && o.merge === lastKey && now - lastAt < 1500)) KG.pushHist(); lastKey = o.merge || ''; lastAt = now; fn(); if (!o.keepRun) KG.player && KG.player.clear(true); KG.render(); KG.dirty(); };
KG.dirty = () => { KG.app && KG.app.autosave(); };
})();

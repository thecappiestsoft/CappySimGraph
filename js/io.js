/* CappySimGraph · eksporty (PNG, SVG, PDF, Word, PowerPoint, DOT, GraphML, JFLAP, lista krawędzi, macierz CSV, Markdown, JSON),
   importy (te same formaty tekstowe) i druk */
'use strict';
(function () {
const { t, esc, xesc, download, safeName, readFileAs } = KG;
const IO = KG.io = {}; const O = () => KG.office; const AU = () => KG.au;

/* ============ tekst: lista krawędzi, macierz ============ */
const one = s => String(s).replace(/[\r\n]+/g, ' ');
const q = s => { s = one(s); return /\s/.test(s) ? '"' + s + '"' : s; };
/** napis w cudzysłowie dla formatu DOT */
const dq = s => '"' + one(s).replace(/\\/g, '\\\\').replace(/"/g, "'") + '"';
/** tekst w Markdown: bez znaczników HTML i bez rozbijania tabeli */
const md = s => one(s).replace(/&(?=#|\w)/g, '&amp;').replace(/</g, '&lt;').replace(/\]\(/g, ']\\(').replace(/\|/g, '\\|');
IO.toEdgeList = (P = KG.P) => { const lab = id => P.nodes.find(n => n.id === id).label; const arr = P.directed ? ' -> ' : ' '; const L = P.edges.map(e => q(lab(e.a)) + arr + q(lab(e.b)) + (P.weighted ? ' ' + e.w : '')); const used = new Set(P.edges.flatMap(e => [e.a, e.b])); P.nodes.filter(n => !used.has(n.id)).forEach(n => L.push(q(n.label))); return L.join('\n'); };
IO.toMatrixText = (sep = '\t') => { const N = KG.sorted(); const ix = new Map(N.map((n, i) => [n.id, i])); const M = N.map(() => N.map(() => 0)); for (const e of KG.P.edges) { const v = KG.P.weighted ? e.w : 1; M[ix.get(e.a)][ix.get(e.b)] = v; if (!KG.P.directed) M[ix.get(e.b)][ix.get(e.a)] = v; } return ['', ...N.map(n => n.label)].join(sep) + '\n' + N.map((n, i) => [n.label, ...M[i]].join(sep)).join('\n'); };
IO.fromText = (txt) => {
  const lines = String(txt).split(/\r?\n/).map(l => l.replace(/#.*$|\/\/.*$/, '').trim()).filter(Boolean); if (!lines.length) throw new Error(t('Pusty tekst.', 'Empty text.'));
  const P = KG.newProject('graph'); P.title = t('Graf z tekstu', 'Graph from text'); const keep = KG.P; KG.P = P; const byL = new Map(); const node = l => { if (!byL.has(l)) { const n = KG.newNode(0, 0, { label: l }); P.nodes.push(n); byL.set(l, n); } return byL.get(l); };
  const isNum = l => l.split(/[\s,;]+/).every(x => /^-?\d+(\.\d+)?$/.test(x));
  const tokens = l => (l.match(/"[^"]*"|\S+/g) || []).map(x => x.replace(/^"|"$/g, ''));
  try {
    if (lines.every(isNum) && lines.length > 1 && lines.every(l => l.split(/[\s,;]+/).length === lines.length)) { // macierz
      const M = lines.map(l => l.split(/[\s,;]+/).map(Number)); const n = M.length; const sym = M.every((r, i) => r.every((v, j) => v === M[j][i])); P.directed = !sym; P.weighted = M.flat().some(v => v !== 0 && v !== 1);
      const N = Array.from({ length: n }, (_, i) => node(String(i))); for (let i = 0; i < n; i++) for (let j = sym ? i : 0; j < n; j++) if (M[i][j]) P.edges.push(KG.newEdge(N[i].id, N[j].id, { w: M[i][j] }));
    } else {
      let anyW = false, anyDir = false;
      for (const l of lines) { const tk = tokens(l.replace(/\s*(->|→)\s*/g, ' -> ').replace(/\s*(--|—)\s*/g, ' ')); const dir = tk.includes('->'); const T = tk.filter(x => x !== '->'); if (dir) anyDir = true; if (T.length === 1) { node(T[0]); continue; } const a = node(T[0]), b = node(T[1]); const w = T[2] != null && isFinite(+T[2].replace(',', '.')) ? +T[2].replace(',', '.') : 1; if (T[2] != null) anyW = true; P.edges.push(KG.newEdge(a.id, b.id, { w })); }
      P.directed = anyDir; P.weighted = anyW;
    }
  } finally { KG.P = keep; }
  KG.P = P; KG.layout(P.nodes.length <= 12 ? 'circle' : 'force', P); KG.P = keep; return P;
};

/** macierz z nagłówkami (eksport CSV): pierwszy wiersz i pierwsza kolumna to nazwy wierzchołków */
IO.fromCSV = txt => {
  const L = txt.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim()); const sep = L[0].includes(';') ? ';' : L[0].includes('\t') ? '\t' : ','; const R = L.map(l => l.split(sep).map(x => x.trim()));
  if (R[0][0] !== '' || R.length < 2) return IO.fromText(txt.replace(new RegExp(sep, 'g'), ' '));
  const names = R[0].slice(1); const M = R.slice(1).map(r => r.slice(1).map(x => +x.replace(',', '.') || 0)); const P = KG.newProject('graph'); P.title = 'CSV'; const keep = KG.P; KG.P = P;
  const N = names.map(l => { const n = KG.newNode(0, 0, { label: l }); P.nodes.push(n); return n; }); const sym = M.every((r, i) => r.every((v, j) => v === (M[j] || [])[i])); P.directed = !sym; P.weighted = M.flat().some(v => v !== 0 && v !== 1);
  for (let i = 0; i < N.length; i++) for (let j = sym ? i : 0; j < N.length; j++) if (M[i] && M[i][j]) P.edges.push(KG.newEdge(N[i].id, N[j].id, { w: M[i][j] }));
  KG.layout(N.length <= 12 ? 'circle' : 'force', P); KG.P = keep; return P;
};

/* ============ DOT (Graphviz), GraphML, JFLAP ============ */
IO.toDOT = (P = KG.P) => { const lab = id => P.nodes.find(n => n.id === id).label; const auto = P.mode === 'auto'; const a = P.directed ? '->' : '--'; let s = `${P.directed ? 'digraph' : 'graph'} ${dq(P.title)} {\n  rankdir=LR;\n  node [shape=circle, fontname="Segoe UI"];\n`;
  if (auto) { const st = P.nodes.find(n => n.start); if (st) s += `  __start [shape=point, label=""];\n  __start -> ${dq(lab(st.id))};\n`; P.nodes.filter(n => n.accept).forEach(n => { s += `  ${dq(n.label)} [shape=doublecircle];\n`; }); }
  P.nodes.forEach(n => { s += `  ${dq(n.label)} [pos="${n.x / 72},${-n.y / 72}!"];\n`; });
  P.edges.forEach(e => { const l = auto ? e.label : P.weighted ? String(e.w) : ''; s += `  ${dq(lab(e.a))} ${a} ${dq(lab(e.b))}${l ? ` [label=${dq(l)}${!auto ? `, weight=${+e.w || 0}` : ''}]` : ''};\n`; });
  return s + '}\n'; };
IO.fromDOT = src => {
  const P = KG.newProject('graph'); const dir = /^\s*(strict\s+)?digraph/m.test(src); P.directed = dir; const m = /graph\s+"?([^"{]*)"?\s*\{/.exec(src); P.title = (m && m[1].trim()) || 'DOT'; const keep = KG.P; KG.P = P; const byL = new Map(); const node = l => { l = l.replace(/^"|"$/g, '').replace(/\\\\/g, '\\'); if (!byL.has(l)) { const n = KG.newNode(0, 0, { label: l }); P.nodes.push(n); byL.set(l, n); } return byL.get(l); };
  const body = src.slice(src.indexOf('{') + 1, src.lastIndexOf('}')).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); let anyW = false;
  for (const st of body.split(/;|\n/).map(s => s.trim()).filter(Boolean)) { if (/^(node|edge|graph|rankdir|size|ratio)\b/.test(st) || /^__start/.test(st) || /^\w+\s*=/.test(st)) continue; const attrs = (/\[(.*)\]/.exec(st) || [0, ''])[1]; const core = st.replace(/\[.*\]/, '').trim(); const parts = core.split(/\s*(?:->|--)\s*/).filter(Boolean);
    const lbl = (/(?:label|weight)\s*=\s*"?([^",\]]+)"?/.exec(attrs) || [])[1];
    if (parts.length >= 2) for (let i = 1; i < parts.length; i++) { const a = node(parts[i - 1]), b = node(parts[i]); const w = lbl != null && isFinite(+lbl) ? +lbl : 1; if (lbl != null && isFinite(+lbl)) anyW = true; P.edges.push(KG.newEdge(a.id, b.id, { w })); } else if (parts.length === 1) node(parts[0]); }
  P.weighted = anyW; KG.layout(P.nodes.length <= 12 ? 'circle' : 'force', P); KG.P = keep; return P;
};
IO.toGraphML = (P = KG.P) => `<?xml version="1.0" encoding="UTF-8"?>\n<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n  <key id="label" for="node" attr.name="label" attr.type="string"/>\n  <key id="x" for="node" attr.name="x" attr.type="double"/>\n  <key id="y" for="node" attr.name="y" attr.type="double"/>\n  <key id="w" for="edge" attr.name="weight" attr.type="double"/>\n  <key id="el" for="edge" attr.name="label" attr.type="string"/>\n  <graph id="G" edgedefault="${P.directed ? 'directed' : 'undirected'}">\n${P.nodes.map(n => `    <node id="${xesc(n.id)}"><data key="label">${xesc(n.label)}</data><data key="x">${xesc(n.x)}</data><data key="y">${xesc(n.y)}</data></node>`).join('\n')}\n${P.edges.map(e => `    <edge source="${xesc(e.a)}" target="${xesc(e.b)}"><data key="w">${xesc(e.w)}</data>${e.label ? `<data key="el">${xesc(e.label)}</data>` : ''}</edge>`).join('\n')}\n  </graph>\n</graphml>\n`;
IO.fromGraphML = src => {
  const d = new DOMParser().parseFromString(src, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error(t('Błędny plik GraphML.', 'Invalid GraphML file.'));
  const keys = Object.create(null); [...d.getElementsByTagName('key')].forEach(k => { keys[k.getAttribute('id')] = (k.getAttribute('attr.name') || '').toLowerCase(); });
  const data = el => { const o = Object.create(null); [...el.children].filter(c => c.tagName.endsWith('data')).forEach(c => { o[keys[c.getAttribute('key')] || c.getAttribute('key')] = c.textContent.trim(); }); return o; };
  const g = d.getElementsByTagName('graph')[0]; const P = KG.newProject('graph'); P.title = 'GraphML'; P.directed = (g && g.getAttribute('edgedefault')) === 'directed'; const keep = KG.P; KG.P = P; const map = new Map(); let pos = true, anyW = false;
  [...d.getElementsByTagName('node')].forEach(el => { const o = data(el); const n = KG.newNode(+o.x || 0, +o.y || 0, { label: o.label || o.name || el.getAttribute('id') }); if (!('x' in o)) pos = false; map.set(el.getAttribute('id'), n); P.nodes.push(n); });
  [...d.getElementsByTagName('edge')].forEach(el => { const a = map.get(el.getAttribute('source')), b = map.get(el.getAttribute('target')); if (!a || !b) return; const o = data(el); const w = isFinite(+o.weight) && o.weight !== undefined ? +o.weight : 1; if (o.weight !== undefined) anyW = true; P.edges.push(KG.newEdge(a.id, b.id, { w, label: o.label || '' })); });
  P.weighted = anyW; if (!pos) KG.layout(P.nodes.length <= 12 ? 'circle' : 'force', P); KG.P = keep; return P;
};
IO.toJFF = (P = KG.P) => {
  const tm = P.kind === 'tm'; const idx = new Map(P.nodes.map((n, i) => [n.id, i])); let s = `<?xml version="1.0" encoding="UTF-8" standalone="no"?><!--Created with CappySimGraph (CappySoft.pl)--><structure>\n\t<type>${tm ? 'turing' : 'fa'}</type>\n\t<automaton>\n`;
  P.nodes.forEach((n, i) => { s += `\t\t<state id="${i}" name="${xesc(n.label)}">\n\t\t\t<x>${xesc(n.x)}</x>\n\t\t\t<y>${xesc(n.y)}</y>\n${n.start ? '\t\t\t<initial/>\n' : ''}${n.accept ? '\t\t\t<final/>\n' : ''}\t\t</state>\n`; });
  P.edges.forEach(e => { if (tm) AU().tmRules(e).forEach(r => { const b = x => (x === '_' ? '' : xesc(x)); s += `\t\t<transition>\n\t\t\t<from>${idx.get(e.a)}</from>\n\t\t\t<to>${idx.get(e.b)}</to>\n\t\t\t<read>${b(r.r)}</read>\n\t\t\t<write>${b(r.w)}</write>\n\t\t\t<move>${r.m < 0 ? 'L' : r.m > 0 ? 'R' : 'S'}</move>\n\t\t</transition>\n`; }); else AU().syms(e).forEach(sym => { s += `\t\t<transition>\n\t\t\t<from>${idx.get(e.a)}</from>\n\t\t\t<to>${idx.get(e.b)}</to>\n\t\t\t<read>${xesc(sym)}</read>\n\t\t</transition>\n`; }); });
  return s + '\t</automaton>\n</structure>\n';
};
IO.fromJFF = src => {
  const d = new DOMParser().parseFromString(src, 'application/xml'); const type = ((d.getElementsByTagName('type')[0] || {}).textContent || 'fa').trim(); if (!['fa', 'turing'].includes(type)) throw new Error(t('Obsługiwane są pliki JFLAP z automatami (fa) i maszynami Turinga.', 'Only JFLAP finite automata (fa) and Turing machines are supported.'));
  const P = KG.newProject('auto', type === 'turing' ? 'tm' : 'dfa'); P.title = 'JFLAP'; const keep = KG.P; KG.P = P; const map = new Map(); const tx = (el, k) => { const x = el.getElementsByTagName(k)[0]; return x ? x.textContent : null; };
  [...d.getElementsByTagName('state')].forEach(el => { const n = KG.newNode(+tx(el, 'x') || 0, +tx(el, 'y') || 0, { label: el.getAttribute('name') || 'q' + el.getAttribute('id'), start: !!el.getElementsByTagName('initial').length, accept: !!el.getElementsByTagName('final').length }); map.set(el.getAttribute('id'), n); P.nodes.push(n); });
  let nondet = false; const seen = new Set();
  [...d.getElementsByTagName('transition')].forEach(el => { const a = map.get(tx(el, 'from')), b = map.get(tx(el, 'to')); if (!a || !b) return; const r = tx(el, 'read') || ''; let lab;
    if (type === 'turing') lab = `${r || '_'}→${tx(el, 'write') || '_'},${(tx(el, 'move') || 'R').trim()}`; else { lab = r || 'ε'; if (!r) nondet = true; const k = a.id + '|' + lab; if (seen.has(k)) nondet = true; seen.add(k); }
    const ex = P.edges.find(e => e.a === a.id && e.b === b.id); if (ex) ex.label += (type === 'turing' ? ' | ' : ',') + lab; else P.edges.push(KG.newEdge(a.id, b.id, { label: lab })); });
  if (type !== 'turing' && (nondet || AU().check(P).det === false)) P.kind = 'nfa'; KG.P = keep; return P;
};

/* ============ raporty ============ */
IO.tableHtml = T => `<table class="t">${T.head ? `<tr>${T.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>` : ''}${T.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
IO.matrix = () => { const N = KG.sorted(); const ix = new Map(N.map((n, i) => [n.id, i])); const M = N.map(() => N.map(() => '0')); for (const e of KG.P.edges) { const v = String(KG.P.weighted ? e.w : 1); M[ix.get(e.a)][ix.get(e.b)] = v; if (!KG.P.directed) M[ix.get(e.b)][ix.get(e.a)] = v; } return { head: ['', ...N.map(n => n.label)], rows: N.map((n, i) => [n.label, ...M[i]]) }; };
IO.tableSVG = (T, o = {}) => { const cw = T.head.map((h, i) => Math.max(36, ...[h, ...T.rows.map(r => r[i])].map(x => KG.measure(String(x ?? ''), 13, true) + 18))); const rh = 24; const W = cw.reduce((a, b) => a + b, 0) + 2, H = (T.rows.length + 1) * rh + 2; let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${esc(KG.FONT)}"><rect width="${W}" height="${H}" fill="#fff"/>`; [T.head, ...T.rows].forEach((r, ri) => { let x = 1; r.forEach((c, ci) => { const head = ri === 0 || ci === 0; s += `<rect x="${x}" y="${1 + ri * rh}" width="${cw[ci]}" height="${rh}" fill="${head && !o.mono ? '#ede9fe' : '#fff'}" stroke="#94a3b8"/><text x="${x + cw[ci] / 2}" y="${1 + ri * rh + 16}" font-size="13" text-anchor="middle" font-weight="${head ? 700 : 400}" fill="#1e293b">${esc(String(c ?? ''))}</text>`; x += cw[ci]; }); }); return s + '</svg>'; };
IO.reportData = () => {
  const P = KG.P; const fr = KG.player.frame(); const meta = KG.player.meta || {}; const B = [];
  if (KG.isAuto()) { const tbl = KG.isTM() ? { head: [t('stan', 'state'), t('czyta', 'reads'), t('pisze', 'writes'), t('ruch', 'move'), t('nowy stan', 'new state')], rows: P.edges.flatMap(e => AU().tmRules(e).map(r => [KG.node(e.a).label, r.r, r.w, r.m < 0 ? 'L' : r.m > 0 ? 'R' : 'S', KG.node(e.b).label])) } : AU().table();
    const words = P.words.map(w => [w.w === '' ? 'ε' : w.w, w.exp == null ? '?' : w.exp ? t('akceptuje', 'accept') : t('odrzuca', 'reject'), AU().accepts(w.w) ? t('akceptuje', 'accepts') : t('odrzuca', 'rejects')]);
    return { kind: 'auto', table: tbl, tableTitle: KG.isTM() ? t('Reguły maszyny Turinga', 'Turing machine rules') : t('Tabela przejść', 'Transition table'), words, alphabet: AU().alphabet(), fr, meta, accepted: KG.isTM() ? [] : AU().words(P, 5, 20) }; }
  const p = KG.props(); return { kind: 'graph', table: IO.matrix(), tableTitle: t('Macierz sąsiedztwa', 'Adjacency matrix'), props: p, edges: IO.toEdgeList(), fr, meta, algo: fr && KG.P.run && KG.algo(KG.P.run.algo) };
};
/** ogranicznik bloku kodu dłuższy niż każdy ciąg ` w treści */
const fence = s => '`'.repeat(Math.max(3, ...(String(s).match(/`+/g) || []).map(x => x.length + 1)));
IO.toMarkdown = () => { const R = IO.reportData(); const P = KG.P; let s = `# ${md(P.title)}\n\n`; const mdT = T => `| ${T.head.map(md).join(' | ')} |\n|${T.head.map(() => ':-:').join('|')}|\n` + T.rows.map(r => `| ${r.map(md).join(' | ')} |`).join('\n') + '\n';
  if (R.kind === 'graph') { s += `${t('Graf', 'Graph')} ${P.directed ? t('skierowany', 'directed') : t('nieskierowany', 'undirected')}${P.weighted ? ', ' + t('ważony', 'weighted') : ''}: n = ${R.props.n}, m = ${R.props.m}.\n\n## ${R.tableTitle}\n\n${mdT(R.table)}\n## ${t('Lista krawędzi', 'Edge list')}\n\n${fence(R.edges)}\n${R.edges}\n${fence(R.edges)}\n`; if (R.meta && R.meta.result) s += `\n## ${t('Wynik algorytmu', 'Algorithm result')}${R.algo ? ': ' + R.algo.name() : ''}\n\n${md(R.meta.result)}\n`; }
  else { s += `Σ = {${md(R.alphabet.join(', '))}}\n\n## ${R.tableTitle}\n\n${mdT(R.table)}`; if (R.words.length) s += `\n## ${t('Testy słów', 'Word tests')}\n\n${mdT({ head: [t('słowo', 'word'), t('oczekiwane', 'expected'), t('wynik', 'result')], rows: R.words })}`; if (R.accepted.length) s += `\n${t('Przykładowe akceptowane słowa', 'Sample accepted words')}: ${md(R.accepted.join(', '))}\n`; }
  return s + `\n---\nKapiSimGraph · © 2026 CappySoft.pl\n`; };
const png = async (svg, scale = 2) => { const c = await O().svgToCanvas(svg, scale); return { png: await O().pngBytes(c), w: c.width / scale, h: c.height / scale }; };
IO.toDocx = async (o = {}) => { const R = IO.reportData(); const P = KG.P; const B = [{ k: 'h1', text: P.title }, { k: 'p', text: `CappySimGraph · ${new Date().toLocaleDateString(KG.lang === 'en' ? 'en-GB' : 'pl-PL')}` }];
  const im = await png(KG.svg({ mono: o.mono, frame: R.fr })); B.push({ k: 'img', png: im.png, w: im.w, h: im.h }); if (R.fr && R.fr.msg) B.push({ k: 'note', text: R.fr.msg });
  if (R.kind === 'graph') { B.push({ k: 'p', text: `${P.directed ? t('Graf skierowany', 'Directed graph') : t('Graf nieskierowany', 'Undirected graph')}${P.weighted ? ', ' + t('ważony', 'weighted') : ''}: n = ${R.props.n}, m = ${R.props.m}, ${R.props.connected ? t('spójny', 'connected') : t('niespójny', 'disconnected')}${R.props.tree ? ', ' + t('drzewo', 'tree') : ''}${R.props.bip ? ', ' + t('dwudzielny', 'bipartite') : ''}.` }); if (R.table.rows.length <= 16) { B.push({ k: 'h2', text: R.tableTitle }); B.push({ k: 'table', rows: [R.table.head, ...R.table.rows].map(r => r.map(String)), head: true }); } if (R.meta && R.meta.result) { B.push({ k: 'h2', text: t('Wynik algorytmu', 'Algorithm result') + (R.algo ? ': ' + R.algo.name() : '') }); B.push({ k: 'p', text: R.meta.result }); if (R.algo) R.algo.code().forEach(l => B.push({ k: 'li', text: l.trim() })); } }
  else { B.push({ k: 'p', text: 'Σ = {' + R.alphabet.join(', ') + '}' }); B.push({ k: 'h2', text: R.tableTitle }); B.push({ k: 'table', rows: [R.table.head, ...R.table.rows].map(r => r.map(String)), head: true }); if (R.words.length) { B.push({ k: 'h2', text: t('Testy słów', 'Word tests') }); B.push({ k: 'table', rows: [[t('słowo', 'word'), t('oczekiwane', 'expected'), t('wynik', 'result')], ...R.words], head: true }); } if (R.accepted.length) B.push({ k: 'p', text: t('Przykładowe akceptowane słowa: ', 'Sample accepted words: ') + R.accepted.join(', ') }); }
  return O().docx(P.title, B); };
IO.toPptx = async (o = {}) => { const R = IO.reportData(); const im = await png(KG.svg({ mono: o.mono, frame: R.fr })); const S = [{ title: KG.P.title, color: '#7c3aed', image: { png: im.png, w: im.w, h: im.h }, bullets: R.kind === 'graph' ? [`n = ${R.props.n}, m = ${R.props.m}`, R.props.connected ? t('spójny', 'connected') : t('niespójny', 'disconnected'), ...(R.meta && R.meta.result ? [R.meta.result] : [])] : ['Σ = {' + R.alphabet.join(', ') + '}', ...(R.fr && R.fr.msg ? [R.fr.msg] : [])] }];
  if (R.table.rows.length <= 14) { const ti = await png(IO.tableSVG(R.table, o)); S.push({ title: R.tableTitle, color: '#16a34a', image: { png: ti.png, w: ti.w, h: ti.h } }); } return O().pptx(KG.P.title, S); };

/* ============ lista formatów ============ */
IO.groups = () => ({ proj: t('Projekt', 'Project'), img: t('Obrazy', 'Images'), doc: t('Dokumenty', 'Documents'), data: t('Inne programy i dane', 'Other apps & data') });
IO.formats = () => {
  const nm = safeName(KG.P.title); const so = o => ({ mono: o.mono, title: o.title ? KG.P.title : '', frame: o.frame && KG.player.frame() }); const auto = KG.isAuto();
  const L = [
    { id: 'ksg', grp: 'proj', icon: '🦫', name: t('Projekt CappySimGraph', 'CappySimGraph project'), ext: KG.EXT, run: () => KG.app.save() },
    { id: 'png', grp: 'img', icon: '🖼️', name: 'PNG', ext: '.png', opts: ['scale', 'title', 'mono'], run: async o => download(`${nm}.png`, await O().blob(await O().svgToCanvas(KG.svg(so(o)), o.scale || 2), 'image/png')) },
    { id: 'svg', grp: 'img', icon: '✒️', name: t('SVG (wektor)', 'SVG (vector)'), ext: '.svg', opts: ['title', 'mono'], run: o => download(`${nm}.svg`, KG.svg(so(o)), 'image/svg+xml') },
    { id: 'pdf', grp: 'doc', icon: '📕', name: 'PDF', ext: '.pdf', opts: ['title', 'mono'], run: async o => { const R = IO.reportData(); const cs = [await O().svgToCanvas(KG.svg(so(o)), 2)]; if (R.table.rows.length) cs.push(await O().svgToCanvas(IO.tableSVG(R.table, o), 2)); download(`${nm}.pdf`, await O().pdf(cs, { title: KG.P.title })); } },
    { id: 'docx', grp: 'doc', icon: '📘', name: t('Word – sprawozdanie', 'Word – report'), ext: '.docx', opts: ['mono'], run: async o => download(`${nm}.docx`, await IO.toDocx(o)) },
    { id: 'pptx', grp: 'doc', icon: '📙', name: 'PowerPoint', ext: '.pptx', opts: ['mono'], run: async o => download(`${nm}.pptx`, await IO.toPptx(o)) },
    { id: 'md', grp: 'doc', icon: '📝', name: 'Markdown', ext: '.md', text: IO.toMarkdown, run: () => download(`${nm}.md`, IO.toMarkdown(), 'text/markdown') },
    { id: 'dot', grp: 'data', icon: '🔷', name: 'Graphviz DOT', ext: '.dot', text: IO.toDOT, run: () => download(`${nm}.dot`, IO.toDOT(), 'text/vnd.graphviz') },
  ];
  if (auto) L.push({ id: 'jff', grp: 'data', icon: '🤖', name: 'JFLAP', ext: '.jff', text: IO.toJFF, run: () => download(`${nm}.jff`, IO.toJFF(), 'application/xml') });
  else L.push({ id: 'graphml', grp: 'data', icon: '🔶', name: 'GraphML', ext: '.graphml', text: IO.toGraphML, run: () => download(`${nm}.graphml`, IO.toGraphML(), 'application/xml') }, { id: 'txt', grp: 'data', icon: '🧾', name: t('Lista krawędzi', 'Edge list'), ext: '.txt', text: IO.toEdgeList, run: () => download(`${nm}.txt`, IO.toEdgeList(), 'text/plain') }, { id: 'csv', grp: 'data', icon: '📗', name: t('Macierz sąsiedztwa (CSV)', 'Adjacency matrix (CSV)'), ext: '.csv', text: () => IO.toMatrixText(';'), run: () => download(`${nm}.csv`, '\ufeff' + IO.toMatrixText(';'), 'text/csv') });
  return L;
};

/* ============ otwieranie ============ */
IO.accept = [KG.EXT, '.cappysimgraph', '.KapiSimGraph', '.kapisimgraph', '.json', '.txt', '.dot', '.gv', '.graphml', '.jff', '.csv'].join(',');
IO.openFile = async file => {
  const n = (file.name || '').toLowerCase();
  try { const txt = await readFileAs(file, 'text'); let P;
    if (/\.(dot|gv)$/.test(n)) P = IO.fromDOT(txt); else if (/\.graphml$/.test(n)) P = IO.fromGraphML(txt); else if (/\.jff$/.test(n)) P = IO.fromJFF(txt); else if (/\.csv$/.test(n)) P = IO.fromCSV(txt); else if (/\.txt$/.test(n)) P = IO.fromText(txt); else return KG.app.loadProject(JSON.parse(txt), file.name);
    if (!P.title || ['DOT', 'GraphML', 'JFLAP'].includes(P.title)) P.title = file.name.replace(/\.[^.]+$/, ''); KG.app.loadProject(P); setTimeout(() => KG.ed.fit(), 20); KG.ui.toast('📥 ' + t('Zaimportowano', 'Imported') + ': ' + file.name);
  } catch (e) { console.error(e); KG.ui.toast('⛔ ' + (e.message || e), 'err'); }
};

/* ============ druk ============ */
IO.print = (o = {}) => { const R = IO.reportData(); const svgs = [KG.svg({ mono: o.mono, frame: o.frame && R.fr })]; const titles = [KG.P.title + (o.frame && R.fr && R.fr.msg ? ' — ' + R.fr.msg : '')]; if (o.table && R.table.rows.length) { svgs.push(IO.tableSVG(R.table, o)); titles.push(R.tableTitle); } O().print(KG.P.title, svgs, { paper: o.paper, orient: o.orient, title: o.title, titles }); };
})();

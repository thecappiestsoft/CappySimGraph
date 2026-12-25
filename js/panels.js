/* CappySimGraph · panel dolny: algorytm (pseudokod, struktury danych, odtwarzacz), reprezentacje, właściwości;
   dla automatów: symulacja słowa, testy słów, przekształcenia, tabela przejść */
'use strict';
(function () {
const { t, esc, $, $$ } = KG; const UI = KG.ui; const PL = () => KG.player; const AU = () => KG.au;
let tab = null;
const TABS = () => (KG.isAuto() ? [['sim', '▶ ' + t('Symulacja słowa', 'Run a word')], ['tests', '🧪 ' + t('Testy słów', 'Word tests')], ['trans', '🔄 ' + t('Przekształcenia', 'Conversions')], ['table', '📋 ' + t('Tabela przejść', 'Transition table')]] : [['algo', '▶ ' + t('Algorytm krok po kroku', 'Algorithm step by step')], ['repr', '🔢 ' + t('Macierz i listy', 'Matrix & lists')], ['props', '📊 ' + t('Właściwości', 'Properties')]]);
UI.bottom = (k, toggle) => { const box = $('#bottom'); if (toggle && k === tab && !box.classList.contains('closed')) { box.classList.add('closed'); tab = null; } else { tab = k; box.classList.remove('closed'); } KG.prefs['tab_' + KG.P.mode] = tab; KG.savePrefs(); UI.renderBottom(); setTimeout(() => KG.ed.applyView(), 0); };
let bT = 0; UI.renderBottomSoon = () => { clearTimeout(bT); bT = setTimeout(UI.renderBottom, 30); };
UI.renderBottom = () => {
  const T = TABS(); if (tab && !T.some(x => x[0] === tab)) tab = null; if (tab === null && !$('#bottom').classList.contains('closed')) tab = KG.prefs['tab_' + KG.P.mode] || T[0][0];
  $('#btTabs').innerHTML = T.map(([k, l]) => `<button class="bt-tab${k === tab ? ' on' : ''}" data-bt="${k}">${esc(l)}</button>`).join('');
  const box = $('#bottomBody'); if (!tab) return; const act = document.activeElement; const keep = act && box.contains(act) && act.dataset.k ? [act.dataset.k, act.selectionStart] : null; const sc = box.scrollTop;
  box.innerHTML = ({ algo: algoPanel, repr: reprPanel, props: propsPanel, sim: simPanel, tests: testsPanel, trans: transPanel, table: tablePanel }[tab] || (() => ''))();
  box.scrollTop = sc; if (keep) { const i = box.querySelector(`[data-k="${keep[0]}"]`); if (i) { i.focus(); try { i.setSelectionRange(keep[1], keep[1]); } catch (e) { } } }
  const cl = box.querySelector('.pc .cur'); if (cl) cl.scrollIntoView({ block: 'nearest' });
};

/* ---------- wybór startu / celu na rysunku ---------- */
UI.pick = null;
UI.picked = id => { const k = UI.pick; UI.pick = null; $('#stage').classList.remove('picking'); if (id && k) UI.setRun(k, id); else KG.render(); };
UI.pickMarks = () => {
  if (KG.isAuto() || tab !== 'algo') return ''; const r = KG.P.run || {}; let s = '';
  const mk = (id, txt, col) => { const n = KG.node(id); if (!n) return ''; const x = +n.x || 0, y = +n.y || 0; return `<g pointer-events="none"><rect x="${x - 16}" y="${y + KG.R + 4}" width="32" height="16" rx="8" fill="${col}"/><text x="${x}" y="${y + KG.R + 16}" font-size="11" font-weight="800" text-anchor="middle" fill="#fff">${txt}</text></g>`; };
  return mk(r.src, 'START', '#7c3aed') + mk(r.dst, t('CEL', 'GOAL'), '#dc2626');
};

/* ---------- algorytm ---------- */
const ctrl = () => { const p = PL(); const has = p.has(); return `<div class="pl-ctrl"><button class="btn sm" data-pl="first" ${has ? '' : 'disabled'} title="${t('Na początek', 'To start')}">⏮</button><button class="btn sm" data-pl="prev" ${has ? '' : 'disabled'} title="←">⏪</button><button class="btn sm pri" data-pl="play">${p.playing ? '⏸' : '▶'}</button><button class="btn sm" data-pl="next" ${has ? '' : 'disabled'} title="→">⏩</button><button class="btn sm" data-pl="last" ${has ? '' : 'disabled'} title="${t('Na koniec', 'To end')}">⏭</button><input type="range" min="1" max="10" value="${esc(p.speed())}" data-pl="speed" title="${t('Szybkość', 'Speed')}"><span class="pl-n">${has ? `${p.i + 1}/${p.frames.length}` : ''}</span>${has ? `<button class="btn xs ghost" data-pl="stop" title="${t('Zakończ animację', 'Stop animation')}">✕</button>` : ''}</div>`; };
const dsHtml = ds => (ds || []).map(d => d.mat ? `<div class="ds"><div class="ds-h">${esc(d.t)}</div><table class="mx"><tr><th></th>${d.mat.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${d.mat.rows.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map(c => `<td class="${c.hl ? 'hl' : ''}${c.k ? ' k' : ''}">${esc(c.v)}</td>`).join('')}</tr>`).join('')}</table></div>` : d.table ? `<div class="ds"><div class="ds-h">${esc(d.t)}</div><table class="dt"><tr>${d.table.map(r => `<th>${esc(r[0])}</th>`).join('')}</tr><tr>${d.table.map(r => `<td>${esc(r[1])}</td>`).join('')}</tr></table></div>` : `<div class="ds"><div class="ds-h">${esc(d.t)}</div><div class="ds-v">${d.v.length ? d.v.map(x => `<span>${esc(x)}</span>`).join('') : '<i>∅</i>'}</div></div>`).join('');
function algoPanel() {
  const r = KG.P.run || {}; const a = KG.algo(r.algo || 'bfs') || KG.ALGOS[0]; const opts = KG.sorted().map(n => `<option value="${esc(n.id)}">${esc(n.label)}</option>`).join(''); const fr = PL().frame(); const code = a.code();
  const sel = (k, need) => need ? `<div class="pickr"><span>${k === 'src' ? '🟣 ' + t('start', 'start') : '🏁 ' + t('cel', 'goal')}${need === 2 ? ' <small>(' + t('opcj.', 'opt.') + ')</small>' : ''}</span><select data-run="${k}"><option value="">–</option>${opts}</select><button class="btn xs${UI.pick === k ? ' on' : ''}" data-pick="${k}" title="${t('Kliknij wierzchołek na rysunku', 'Click a vertex on the drawing')}">🎯</button></div>` : '';
  const prob = KG.algoProblem(a, KG.P, r);
  let h = `<div class="algo"><div class="al-l"><select class="al-sel" data-run="algo">${KG.ALGO_GROUPS().map(([g, gl]) => `<optgroup label="${esc(gl)}">${KG.ALGOS.filter(x => x.grp === g).map(x => `<option value="${x.id}"${x.id === a.id ? ' selected' : ''}>${esc(x.name())}</option>`).join('')}</optgroup>`).join('')}</select><p class="al-info">${esc(a.info())}</p>${sel('src', a.needs.src)}${sel('dst', a.needs.dst)}${prob ? `<div class="iss warn sm">${esc(prob)}</div>` : ''}<button class="btn pri wide" data-pl="run" ${prob ? 'disabled' : ''}>▶ ${PL().has() ? t('Od nowa', 'Restart') : t('Uruchom', 'Run')}</button>${ctrl()}</div>
<div class="al-m"><div class="msg${fr ? '' : ' empty'}">${fr ? esc(fr.msg || '') : t('Wybierz algorytm i kliknij ▶ Uruchom.', 'Choose an algorithm and click ▶ Run.')}</div><pre class="pc">${code.map((l, i) => `<span class="${fr && fr.line === i ? 'cur' : ''}">${esc(l)}</span>`).join('')}</pre></div>
<div class="al-r">${fr ? dsHtml(fr.ds) : `<p class="hint">${t('Tu pojawią się kolejka, stos albo tablica odległości.', 'The queue, stack or distance table will appear here.')}</p>`}${PL().done() && PL().meta && PL().meta.result ? `<div class="res">🏁 ${esc(PL().meta.result)}</div>` : ''}<div class="legend">${[['cur', t('przetwarzany', 'processing')], ['queue', t('w kolejce', 'queued')], ['done', t('gotowy', 'done')], ['path', t('droga', 'path')]].map(([k, l]) => `<span><i class="lg-${k}"></i>${l}</span>`).join('')}</div></div></div>`;
  setTimeout(() => { const b = $('#bottomBody'); if (!b) return; ['src', 'dst'].forEach(k => { const s = b.querySelector(`[data-run="${k}"]`); if (s) s.value = r[k] || ''; }); }, 0);
  return h;
}
UI.runAlgo = () => { const r = KG.P.run || {}; const a = KG.algo(r.algo || 'bfs'); const prob = KG.algoProblem(a, KG.P, r); if (prob) { UI.toast('ℹ️ ' + prob); return; } try { const res = a.run(KG.P, { src: r.src, dst: r.dst }); PL().load(res.frames, { kind: 'algo', result: res.result }); PL().play(); } catch (e) { console.error(e); UI.toast('⛔ ' + e.message, 'err'); } };

/* ---------- reprezentacje i właściwości grafu ---------- */
function reprPanel() {
  const P = KG.P; const N = KG.sorted(); const ix = new Map(N.map((n, i) => [n.id, i])); const M = N.map(() => N.map(() => 0));
  for (const e of P.edges) { const v = P.weighted ? e.w : 1; M[ix.get(e.a)][ix.get(e.b)] = P.weighted ? v : M[ix.get(e.a)][ix.get(e.b)] + 1; if (!P.directed) M[ix.get(e.b)][ix.get(e.a)] = P.weighted ? v : (e.a === e.b ? M[ix.get(e.b)][ix.get(e.a)] : M[ix.get(e.b)][ix.get(e.a)] + 1); }
  const A = KG.adj();
  return `<div class="repr"><div class="ds"><div class="ds-h">${t('Macierz sąsiedztwa', 'Adjacency matrix')}${P.weighted ? ' (' + t('wagi', 'weights') + ')' : ''}</div>${N.length ? `<table class="mx">${'<tr><th></th>' + N.map(n => `<th>${esc(n.label)}</th>`).join('') + '</tr>'}${N.map((n, i) => `<tr><th>${esc(n.label)}</th>${M[i].map(v => `<td class="${v ? 'nz' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('')}</table>` : '<i>∅</i>'}</div>
<div class="ds"><div class="ds-h">${t('Listy sąsiedztwa', 'Adjacency lists')}</div><div class="alist">${N.map(n => `<div><b>${esc(n.label)}</b> → ${A.get(n.id).map(x => esc(KG.node(x.to).label) + (P.weighted ? `<sub>${esc(x.w)}</sub>` : '')).join(', ') || '∅'}</div>`).join('')}</div></div>
<div class="ds"><div class="ds-h">${t('Lista krawędzi', 'Edge list')}</div><pre class="elist">${esc(KG.io.toEdgeList())}</pre><button class="btn xs" data-act="text">📝 ${t('Edytuj jako tekst', 'Edit as text')}</button> <button class="btn xs" data-act="copym">📋 ${t('Kopiuj macierz', 'Copy matrix')}</button></div></div>`;
}
KG.props = (P = KG.P) => {
  const N = P.nodes, n = N.length, m = P.edges.length; const und = KG.adj(Object.assign({}, P, { directed: false })); const deg = new Map(N.map(v => [v.id, 0])); P.edges.forEach(e => { deg.set(e.a, deg.get(e.a) + 1); deg.set(e.b, deg.get(e.b) + 1); });
  const seen = new Set(); let comps = 0; for (const v of N) if (!seen.has(v.id)) { comps++; const Q = [v.id]; seen.add(v.id); while (Q.length) { const x = Q.shift(); for (const { to } of und.get(x)) if (!seen.has(to)) { seen.add(to); Q.push(to); } } }
  let cyc = false; if (P.directed) { const st = new Map(); const A = KG.adj(P); const dfs = u => { st.set(u, 1); for (const { to } of A.get(u)) { if (st.get(to) === 1) return true; if (!st.has(to) && dfs(to)) return true; } st.set(u, 2); return false; }; for (const v of N) if (!st.has(v.id) && dfs(v.id)) { cyc = true; break; } } else cyc = m - n + comps > 0 || P.edges.some(e => e.a === e.b);
  const col = new Map(); let bip = true; for (const v of N) { if (col.has(v.id)) continue; col.set(v.id, 0); const Q = [v.id]; while (Q.length && bip) { const x = Q.shift(); for (const { to } of und.get(x)) { if (!col.has(to)) { col.set(to, 1 - col.get(x)); Q.push(to); } else if (col.get(to) === col.get(x)) bip = false; } } }
  const ds = N.map(v => deg.get(v.id)).sort((a, b) => b - a); const odd = ds.filter(d => d % 2).length; const simple = !P.edges.some(e => e.a === e.b) && new Set(P.edges.map(e => [e.a, e.b].sort().join('|'))).size === m;
  return { n, m, comps, connected: comps <= 1 && n > 0, cyc, tree: !P.directed && comps === 1 && m === n - 1, bip, complete: simple && !P.directed && m === n * (n - 1) / 2, regular: n > 0 && ds[0] === ds[ds.length - 1], ds, odd, euler: comps <= 1 && (odd === 0 ? 'cycle' : odd === 2 ? 'path' : ''), density: n > 1 ? Math.round(m / (P.directed ? n * (n - 1) : n * (n - 1) / 2) * 100) / 100 : 0 };
};
function propsPanel() {
  const p = KG.props(); const P = KG.P; const yes = (b, y, nn) => `<span class="${b ? 'yes' : 'no'}">${b ? '✔ ' + y : '✘ ' + nn}</span>`;
  const rows = [[t('Wierzchołki (n)', 'Vertices (n)'), p.n], [t('Krawędzie (m)', 'Edges (m)'), p.m], [t('Stopnie (malejąco)', 'Degrees (descending)'), p.ds.join(', ') || '–'], [t('Suma stopni', 'Sum of degrees'), `${p.ds.reduce((a, b) => a + b, 0)} = 2·m`], [t('Gęstość', 'Density'), p.density], [t('Spójność', 'Connectivity'), yes(p.connected, t('spójny', 'connected'), t(`niespójny (${p.comps} składowe)`, `disconnected (${p.comps} components)`))], [t('Cykle', 'Cycles'), yes(!p.cyc, P.directed ? t('acykliczny (DAG)', 'acyclic (DAG)') : t('bez cykli', 'acyclic'), t('ma cykl', 'has a cycle'))], [t('Drzewo', 'Tree'), yes(p.tree, t('tak – n − 1 krawędzi i spójny', 'yes – n − 1 edges and connected'), t('nie', 'no'))], [t('Dwudzielny', 'Bipartite'), yes(p.bip, t('tak', 'yes'), t('nie (cykl nieparzysty)', 'no (odd cycle)'))], [t('Pełny', 'Complete'), yes(p.complete, t('tak', 'yes'), t('nie', 'no'))], [t('Regularny', 'Regular'), yes(p.regular, t(`tak, stopień ${p.ds[0]}`, `yes, degree ${p.ds[0]}`), t('nie', 'no'))]];
  if (!P.directed) rows.push([t('Euler', 'Euler'), p.euler === 'cycle' ? `<span class="yes">✔ ${t('ma cykl Eulera', 'has an Euler cycle')}</span>` : p.euler === 'path' ? `<span class="yes">✔ ${t('ma drogę Eulera (2 wierzch. nieparzyste)', 'has an Euler path (2 odd vertices)')}</span>` : `<span class="no">✘ ${t(`brak (${p.odd} wierzch. nieparzystych)`, `none (${p.odd} odd vertices)`)}</span>`]);
  return `<table class="props">${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${typeof v === 'string' && v.startsWith('<') ? v : esc(String(v))}</td></tr>`).join('')}</table>`;
}

/* ---------- automat: symulacja słowa ---------- */
UI.simWord = () => KG.prefs.simWord ?? (KG.P.words[0] ? KG.P.words[0].w : '');
UI.prepSim = (word) => {
  const P = KG.P; KG.prefs.simWord = word; KG.savePrefs(); const lab = id => (KG.node(id) || {}).label;
  if (KG.isTM()) { const r = AU().tm(word); if (r.err) { UI.toast('⛔ ' + r.err, 'err'); return; } const F = r.steps.map((s, i) => { const last = i === r.steps.length - 1; const n = { [s.q]: last ? (r.acc ? 'accept' : 'reject') : 'active' }; const e = s.rule ? { [s.rule.e]: 'used' } : {}; return { n, e, b: {}, l: {}, tm: { tape: s.tape, head: s.head, q: lab(s.q), rule: s.rule }, msg: last ? (r.acc ? t('✔ AKCEPTUJE – maszyna zatrzymała się w stanie akceptującym.', '✔ ACCEPTS – halted in an accepting state.') : t('✘ ODRZUCA. ', '✘ REJECTS. ') + r.reason) + (r.out !== undefined ? ' ' + t('Taśma: ', 'Tape: ') + (r.out || '∅') : '') : s.rule ? t(`Czyta ${s.rule.r}, pisze ${s.rule.w}, ${s.rule.m < 0 ? 'w lewo' : s.rule.m > 0 ? 'w prawo' : 'stoi'} → ${lab(s.q)}`, `Reads ${s.rule.r}, writes ${s.rule.w}, ${s.rule.m < 0 ? 'left' : s.rule.m > 0 ? 'right' : 'stay'} → ${lab(s.q)}`) : t('Start – głowica na pierwszym symbolu.', 'Start – the head on the first symbol.') }; }); PL().load(F, { kind: 'tm', acc: r.acc, result: r.reason }); return; }
  const r = AU().run(word); if (r.err) { UI.toast('⛔ ' + r.err, 'err'); return; }
  const F = r.steps.map((s, i) => { const last = i === r.steps.length - 1; const dead = !s.set.length; const n = {}; s.set.forEach(id => { n[id] = last ? (r.acc ? (KG.node(id).accept ? 'accept' : 'active') : 'reject') : 'active'; }); const e = {}; s.used.forEach(id => { e[id] = 'used'; });
    const states = s.set.map(lab).join(', ');
    const msg = i === 0 ? t(`Start: stan ${states}${s.used.length ? ' (z przejściami ε)' : ''}.`, `Start: state ${states}${s.used.length ? ' (with ε-moves)' : ''}.`) : dead ? t(`Symbol „${s.sym}”: brak przejścia – automat utknął.`, `Symbol “${s.sym}”: no transition – the automaton is stuck.`) : t(`Symbol „${s.sym}” → ${s.set.length > 1 ? 'stany' : 'stan'} ${states}.`, `Symbol “${s.sym}” → state${s.set.length > 1 ? 's' : ''} ${states}.`);
    return { n, e, b: {}, l: {}, fa: { pos: s.i, toks: r.toks, set: s.set.map(lab) }, msg: last ? msg + ' ' + (r.acc ? t('✔ Słowo AKCEPTOWANE.', '✔ Word ACCEPTED.') : t('✘ Słowo ODRZUCONE.', '✘ Word REJECTED.')) : msg }; });
  PL().load(F, { kind: 'fa', acc: r.acc });
};
function simPanel() {
  const fr = PL().frame(); const m = PL().meta || {}; const w = UI.simWord(); let vis = '';
  if (fr && fr.fa) { const { toks, pos } = fr.fa; vis = `<div class="word">${toks.length ? toks.map((c, i) => `<span class="${i < pos ? 'rd' : ''}${i === pos ? ' nx' : ''}">${esc(c)}</span>`).join('') : '<i>ε (' + t('słowo puste', 'empty word') + ')</i>'}${pos >= toks.length ? '<span class="end">⊣</span>' : ''}</div>`; }
  if (fr && fr.tm) { const { tape, head } = fr.tm; const keys = [...tape.keys(), head]; const a = Math.min(...keys) - 2, b = Math.max(...keys) + 2; let cells = ''; for (let i = a; i <= b; i++) cells += `<span class="${i === head ? 'hd' : ''}">${esc(tape.get(i) ?? '_')}</span>`; vis = `<div class="tape">${cells}</div><div class="tm-q">${t('stan', 'state')}: <b>${esc(fr.tm.q)}</b> · ${t('krok', 'step')} ${PL().i}</div>`; }
  const verdict = PL().done() ? `<div class="verdict ${m.acc ? 'ok' : 'bad'}">${m.acc ? '✔ ' + t('AKCEPTUJE', 'ACCEPTS') : '✘ ' + t('ODRZUCA', 'REJECTS')}</div>` : '';
  return `<div class="sim"><div class="sim-in"><label>${KG.isTM() ? t('Zawartość taśmy', 'Tape contents') : t('Słowo', 'Word')}</label><input class="mono" data-k="word" value="${esc(w)}" placeholder="${t('np. 1011', 'e.g. 1011')}"><button class="btn pri" data-pl="sim">▶ ${t('Sprawdź', 'Run')}</button>${ctrl()}</div><div class="sim-out">${vis}<div class="msg${fr ? '' : ' empty'}">${fr ? esc(fr.msg) : t('Wpisz słowo i kliknij ▶ Sprawdź. Potem przechodź krokami ⏩.', 'Type a word and click ▶ Run. Then step with ⏩.')}</div>${verdict}</div></div>`;
}
/* ---------- testy słów ---------- */
function testsPanel() {
  const W = KG.P.words; const res = W.map(x => { const acc = AU().accepts(x.w); return { acc, ok: x.exp == null ? null : acc === x.exp }; }); const okN = res.filter(r => r.ok).length, withExp = res.filter(r => r.ok !== null).length;
  return `<div class="tests"><div class="bt-bar"><input class="mono" data-k="newword" placeholder="${t('nowe słowo i Enter (puste = ε)', 'new word and Enter (empty = ε)')}"><button class="btn sm" data-t="add">＋ ${t('Dodaj', 'Add')}</button><button class="btn sm" data-t="gen">🔎 ${t('Pokaż akceptowane słowa', 'Show accepted words')}</button>${withExp ? `<span class="score ${okN === withExp ? 'ok' : 'bad'}">${okN}/${withExp} ${t('zgodnych z oczekiwaniem', 'as expected')}</span>` : ''}</div>
<table class="tt"><thead><tr><th>${t('Słowo', 'Word')}</th><th>${t('Oczekiwane', 'Expected')}</th><th>${t('Wynik', 'Result')}</th><th></th></tr></thead><tbody>${W.map((x, i) => `<tr class="${res[i].ok === false ? 'bad' : ''}"><td class="mono">${esc(x.w === '' ? 'ε' : x.w)}</td><td><button class="btn xs" data-t="exp" data-i="${i}">${x.exp == null ? '?' : x.exp ? '✔ ' + t('akceptuje', 'accept') : '✘ ' + t('odrzuca', 'reject')}</button></td><td class="${res[i].acc ? 'yes' : 'no'}">${res[i].acc ? '✔ ' + t('akceptuje', 'accepts') : '✘ ' + t('odrzuca', 'rejects')}${res[i].ok === false ? ' ⚠️' : ''}</td><td><button class="btn xs ghost" data-t="run" data-i="${i}" title="${t('Pokaż krok po kroku', 'Show step by step')}">▶</button><button class="btn xs ghost" data-t="del" data-i="${i}">✕</button></td></tr>`).join('')}</tbody></table>${UI._words ? `<div class="ds"><div class="ds-h">${t('Akceptowane słowa (najkrótsze)', 'Accepted words (shortest)')}</div><div class="ds-v">${UI._words.map(x => `<span>${esc(x)}</span>`).join('') || '<i>∅</i>'}</div></div>` : ''}</div>`;
}
/* ---------- przekształcenia ---------- */
function transPanel() {
  const c = AU().check(); const tm = KG.isTM(); const r = UI._trans;
  return `<div class="trans"><div class="tr-btns">${tm ? `<p class="hint">${t('Przekształcenia dotyczą automatów skończonych (DFA, NFA).', 'Conversions apply to finite automata (DFA, NFA).')}</p>` : `<button class="btn" data-tr="dfa" ${c.det ? 'title="' + t('Automat już jest deterministyczny', 'Already deterministic') + '"' : ''}>🔄 NFA → DFA <small>${t('(konstrukcja podzbiorów)', '(subset construction)')}</small></button><button class="btn" data-tr="min">✂️ ${t('Minimalizuj DFA', 'Minimise DFA')}</button><button class="btn" data-tr="complete">⊥ ${t('Dodaj stan pułapkę', 'Add a trap state')}</button><button class="btn" data-tr="compl">¬ ${t('Dopełnienie języka', 'Complement')}</button><button class="btn" data-tr="regex">🧩 ${t('Z wyrażenia regularnego…', 'From a regex…')}</button>`}</div><div class="tr-out">${r ? r : `<p class="hint">${t('Wynik przekształcenia otworzy się jako nowy projekt (poprzedni trafi na listę ostatnich). Tu zobaczysz, jak powstał.', 'The result opens as a new project (the previous one goes to recent projects). Here you can see how it was made.')}</p>`}</div></div>`;
}
const tbl = T => `<table class="tt"><thead><tr>${T.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${T.rows.map(r => `<tr>${r.map(c => `<td class="mono">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
function tablePanel() {
  if (KG.isTM()) { const rows = []; KG.P.edges.forEach(e => AU().tmRules(e).forEach(r => rows.push([KG.node(e.a).label, r.r, r.w, r.m < 0 ? 'L' : r.m > 0 ? 'R' : 'S', KG.node(e.b).label]))); rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1])); return `<div class="trans">${tbl({ head: [t('stan', 'state'), t('czyta', 'reads'), t('pisze', 'writes'), t('ruch', 'move'), t('nowy stan', 'new state')], rows })}</div>`; }
  const c = AU().check(); return `<div class="trans"><div>${tbl(AU().table())}<p class="hint">→ ${t('stan początkowy', 'start state')}, * ${t('stan akceptujący', 'accepting state')}, – ${t('brak przejścia', 'no transition')}</p></div><div>${c.list.map(x => `<div class="iss ${x.k}">${esc(x.m)}</div>`).join('') || `<div class="iss ok">✔ ${t('Bez uwag.', 'No issues.')}</div>`}</div></div>`;
}

/* ---------- zdarzenia ---------- */
UI.initBottom = () => {
  $('#btTabs').addEventListener('click', ev => { const b = ev.target.closest('[data-bt]'); if (b) UI.bottom(b.dataset.bt, true); });
  const box = $('#bottomBody');
  box.addEventListener('keydown', ev => { ev.stopPropagation(); const i = ev.target; if (ev.key === 'Enter' && i.dataset.k === 'word') { UI.prepSim(i.value); PL().play(); } if (ev.key === 'Enter' && i.dataset.k === 'newword') addWord(i.value); });
  box.addEventListener('change', ev => { const i = ev.target; const k = i.dataset.run; if (k) { KG.P.run = Object.assign({}, KG.P.run, { [k]: i.value }); PL().clear(true); KG.render(); KG.dirty(); } if (i.dataset.pl === 'speed') { KG.prefs.speed = +i.value; KG.savePrefs(); if (PL().playing) PL().play(); } });
  box.addEventListener('input', ev => { if (ev.target.dataset.k === 'word') { KG.prefs.simWord = ev.target.value; } });
  box.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.pick) { UI.pick = UI.pick === d.pick ? null : d.pick; $('#stage').classList.toggle('picking', !!UI.pick); if (UI.pick) UI.toast('🎯 ' + t('Kliknij wierzchołek na rysunku.', 'Click a vertex on the drawing.')); UI.renderBottom(); return; }
    if (d.pl === 'run') return UI.runAlgo(); if (d.pl === 'sim') { UI.prepSim(box.querySelector('[data-k="word"]').value); PL().play(); return; }
    if (d.pl === 'play') { if (!PL().has()) { if (KG.isAuto()) { UI.prepSim(box.querySelector('[data-k="word"]') ? box.querySelector('[data-k="word"]').value : ''); PL().play(); } else UI.runAlgo(); } else PL().toggle(); return; }
    if (d.pl === 'next') PL().step(1); if (d.pl === 'prev') PL().step(-1); if (d.pl === 'first') PL().goto(0); if (d.pl === 'last') PL().goto(PL().frames.length - 1); if (d.pl === 'stop') PL().clear();
    if (d.act === 'text') UI.textDlg(); if (d.act === 'copym') UI.copy(KG.io.toMatrixText());
    if (d.t === 'add') addWord(box.querySelector('[data-k="newword"]').value);
    if (d.t === 'exp') { const w = KG.P.words[+d.i]; KG.change(() => { w.exp = w.exp == null ? true : w.exp ? false : null; }, { keepRun: true }); }
    if (d.t === 'del') KG.change(() => { KG.P.words.splice(+d.i, 1); }, { keepRun: true });
    if (d.t === 'run') { const w = KG.P.words[+d.i].w; UI.bottom('sim'); UI.prepSim(w); PL().play(); }
    if (d.t === 'gen') { UI._words = AU().words(KG.P, 7, 40); UI.renderBottom(); }
    if (d.tr) trans(d.tr);
  });
};
const addWord = v => { v = String(v || '').trim(); if (v === 'ε') v = ''; const acc = AU().accepts(v); KG.change(() => { KG.P.words.push({ w: v, exp: acc }); }, { keepRun: true }); setTimeout(() => { const i = $('#bottomBody [data-k="newword"]'); if (i) { i.value = ''; i.focus(); } }, 0); };
function trans(k) {
  try {
    if (k === 'regex') return UI.regexDlg();
    if (k === 'dfa') { const r = AU().toDFA(); const old = KG.P.title; KG.app.addRecent(); r.P.words = KG.P.words.slice(); KG.app.loadProject(r.P); UI._trans = `<div class="ds-h">${t('Konstrukcja podzbiorów', 'Subset construction')}: ${esc(old)}</div>${tbl(r.table)}<p class="hint">${t('Każdy stan DFA to zbiór stanów NFA, w których automat może być jednocześnie.', 'Each DFA state is a set of NFA states the automaton can be in at once.')}</p>`; UI.bottom('trans'); setTimeout(() => KG.ed.fit(), 20); UI.toast('✅ ' + t(`Gotowe: DFA ma ${r.P.nodes.length} stanów.`, `Done: the DFA has ${r.P.nodes.length} states.`)); return; }
    if (k === 'min') { const r = AU().minimize(); KG.app.addRecent(); r.P.words = KG.P.words.slice(); KG.app.loadProject(r.P); UI._trans = `<div class="ds-h">${t('Podział na klasy równoważnych stanów', 'Partition into equivalent states')} (${r.before} → ${r.after})</div><ol class="steps">${r.steps.map(s => `<li class="mono">${esc(s)}</li>`).join('')}</ol><p class="hint">${t('Stany w jednej klasie zachowują się identycznie dla każdego słowa, więc łączymy je w jeden. ⊥ – stan pułapka.', 'States in one class behave identically for every word, so they are merged. ⊥ – trap state.')}</p>`; UI.bottom('trans'); setTimeout(() => KG.ed.fit(), 20); UI.toast('✅ ' + t(`Minimalny DFA: ${r.after} stanów.`, `Minimal DFA: ${r.after} states.`)); return; }
    if (k === 'complete') { let n = 0; KG.change(() => { n = AU().complete(KG.P); }); UI.toast(n ? '⊥ ' + t(`Dodano ${n} przejść do stanu pułapki.`, `Added ${n} transitions to a trap state.`) : 'ℹ️ ' + t('Automat jest już zupełny.', 'The automaton is already complete.')); return; }
    if (k === 'compl') { if (!AU().check().det) { UI.toast('ℹ️ ' + t('Dopełnienie liczymy dla DFA – najpierw zamień NFA na DFA.', 'Complement needs a DFA – convert first.')); return; } KG.change(() => { AU().complement(KG.P); KG.P.title += ' (¬)'; KG.P.words.forEach(w => { if (w.exp != null) w.exp = !w.exp; }); }); UI.toast('¬ ' + t('Zamieniono stany akceptujące – automat akceptuje teraz dokładnie te słowa, które wcześniej odrzucał.', 'Accepting states swapped – it now accepts exactly the words it used to reject.')); return; }
  } catch (e) { UI.toast('⛔ ' + e.message, 'err'); }
}
})();

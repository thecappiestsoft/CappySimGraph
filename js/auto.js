/* CappySimGraph · automaty: DFA i NFA (z ε), symulacja słowa, testy, NFA → DFA, minimalizacja, uzupełnianie, wyrażenie regularne → NFA,
   lista akceptowanych słów, tabela przejść oraz maszyna Turinga. */
'use strict';
(function () {
const { t, uid } = KG;
const AU = KG.au = {};
const EPS = new Set(['ε', 'eps', 'λ', '']);
/** symbole na krawędzi: „a, b” → ['a', 'b']; ε jako '' */
AU.syms = e => String(e.label ?? '').split(',').map(s => s.trim()).map(s => (EPS.has(s) ? '' : s)).filter((s, i, a) => a.indexOf(s) === i);
AU.alphabet = (P = KG.P) => (P.kind === 'tm' && P.mode === 'auto' ? [...new Set(P.edges.flatMap(e => AU.tmRules(e).flatMap(r => [r.r, r.w])).filter(s => s !== '_' && s !== '*'))].sort() : [...new Set(P.edges.flatMap(e => AU.syms(e)).filter(s => s !== ''))].sort());
AU.start = (P = KG.P) => P.nodes.find(n => n.start) || null;
AU.delta = (P = KG.P) => { const D = new Map(P.nodes.map(n => [n.id, []])); for (const e of P.edges) for (const s of AU.syms(e)) D.get(e.a).push({ s, to: e.b, e: e.id }); return D; };
AU.closure = (P, set, D = AU.delta(P)) => { const S = new Set(set); const st = [...set]; const used = new Set(); while (st.length) { const v = st.pop(); for (const x of D.get(v) || []) if (x.s === '' ) { used.add(x.e); if (!S.has(x.to)) { S.add(x.to); st.push(x.to); } } } return { S, used }; };
/** czy automat jest deterministyczny i zupełny – lista uwag */
AU.check = (P = KG.P) => {
  const L = []; const lab = id => P.nodes.find(n => n.id === id).label; const A = AU.alphabet(P); const D = AU.delta(P); const starts = P.nodes.filter(n => n.start);
  if (!starts.length) L.push({ k: 'err', m: t('Brak stanu początkowego (zaznacz stan i kliknij „Początkowy”).', 'No start state (select a state and click “Start”).') }); if (starts.length > 1) L.push({ k: 'err', m: t('Więcej niż jeden stan początkowy.', 'More than one start state.') });
  if (!P.nodes.some(n => n.accept)) L.push({ k: 'warn', m: t('Brak stanu akceptującego – automat nie zaakceptuje żadnego słowa.', 'No accepting state – nothing will be accepted.') });
  if (P.kind === 'tm') { const bad = P.edges.filter(e => String(e.label || '').trim() && !AU.tmRules(e).length); bad.forEach(e => L.push({ k: 'err', m: t(`Nie rozumiem reguły „${e.label}” (${lab(e.a)} → ${lab(e.b)}). Wzór: a→b,R`, `Cannot read rule “${e.label}” (${lab(e.a)} → ${lab(e.b)}). Pattern: a→b,R`) })); return { list: L, det: true, full: true, alphabet: A }; }
  let det = true, full = true; const miss = [];
  for (const n of P.nodes) { const M = D.get(n.id); if (M.some(x => x.s === '')) det = false; for (const a of A) { const k = M.filter(x => x.s === a).length; if (k > 1) det = false; if (!k) { full = false; miss.push(`δ(${n.label}, ${a})`); } } }
  if (P.kind === 'dfa') { if (!det) L.push({ k: 'err', m: t('To nie jest DFA: z jakiegoś stanu wychodzi kilka przejść z tym samym symbolem albo przejście ε. Zmień typ na NFA albo zamień na DFA.', 'Not a DFA: some state has several transitions on one symbol or an ε-move. Switch to NFA or convert.') }); if (!full) L.push({ k: 'info', m: t(`Brakuje przejść: ${miss.slice(0, 6).join(', ')}${miss.length > 6 ? '…' : ''}. Brak przejścia = odrzucenie słowa (można dodać „stan pułapkę”).`, `Missing transitions: ${miss.slice(0, 6).join(', ')}${miss.length > 6 ? '…' : ''}. Missing = reject (you can add a trap state).`) }); }
  return { list: L, det, full, alphabet: A };
};

/* ---------- symulacja słowa (DFA i NFA) ---------- */
AU.tokens = w => { const A = AU.alphabet(); if (A.every(a => a.length === 1)) return [...String(w)]; const out = []; let i = 0; const s = String(w); while (i < s.length) { const m = A.filter(a => s.startsWith(a, i)).sort((x, y) => y.length - x.length)[0]; if (!m) { out.push(s[i]); i++; } else { out.push(m); i += m.length; } } return out; };
AU.run = (word, P = KG.P) => {
  const D = AU.delta(P); const st0 = AU.start(P); if (!st0) return { steps: [], acc: false, err: t('Brak stanu początkowego.', 'No start state.') };
  const toks = AU.tokens(word); let c = AU.closure(P, [st0.id], D); let cur = c.S; const steps = [{ i: 0, set: [...cur], used: [...c.used], sym: null }];
  for (let i = 0; i < toks.length; i++) { const a = toks[i]; const nx = new Set(); const used = []; for (const v of cur) for (const x of D.get(v)) if (x.s === a) { nx.add(x.to); used.push(x.e); } c = AU.closure(P, nx, D); cur = c.S; steps.push({ i: i + 1, set: [...cur], used: [...used, ...c.used], sym: a }); if (!cur.size) break; }
  const acc = steps.length === toks.length + 1 && [...cur].some(id => (P.nodes.find(n => n.id === id) || {}).accept);
  return { steps, acc, toks };
};
AU.accepts = (word, P = KG.P) => (KG.isTM() ? AU.tm(word, P).acc : AU.run(word, P).acc);

/* ---------- konstrukcje: przy budowie nowego automatu rozkładamy stany ---------- */
AU.layout = (P) => {
  const s = P.nodes.find(n => n.start) || P.nodes[0]; if (!s) return P; const D = AU.delta(P); const lvl = new Map([[s.id, 0]]); const Q = [s.id];
  while (Q.length) { const v = Q.shift(); for (const x of D.get(v)) if (!lvl.has(x.to)) { lvl.set(x.to, lvl.get(v) + 1); Q.push(x.to); } }
  P.nodes.forEach(n => { if (!lvl.has(n.id)) lvl.set(n.id, Math.max(0, ...lvl.values()) + 1); }); const cols = new Map(); P.nodes.forEach(n => { const l = lvl.get(n.id); if (!cols.has(l)) cols.set(l, []); cols.get(l).push(n); });
  for (const [l, L] of cols) L.forEach((n, i) => { n.x = 120 + l * 150; n.y = 200 + (i - (L.length - 1) / 2) * 120; });
  return P;
};
const proj = (title, kind) => { const P = KG.newProject('auto', kind); P.title = title; P.directed = true; P.weighted = false; return P; };
/** NFA → DFA (konstrukcja podzbiorów) */
AU.toDFA = (P = KG.P) => {
  const D = AU.delta(P); const A = AU.alphabet(P); const st = AU.start(P); if (!st) throw new Error(t('Brak stanu początkowego.', 'No start state.'));
  const lab = id => P.nodes.find(n => n.id === id).label; const key = S => [...S].sort().join('|'); const name = S => (S.size ? '{' + [...S].map(lab).sort((a, b) => a.localeCompare(b, 'pl', { numeric: true })).join(',') + '}' : '∅');
  const R = proj(P.title + ' → DFA', 'dfa'); const map = new Map(); const queue = [];
  const get = S => { const k = key(S); if (!map.has(k)) { const n = KG.newNode(0, 0, { label: name(S), accept: [...S].some(id => P.nodes.find(x => x.id === id).accept) }); map.set(k, { n, S }); R.nodes.push(n); queue.push(S); } return map.get(k).n; };
  const s0 = get(AU.closure(P, [st.id], D).S); s0.start = true; const rows = [];
  while (queue.length) { const S = queue.shift(); const from = map.get(key(S)).n; const row = [from.label];
    for (const a of A) { const nx = new Set(); for (const v of S) for (const x of D.get(v)) if (x.s === a) nx.add(x.to); const T = AU.closure(P, nx, D).S; const to = get(T); row.push(to.label); const ex = R.edges.find(e => e.a === from.id && e.b === to.id); if (ex) ex.label += ',' + a; else R.edges.push(KG.newEdge(from.id, to.id, { label: a })); }
    rows.push(row); }
  return { P: AU.layout(R), table: { head: [t('stan', 'state'), ...A], rows } };
};
/** minimalizacja DFA (podział na klasy równoważności – algorytm Moore’a) */
AU.minimize = (P = KG.P) => {
  const chk = AU.check(P); if (!chk.det) throw new Error(t('Najpierw zamień automat na DFA.', 'Convert to a DFA first.'));
  const A = chk.alphabet; const D = AU.delta(P); const st = AU.start(P); if (!st) throw new Error(t('Brak stanu początkowego.', 'No start state.'));
  // tylko osiągalne + stan pułapka dla brakujących przejść
  const reach = new Set([st.id]); const Q = [st.id]; while (Q.length) { const v = Q.shift(); for (const x of D.get(v)) if (!reach.has(x.to)) { reach.add(x.to); Q.push(x.to); } }
  const S = [...reach]; const TRAP = '__trap'; const go = (v, a) => (v === TRAP ? TRAP : ((D.get(v) || []).find(x => x.s === a) || {}).to || TRAP);
  const needTrap = S.some(v => A.some(a => go(v, a) === TRAP)); if (needTrap) S.push(TRAP);
  const acc = v => v !== TRAP && P.nodes.find(n => n.id === v).accept; let cls = new Map(S.map(v => [v, acc(v) ? 1 : 0])); const steps = [];
  const lab = v => (v === TRAP ? '⊥' : P.nodes.find(n => n.id === v).label); const show = () => { const g = new Map(); S.forEach(v => { const c = cls.get(v); if (!g.has(c)) g.set(c, []); g.get(c).push(lab(v)); }); return [...g.values()].map(x => '{' + x.join(',') + '}').join(' '); };
  steps.push(show());
  for (let it = 0; it < 100; it++) { const sig = new Map(S.map(v => [v, cls.get(v) + ':' + A.map(a => cls.get(go(v, a))).join(',')])); const ids = new Map(); const nc = new Map(S.map(v => { const k = sig.get(v); if (!ids.has(k)) ids.set(k, ids.size); return [v, ids.get(k)]; })); const same = new Set(nc.values()).size === new Set(cls.values()).size; cls = nc; steps.push(show()); if (same) break; }
  const R = proj(P.title + ' – min', 'dfa'); const nodeOf = new Map();
  for (const v of S) { const c = cls.get(v); if (!nodeOf.has(c)) { const members = S.filter(x => cls.get(x) === c); const n = KG.newNode(0, 0, { label: members.length > 1 ? members.map(lab).join('') : lab(v), accept: acc(v) }); nodeOf.set(c, n); R.nodes.push(n); } }
  nodeOf.get(cls.get(st.id)).start = true;
  for (const [c, n] of nodeOf) { const v = S.find(x => cls.get(x) === c); for (const a of A) { const to = nodeOf.get(cls.get(go(v, a))); const ex = R.edges.find(e => e.a === n.id && e.b === to.id); if (ex) ex.label += ',' + a; else R.edges.push(KG.newEdge(n.id, to.id, { label: a })); } }
  // pułapkę zostawiamy tylko, gdy jest częścią wyniku i nie jest jedynym stanem
  const trapN = needTrap ? nodeOf.get(cls.get(TRAP)) : null; if (trapN && !trapN.accept && R.nodes.length > 1 && S.filter(x => cls.get(x) === cls.get(TRAP)).length === 1) { R.nodes = R.nodes.filter(n => n !== trapN); R.edges = R.edges.filter(e => e.a !== trapN.id && e.b !== trapN.id); }
  return { P: AU.layout(R), steps, before: P.nodes.length, after: R.nodes.length };
};
/** dodaje stan pułapkę, żeby z każdego stanu było przejście dla każdego symbolu */
AU.complete = (P = KG.P) => { const A = AU.alphabet(P); const D = AU.delta(P); const miss = []; for (const n of P.nodes) for (const a of A) if (!D.get(n.id).some(x => x.s === a)) miss.push([n.id, a]); if (!miss.length) return 0; const b = KG.bounds(P); const trap = KG.newNode(b.x + b.w + 80, b.y + b.h / 2, { label: '⊥' }); P.nodes.push(trap); for (const [v, a] of miss) { const ex = P.edges.find(e => e.a === v && e.b === trap.id); if (ex) ex.label += ',' + a; else P.edges.push(KG.newEdge(v, trap.id, { label: a })); } P.edges.push(KG.newEdge(trap.id, trap.id, { label: A.join(',') })); return miss.length; };
/** dopełnienie języka: zamiana stanów akceptujących (dla zupełnego DFA) */
AU.complement = (P = KG.P) => { AU.complete(P); P.nodes.forEach(n => { n.accept = !n.accept; }); };

/* ---------- wyrażenie regularne → NFA (Thompson) ---------- */
AU.fromRegex = (src) => {
  const s = String(src).replace(/\s+/g, ''); let i = 0; const peek = () => s[i];
  const R = proj('regex: ' + src, 'nfa'); let k = 0; const node = () => { const n = KG.newNode(0, 0, { label: 'q' + k++ }); R.nodes.push(n); return n; }; const edge = (a, b, l) => R.edges.push(KG.newEdge(a.id, b.id, { label: l }));
  const alt = () => { let f = cat(); while (peek() === '|' || peek() === '+') { i++; const g = cat(); const s0 = node(), e0 = node(); edge(s0, f.s, 'ε'); edge(s0, g.s, 'ε'); edge(f.e, e0, 'ε'); edge(g.e, e0, 'ε'); f = { s: s0, e: e0 }; } return f; };
  const cat = () => { let f = null; while (i < s.length && peek() !== ')' && peek() !== '|' && peek() !== '+') { const g = rep(); if (!f) f = g; else { edge(f.e, g.s, 'ε'); f = { s: f.s, e: g.e }; } } if (!f) { const a = node(), b = node(); edge(a, b, 'ε'); f = { s: a, e: b }; } return f; };
  const rep = () => { let f = atom(); while (peek() === '*' || peek() === '?' || peek() === '⁺') { const op = s[i++]; const s0 = node(), e0 = node(); edge(s0, f.s, 'ε'); edge(f.e, e0, 'ε'); if (op !== '?') edge(f.e, f.s, 'ε'); if (op !== '⁺') edge(s0, e0, 'ε'); f = { s: s0, e: e0 }; } return f; };
  const atom = () => { const c = s[i++]; if (c === '(') { const f = alt(); if (s[i++] !== ')') throw new Error(t('Brakuje nawiasu „)”.', 'Missing “)”.')); return f; } if (c == null || '*?)|'.includes(c)) throw new Error(t('Błędne wyrażenie regularne.', 'Invalid regular expression.')); const a = node(), b = node(); edge(a, b, c === 'ε' ? 'ε' : c); return { s: a, e: b }; };
  const f = alt(); if (i < s.length) throw new Error(t('Nadmiarowy znak „' + s[i] + '”.', 'Unexpected “' + s[i] + '”.')); f.s.start = true; f.e.accept = true; return AU.layout(R);
};
/** słowa akceptowane, do długości maxLen (najwyżej limit) */
AU.words = (P = KG.P, maxLen = 6, limit = 40) => {
  const A = AU.alphabet(P); const out = []; const D = AU.delta(P); const st = AU.start(P); if (!st) return out; const acc = S => [...S].some(id => P.nodes.find(n => n.id === id).accept);
  let level = [{ w: '', S: AU.closure(P, [st.id], D).S }]; const sep = A.some(a => a.length > 1) ? ' ' : '';
  for (let L = 0; L <= maxLen && out.length < limit; L++) { for (const x of level) if (acc(x.S)) { out.push(x.w === '' ? 'ε' : x.w); if (out.length >= limit) break; } const nx = []; for (const x of level) for (const a of A) { const T = new Set(); for (const v of x.S) for (const y of D.get(v)) if (y.s === a) T.add(y.to); if (T.size) nx.push({ w: x.w + (x.w && sep) + a, S: AU.closure(P, T, D).S }); } level = nx.slice(0, 4000); }
  return out;
};
AU.table = (P = KG.P) => { const A = AU.alphabet(P); const D = AU.delta(P); const hasE = P.edges.some(e => AU.syms(e).includes('')); const cols = hasE ? [...A, 'ε'] : A; return { head: [t('stan', 'state'), ...cols], rows: KG.sorted(P).map(n => [(n.start ? '→' : '') + (n.accept ? '*' : '') + n.label, ...cols.map(a => { const T = D.get(n.id).filter(x => x.s === (a === 'ε' ? '' : a)).map(x => P.nodes.find(m => m.id === x.to).label); return T.length ? (T.length > 1 || P.kind !== 'dfa' ? '{' + T.join(',') + '}' : T[0]) : '–'; })]) }; };

/* ---------- maszyna Turinga ---------- */
// reguły na krawędzi: „a→b,R | c→c,L” (także a/b,R  a:b,R  a->b,R); ruch: L, R albo S (stój); _ = pusta komórka
AU.tmRules = e => String(e.label || '').split(/\s*[|\n;]\s*/).map(s => s.trim()).filter(Boolean).map(r => { const m = /^(.+?)\s*(?:→|->|\/|:)\s*(.+?)\s*,\s*([LRSNPlrsnp<>])$/.exec(r); if (!m) return null; const mv = m[3].toUpperCase(); return { r: m[1] === '␣' ? '_' : m[1], w: m[2] === '␣' ? '_' : m[2], m: mv === '<' || mv === 'L' ? -1 : mv === '>' || mv === 'R' || mv === 'P' ? 1 : 0, e: e.id }; }).filter(Boolean);
AU.tm = (input, P = KG.P, maxSteps = 5000) => {
  const st = AU.start(P); if (!st) return { steps: [], acc: false, err: t('Brak stanu początkowego.', 'No start state.') };
  const rules = new Map(P.nodes.map(n => [n.id, []])); for (const e of P.edges) for (const r of AU.tmRules(e)) rules.get(e.a).push(Object.assign({ to: e.b }, r));
  const tape = new Map(); [...String(input)].forEach((c, i) => tape.set(i, c)); let head = 0, q = st.id; const steps = []; const snap = (rule, msg) => steps.push({ q, head, tape: new Map(tape), rule, msg });
  snap(null, t('Start.', 'Start.')); let halted = false, reason = '';
  for (let k = 0; k < maxSteps; k++) { const sym = tape.get(head) ?? '_'; const r = rules.get(q).find(x => x.r === sym || x.r === '*'); if (!r) { halted = true; reason = t(`Brak reguły dla (${P.nodes.find(n => n.id === q).label}, ${sym}) – maszyna staje.`, `No rule for (${P.nodes.find(n => n.id === q).label}, ${sym}) – the machine halts.`); break; }
    const w = r.w === '*' ? sym : r.w; if (w === '_') tape.delete(head); else tape.set(head, w); head += r.m; q = r.to; snap(r, ''); }
  if (!halted) reason = t(`Przekroczono ${maxSteps} kroków – maszyna może się zapętlać.`, `Exceeded ${maxSteps} steps – the machine may loop forever.`);
  const acc = halted && !!(P.nodes.find(n => n.id === q) || {}).accept; const keys = [...tape.keys()]; const out = keys.length ? Array.from({ length: Math.max(...keys) - Math.min(...keys) + 1 }, (_, i) => tape.get(Math.min(...keys) + i) ?? '_').join('').replace(/^_+|_+$/g, '') : '';
  return { steps, acc, halted, reason, out };
};
})();

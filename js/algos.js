/* CappySimGraph · algorytmy grafowe krok po kroku. Każdy algorytm zapisuje listę klatek:
   { line (wiersz pseudokodu), n (stany wierzchołków), e (stany krawędzi), b (plakietki), l (napisy krawędzi), ds (struktury danych), msg } */
'use strict';
(function () {
const { t } = KG;
const INF = Infinity; const fmt = v => (v === INF ? '∞' : v === -INF ? '−∞' : Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));
/** przygotowanie: etykiety, sąsiedzi, lista krawędzi */
function prep(P) {
  const nodes = KG.sorted(P); const lab = new Map(nodes.map(n => [n.id, n.label])); const A = KG.adj(P);
  const E = P.edges.map(e => ({ id: e.id, a: e.a, b: e.b, w: P.weighted ? +e.w || 0 : 1 }));
  return { nodes, lab, A, E, L: id => lab.get(id), W: e => (P.weighted ? +e.w || 0 : 1) };
}
function rec() { const F = []; const st = { n: {}, e: {}, b: {}, l: {} }; const push = (line, msg, ds = []) => F.push({ line, msg, ds, n: { ...st.n }, e: { ...st.e }, b: { ...st.b }, l: { ...st.l } }); return { F, st, push }; }
const pathTo = (prev, s, v) => { const p = []; let x = v, k = 0; while (x != null && k++ < 10000) { p.unshift(x); if (x === s) return p; x = prev.get(x) ?? null; } return p[0] === s ? p : null; };
const markPath = (st, p, prevE) => { if (!p) return; p.forEach(v => { st.n[v] = 'path'; }); for (let i = 1; i < p.length; i++) { const e = prevE.get(p[i]); if (e) st.e[e] = 'path'; } };
const dtab = (G, d, title = 'd') => ({ t: title, table: G.nodes.map(n => [G.L(n.id), fmt(d.get(n.id))]) });

const ALG = KG.ALGOS = [];
const def = (o) => ALG.push(o);

/* ---------- BFS ---------- */
def({ id: 'bfs', grp: 'walk', name: () => t('BFS – przeszukiwanie wszerz', 'BFS – breadth-first search'), needs: { src: 1, dst: 2 },
  info: () => t('Odwiedza wierzchołki „warstwami”: najpierw sąsiadów startu, potem ich sąsiadów… Używa kolejki. Znajduje najkrótsze drogi (w liczbie krawędzi).', 'Visits vertices “in layers”: first the neighbours of the start, then theirs… Uses a queue. Finds shortest paths (by number of edges).'),
  code: () => [t('BFS(s):', 'BFS(s):'), t('  dla każdego v: odw[v] ← fałsz, d[v] ← ∞', '  for each v: visited[v] ← false, d[v] ← ∞'), t('  odw[s] ← prawda; d[s] ← 0; Q ← [s]', '  visited[s] ← true; d[s] ← 0; Q ← [s]'), t('  dopóki Q nie jest pusta:', '  while Q is not empty:'), t('    v ← zdejmij z początku Q', '    v ← dequeue Q'), t('    dla każdego sąsiada u wierzchołka v:', '    for each neighbour u of v:'), t('      jeśli nie odw[u]:', '      if not visited[u]:'), t('        odw[u] ← prawda; d[u] ← d[v] + 1; poprz[u] ← v', '        visited[u] ← true; d[u] ← d[v] + 1; prev[u] ← v'), t('        dodaj u na koniec Q', '        enqueue u'), t('  koniec: d[v] = liczba krawędzi od s', '  done: d[v] = number of edges from s')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const d = new Map(G.nodes.map(n => [n.id, INF])); const prev = new Map(), prevE = new Map(); const Q = [o.src]; const order = [];
    const ds = () => [{ t: t('Kolejka Q', 'Queue Q'), v: Q.map(G.L) }, { t: t('Kolejność odwiedzin', 'Visit order'), v: order.map(G.L) }, dtab(G, d)];
    push(1, t('Na początku nic nie jest odwiedzone.', 'Initially nothing is visited.'), ds());
    d.set(o.src, 0); st.n[o.src] = 'queue'; st.b[o.src] = 0; push(2, t(`Start w ${G.L(o.src)}: wkładamy go do kolejki.`, `Start at ${G.L(o.src)}: put it in the queue.`), ds());
    while (Q.length) {
      const v = Q.shift(); order.push(v); st.n[v] = 'cur'; push(4, t(`Zdejmujemy ${G.L(v)} z początku kolejki.`, `Dequeue ${G.L(v)}.`), ds());
      for (const { to: u, e } of G.A.get(v)) {
        const old = st.e[e]; st.e[e] = 'cur'; push(5, t(`Sąsiad ${G.L(u)} (krawędź ${G.L(v)}–${G.L(u)}).`, `Neighbour ${G.L(u)} (edge ${G.L(v)}–${G.L(u)}).`), ds());
        if (d.get(u) === INF) { d.set(u, d.get(v) + 1); prev.set(u, v); prevE.set(u, e); st.e[e] = 'tree'; st.n[u] = 'queue'; st.b[u] = d.get(u); Q.push(u); push(8, t(`${G.L(u)} nie był odwiedzony: d = ${d.get(u)}, dopisujemy na koniec kolejki.`, `${G.L(u)} was not visited: d = ${d.get(u)}, enqueue it.`), ds()); }
        else { st.e[e] = old === 'tree' ? 'tree' : old || 'dim'; push(6, t(`${G.L(u)} już odwiedzony – pomijamy.`, `${G.L(u)} already visited – skip.`), ds()); }
      }
      st.n[v] = 'done'; push(3, t(`${G.L(v)} przetworzony.`, `${G.L(v)} processed.`), ds());
    }
    let res = t(`Kolejność BFS: ${order.map(G.L).join(', ')}.`, `BFS order: ${order.map(G.L).join(', ')}.`);
    if (o.dst) { const p = pathTo(prev, o.src, o.dst); if (p) { markPath(st, p, prevE); res += ' ' + t(`Najkrótsza droga ${G.L(o.src)} → ${G.L(o.dst)}: ${p.map(G.L).join(' → ')} (${p.length - 1} kraw.).`, `Shortest path ${G.L(o.src)} → ${G.L(o.dst)}: ${p.map(G.L).join(' → ')} (${p.length - 1} edges).`); } else res += ' ' + t(`Do ${G.L(o.dst)} nie da się dojść.`, `${G.L(o.dst)} is unreachable.`); }
    const unr = G.nodes.filter(n => d.get(n.id) === INF); unr.forEach(n => { st.n[n.id] = 'dead'; }); if (unr.length) res += ' ' + t(`Nieosiągalne: ${unr.map(n => n.label).join(', ')}.`, `Unreachable: ${unr.map(n => n.label).join(', ')}.`);
    push(9, res, ds()); return { frames: F, result: res };
  } });

/* ---------- DFS ---------- */
def({ id: 'dfs', grp: 'walk', name: () => t('DFS – przeszukiwanie w głąb', 'DFS – depth-first search'), needs: { src: 1 },
  info: () => t('Idzie jak najgłębiej, a gdy nie ma dokąd – wraca (rekurencja albo stos). Wykrywa cykle, służy do sortowania topologicznego i szukania wyjścia z labiryntu.', 'Goes as deep as possible and backtracks when stuck (recursion or a stack). Detects cycles; used for topological sort and mazes.'),
  code: () => [t('DFS(v):', 'DFS(v):'), t('  odw[v] ← prawda; wejście[v] ← ++czas', '  visited[v] ← true; in[v] ← ++time'), t('  dla każdego sąsiada u wierzchołka v:', '  for each neighbour u of v:'), t('    jeśli nie odw[u]:', '    if not visited[u]:'), t('      poprz[u] ← v; DFS(u)   ← wywołanie rekurencyjne', '      prev[u] ← v; DFS(u)   ← recursive call'), t('    jeśli u jest „w trakcie” → krawędź powrotna (cykl)', '    if u is “in progress” → back edge (cycle)'), t('  wyjście[v] ← ++czas (v przetworzony)', '  out[v] ← ++time (v finished)')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const state = new Map(); const tin = new Map(), tout = new Map(); let time = 0; const order = []; const stack = []; let cycle = false;
    const ds = () => [{ t: t('Stos wywołań', 'Call stack'), v: stack.map(x => 'DFS(' + G.L(x.v) + ')') }, { t: t('Kolejność odwiedzin', 'Visit order'), v: order.map(G.L) }];
    const visit = (v, parentEdge) => { state.set(v, 1); tin.set(v, ++time); order.push(v); stack.push({ v, i: 0 }); st.n[v] = 'cur'; st.b[v] = tin.get(v) + '/'; push(1, t(`Wchodzimy do ${G.L(v)} (czas ${time}).`, `Enter ${G.L(v)} (time ${time}).`), ds()); };
    visit(o.src, null);
    while (stack.length) {
      const top = stack[stack.length - 1]; const v = top.v; const L = G.A.get(v);
      if (top.i < L.length) {
        const { to: u, e } = L[top.i++]; if (!P.directed && top.pe === e) continue;
        const prevSt = st.e[e]; st.e[e] = 'cur'; push(2, t(`Sprawdzamy sąsiada ${G.L(u)}.`, `Check neighbour ${G.L(u)}.`), ds());
        if (!state.has(u)) { st.e[e] = 'tree'; st.n[v] = 'seen'; push(4, t(`${G.L(u)} nieodwiedzony – idziemy głębiej.`, `${G.L(u)} unvisited – go deeper.`), ds()); visit(u); stack[stack.length - 1].pe = e; }
        else if (state.get(u) === 1 && (P.directed || true)) { st.e[e] = prevSt === 'tree' ? 'tree' : 'back'; if (prevSt !== 'tree') { cycle = true; push(5, t(`${G.L(u)} jest jeszcze „w trakcie” – mamy cykl!`, `${G.L(u)} is still “in progress” – a cycle!`), ds()); } }
        else { st.e[e] = prevSt === 'tree' ? 'tree' : 'dim'; push(3, t(`${G.L(u)} już przetworzony – pomijamy.`, `${G.L(u)} already finished – skip.`), ds()); }
      } else { stack.pop(); state.set(v, 2); tout.set(v, ++time); st.n[v] = 'done'; st.b[v] = tin.get(v) + '/' + tout.get(v); push(6, t(`${G.L(v)} przetworzony (czas ${time}) – wracamy.`, `${G.L(v)} finished (time ${time}) – backtrack.`), ds()); if (stack.length) st.n[stack[stack.length - 1].v] = 'cur'; }
    }
    G.nodes.filter(n => !state.has(n.id)).forEach(n => { st.n[n.id] = 'dead'; });
    const res = t(`Kolejność DFS: ${order.map(G.L).join(', ')}. ${cycle ? 'Graf ma cykl.' : 'Nie znaleziono cyklu.'} Plakietki: czas wejścia/wyjścia.`, `DFS order: ${order.map(G.L).join(', ')}. ${cycle ? 'The graph has a cycle.' : 'No cycle found.'} Badges: in/out time.`);
    push(6, res, ds()); return { frames: F, result: res };
  } });

/* ---------- składowe spójne ---------- */
def({ id: 'cc', grp: 'walk', name: () => t('Spójne składowe', 'Connected components'), needs: {},
  info: () => t('Dzieli graf na „wyspy” – części, między którymi nie ma połączeń. Każda składowa dostaje swój kolor.', 'Splits the graph into “islands” with no connections between them. Each component gets its own colour.'),
  code: () => [t('Składowe(G):', 'Components(G):'), t('  k ← 0', '  k ← 0'), t('  dla każdego nieodwiedzonego wierzchołka s:', '  for each unvisited vertex s:'), t('    k ← k + 1', '    k ← k + 1'), t('    BFS z s: wszystkie osiągalne dostają numer k', '    BFS from s: every reachable vertex gets number k'), t('  wynik: k składowych', '  result: k components')],
  run(P) {
    const G = prep(P); const { F, st, push } = rec(); const comp = new Map(); let k = 0; const und = KG.adj(Object.assign({}, P, { directed: false }));
    push(1, t('Szukamy nieodwiedzonych wierzchołków.', 'Look for unvisited vertices.'));
    for (const s of G.nodes) { if (comp.has(s.id)) continue; push(2, t(`${s.label} jeszcze bez składowej.`, `${s.label} has no component yet.`)); const Q = [s.id]; comp.set(s.id, k); st.n[s.id] = k;
      while (Q.length) { const v = Q.shift(); for (const { to: u, e } of und.get(v)) { st.e[e] = 'tree'; if (!comp.has(u)) { comp.set(u, k); st.n[u] = k; Q.push(u); } } }
      push(4, t(`Składowa ${k + 1}: ${G.nodes.filter(n => comp.get(n.id) === k).map(n => n.label).join(', ')}.`, `Component ${k + 1}: ${G.nodes.filter(n => comp.get(n.id) === k).map(n => n.label).join(', ')}.`), [{ t: t('Składowe', 'Components'), v: Array.from({ length: k + 1 }, (_, i) => '{' + G.nodes.filter(n => comp.get(n.id) === i).map(n => n.label).join(', ') + '}') }]); k++; }
    const res = k === 1 ? t('Graf jest spójny (1 składowa).', 'The graph is connected (1 component).') : t(`Graf ma ${k} składowe spójne${P.directed ? ' (bez patrzenia na kierunek)' : ''}.`, `The graph has ${k} connected components${P.directed ? ' (ignoring direction)' : ''}.`);
    push(5, res); return { frames: F, result: res };
  } });

/* ---------- Dijkstra ---------- */
def({ id: 'dijkstra', grp: 'path', name: () => t('Dijkstra – najkrótsze drogi', 'Dijkstra – shortest paths'), needs: { src: 1, dst: 2, nonneg: 1 },
  info: () => t('Najkrótsze drogi z jednego wierzchołka do wszystkich, gdy wagi są nieujemne. Zawsze bierze najbliższy jeszcze nieprzetworzony wierzchołek i poprawia odległości jego sąsiadów.', 'Shortest paths from one vertex to all others with non-negative weights. Always takes the nearest unprocessed vertex and relaxes its neighbours.'),
  code: () => [t('Dijkstra(s):', 'Dijkstra(s):'), t('  d[v] ← ∞ dla każdego v; d[s] ← 0', '  d[v] ← ∞ for each v; d[s] ← 0'), t('  Q ← wszystkie wierzchołki', '  Q ← all vertices'), t('  dopóki Q nie jest pusta:', '  while Q is not empty:'), t('    v ← wierzchołek z Q o najmniejszym d; usuń go z Q', '    v ← vertex in Q with the smallest d; remove it'), t('    dla każdej krawędzi v → u o wadze w:', '    for each edge v → u with weight w:'), t('      jeśli d[v] + w < d[u]:', '      if d[v] + w < d[u]:'), t('        d[u] ← d[v] + w; poprz[u] ← v   (relaksacja)', '        d[u] ← d[v] + w; prev[u] ← v   (relaxation)'), t('  koniec: d[] i drogi z poprz[]', '  done: d[] and paths from prev[]')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const d = new Map(G.nodes.map(n => [n.id, INF])); const prev = new Map(), prevE = new Map(); const Q = new Set(G.nodes.map(n => n.id));
    const ds = () => [{ t: t('Q (kolejka priorytetowa)', 'Q (priority queue)'), v: [...Q].sort((a, b) => d.get(a) - d.get(b)).map(x => G.L(x) + ':' + fmt(d.get(x))) }, dtab(G, d)];
    G.nodes.forEach(n => { st.b[n.id] = '∞'; }); push(1, t('Wszystkie odległości ∞ …', 'All distances ∞ …'), ds());
    d.set(o.src, 0); st.b[o.src] = '0'; push(1, t(`… oprócz startu ${G.L(o.src)}: d = 0.`, `… except the start ${G.L(o.src)}: d = 0.`), ds());
    while (Q.size) {
      let v = null; for (const x of Q) if (v == null || d.get(x) < d.get(v)) v = x; if (d.get(v) === INF) { push(4, t('Pozostałe wierzchołki są nieosiągalne.', 'The remaining vertices are unreachable.'), ds()); break; }
      Q.delete(v); st.n[v] = 'cur'; push(4, t(`Najbliższy nieprzetworzony: ${G.L(v)} (d = ${fmt(d.get(v))}).`, `Nearest unprocessed: ${G.L(v)} (d = ${fmt(d.get(v))}).`), ds());
      for (const { to: u, w, e } of G.A.get(v)) { if (!Q.has(u)) continue; const wt = P.weighted ? w : 1; const old = st.e[e]; st.e[e] = 'cur'; push(5, t(`Krawędź ${G.L(v)} → ${G.L(u)}, waga ${wt}: ${fmt(d.get(v))} + ${wt} = ${fmt(d.get(v) + wt)} vs d[${G.L(u)}] = ${fmt(d.get(u))}.`, `Edge ${G.L(v)} → ${G.L(u)}, weight ${wt}: ${fmt(d.get(v))} + ${wt} = ${fmt(d.get(v) + wt)} vs d[${G.L(u)}] = ${fmt(d.get(u))}.`), ds());
        if (d.get(v) + wt < d.get(u)) { if (prevE.has(u)) st.e[prevE.get(u)] = 'dim'; d.set(u, d.get(v) + wt); prev.set(u, v); prevE.set(u, e); st.e[e] = 'tree'; st.n[u] = 'queue'; st.b[u] = fmt(d.get(u)); push(7, t(`Lepiej! d[${G.L(u)}] ← ${fmt(d.get(u))}.`, `Better! d[${G.L(u)}] ← ${fmt(d.get(u))}.`), ds()); }
        else { st.e[e] = old === 'tree' ? 'tree' : 'dim'; push(6, t('Nie lepiej – bez zmian.', 'Not better – no change.'), ds()); } }
      st.n[v] = 'done'; push(3, t(`${G.L(v)} przetworzony: d = ${fmt(d.get(v))} jest już ostateczne.`, `${G.L(v)} processed: d = ${fmt(d.get(v))} is final.`), ds());
    }
    let res = t('Odległości od ', 'Distances from ') + G.L(o.src) + ': ' + G.nodes.map(n => n.label + '=' + fmt(d.get(n.id))).join(', ') + '.';
    if (o.dst) { const p = pathTo(prev, o.src, o.dst); if (p) { G.nodes.forEach(n => { if (st.n[n.id] !== 'dead') st.n[n.id] = 'done'; }); Object.keys(st.e).forEach(k => { if (st.e[k] === 'tree') st.e[k] = 'dim'; }); markPath(st, p, prevE); res = t(`Najkrótsza droga ${G.L(o.src)} → ${G.L(o.dst)}: ${p.map(G.L).join(' → ')}, długość ${fmt(d.get(o.dst))}.`, `Shortest path ${G.L(o.src)} → ${G.L(o.dst)}: ${p.map(G.L).join(' → ')}, length ${fmt(d.get(o.dst))}.`) + ' ' + res; } else res = t(`Do ${G.L(o.dst)} nie da się dojść. `, `${G.L(o.dst)} is unreachable. `) + res; }
    push(8, res, ds()); return { frames: F, result: res, dist: Object.fromEntries([...d].map(([k, v]) => [G.L(k), v])) };
  } });

/* ---------- Bellman–Ford ---------- */
def({ id: 'bf', grp: 'path', name: () => t('Bellman–Ford (ujemne wagi)', 'Bellman–Ford (negative weights)'), needs: { src: 1, dst: 2 },
  info: () => t('Najkrótsze drogi także przy ujemnych wagach. n − 1 razy poprawia wszystkie krawędzie, a na końcu sprawdza, czy nie ma ujemnego cyklu.', 'Shortest paths even with negative weights. Relaxes all edges n − 1 times, then checks for a negative cycle.'),
  code: () => [t('BellmanFord(s):', 'BellmanFord(s):'), t('  d[v] ← ∞; d[s] ← 0', '  d[v] ← ∞; d[s] ← 0'), t('  powtórz n − 1 razy:', '  repeat n − 1 times:'), t('    dla każdej krawędzi (v, u, w):', '    for each edge (v, u, w):'), t('      jeśli d[v] + w < d[u]: d[u] ← d[v] + w; poprz[u] ← v', '      if d[v] + w < d[u]: d[u] ← d[v] + w; prev[u] ← v'), t('  dla każdej krawędzi (v, u, w):', '  for each edge (v, u, w):'), t('    jeśli d[v] + w < d[u]: UJEMNY CYKL!', '    if d[v] + w < d[u]: NEGATIVE CYCLE!'), t('  koniec: d[]', '  done: d[]')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const d = new Map(G.nodes.map(n => [n.id, INF])); const prev = new Map(), prevE = new Map(); const n = G.nodes.length;
    const E = []; for (const e of G.E) { E.push([e.a, e.b, e.w, e.id]); if (!P.directed) E.push([e.b, e.a, e.w, e.id]); }
    d.set(o.src, 0); G.nodes.forEach(x => { st.b[x.id] = fmt(d.get(x.id)); }); push(1, t(`d[${G.L(o.src)}] = 0, reszta ∞.`, `d[${G.L(o.src)}] = 0, others ∞.`), [dtab(G, d)]);
    let it = 0;
    for (; it < n - 1; it++) { let ch = false; push(2, t(`Przebieg ${it + 1} z ${n - 1}.`, `Pass ${it + 1} of ${n - 1}.`), [dtab(G, d)]);
      for (const [v, u, w, e] of E) { if (d.get(v) === INF) continue; if (d.get(v) + w < d.get(u)) { if (prevE.has(u)) st.e[prevE.get(u)] = 'dim'; d.set(u, d.get(v) + w); prev.set(u, v); prevE.set(u, e); st.e[e] = 'tree'; st.b[u] = fmt(d.get(u)); st.n[u] = 'cur'; ch = true; push(4, t(`${G.L(v)} → ${G.L(u)} (w = ${w}): d[${G.L(u)}] ← ${fmt(d.get(u))}.`, `${G.L(v)} → ${G.L(u)} (w = ${w}): d[${G.L(u)}] ← ${fmt(d.get(u))}.`), [dtab(G, d)]); st.n[u] = 'done'; } }
      if (!ch) { push(2, t('W tym przebiegu nic się nie zmieniło – można skończyć wcześniej.', 'Nothing changed in this pass – we can stop early.'), [dtab(G, d)]); break; } }
    let neg = null; for (const [v, u, w, e] of E) if (d.get(v) !== INF && d.get(v) + w < d.get(u)) { neg = e; st.e[e] = 'reject'; break; }
    let res;
    if (neg) { res = t('Graf ma UJEMNY CYKL osiągalny ze startu – najkrótsze drogi nie istnieją (można krążyć i zmniejszać długość bez końca).', 'The graph has a NEGATIVE CYCLE reachable from the start – shortest paths do not exist.'); push(6, res, [dtab(G, d)]); }
    else { res = t('Odległości: ', 'Distances: ') + G.nodes.map(x => x.label + '=' + fmt(d.get(x.id))).join(', ') + '.'; if (o.dst) { const p = pathTo(prev, o.src, o.dst); if (p) { markPath(st, p, prevE); res = t(`Najkrótsza droga: ${p.map(G.L).join(' → ')} (${fmt(d.get(o.dst))}). `, `Shortest path: ${p.map(G.L).join(' → ')} (${fmt(d.get(o.dst))}). `) + res; } } push(7, res, [dtab(G, d)]); }
    return { frames: F, result: res };
  } });

/* ---------- A* ---------- */
def({ id: 'astar', grp: 'path', name: () => t('A* – droga z podpowiedzią', 'A* – guided path search'), needs: { src: 1, dst: 1, nonneg: 1 },
  info: () => t('Jak Dijkstra, ale wybiera wierzchołek o najmniejszym f = g + h, gdzie h to szacunek pozostałej drogi (tu: odległość w linii prostej na rysunku). Zwykle sprawdza dużo mniej wierzchołków.', 'Like Dijkstra, but picks the vertex with the smallest f = g + h, where h estimates the remaining distance (here: straight-line distance on the drawing). Usually checks far fewer vertices.'),
  code: () => [t('A*(s, cel):', 'A*(s, goal):'), t('  g[s] ← 0; f[s] ← h(s); otwarte ← {s}', '  g[s] ← 0; f[s] ← h(s); open ← {s}'), t('  dopóki otwarte nie są puste:', '  while open is not empty:'), t('    v ← wierzchołek z otwartych o najmniejszym f', '    v ← vertex in open with the smallest f'), t('    jeśli v = cel: odtwórz drogę i zakończ', '    if v = goal: rebuild the path and stop'), t('    przenieś v do zamkniętych', '    move v to closed'), t('    dla każdego sąsiada u (waga w):', '    for each neighbour u (weight w):'), t('      jeśli g[v] + w < g[u]: g[u] ← g[v] + w; f[u] ← g[u] + h(u); poprz[u] ← v; dodaj u do otwartych', '      if g[v] + w < g[u]: g[u] ← g[v] + w; f[u] ← g[u] + h(u); prev[u] ← v; add u to open')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const pos = new Map(P.nodes.map(n => [n.id, n])); let k = Infinity;
    for (const e of P.edges) { const a = pos.get(e.a), b = pos.get(e.b); const L = Math.hypot(a.x - b.x, a.y - b.y); if (L > 0) k = Math.min(k, (P.weighted ? +e.w : 1) / L); } if (!isFinite(k)) k = 0;
    const T = pos.get(o.dst); const h = v => { const a = pos.get(v); return Math.round(Math.hypot(a.x - T.x, a.y - T.y) * k * 10) / 10; };
    const g = new Map(G.nodes.map(n => [n.id, INF])), f = new Map(); const prev = new Map(), prevE = new Map(); const open = new Set([o.src]), closed = new Set();
    const ds = () => [{ t: t('Otwarte (f = g + h)', 'Open (f = g + h)'), v: [...open].sort((a, b) => f.get(a) - f.get(b)).map(x => `${G.L(x)}: ${fmt(g.get(x))}+${fmt(h(x))}=${fmt(f.get(x))}`) }, { t: t('Zamknięte', 'Closed'), v: [...closed].map(G.L) }];
    g.set(o.src, 0); f.set(o.src, h(o.src)); st.n[o.src] = 'queue'; st.b[o.src] = 'f=' + fmt(f.get(o.src)); st.n[o.dst] = st.n[o.dst] || 'seen'; push(1, t(`Start ${G.L(o.src)}, cel ${G.L(o.dst)}. h = odległość na rysunku × ${Math.round(k * 1000) / 1000}.`, `Start ${G.L(o.src)}, goal ${G.L(o.dst)}. h = drawing distance × ${Math.round(k * 1000) / 1000}.`), ds());
    let found = false;
    while (open.size) {
      let v = null; for (const x of open) if (v == null || f.get(x) < f.get(v)) v = x; st.n[v] = 'cur'; push(3, t(`Najmniejsze f ma ${G.L(v)} (f = ${fmt(f.get(v))}).`, `${G.L(v)} has the smallest f (f = ${fmt(f.get(v))}).`), ds());
      if (v === o.dst) { found = true; push(4, t('To cel!', 'That is the goal!'), ds()); break; }
      open.delete(v); closed.add(v); st.n[v] = 'done';
      for (const { to: u, w, e } of G.A.get(v)) { if (closed.has(u)) continue; const wt = P.weighted ? w : 1; if (g.get(v) + wt < g.get(u)) { if (prevE.has(u)) st.e[prevE.get(u)] = 'dim'; g.set(u, g.get(v) + wt); f.set(u, g.get(u) + h(u)); prev.set(u, v); prevE.set(u, e); open.add(u); st.e[e] = 'tree'; st.n[u] = 'queue'; st.b[u] = 'f=' + fmt(f.get(u)); push(7, t(`${G.L(u)}: g = ${fmt(g.get(u))}, h = ${fmt(h(u))}, f = ${fmt(f.get(u))}.`, `${G.L(u)}: g = ${fmt(g.get(u))}, h = ${fmt(h(u))}, f = ${fmt(f.get(u))}.`), ds()); } }
    }
    let res; if (found) { const p = pathTo(prev, o.src, o.dst); markPath(st, p, prevE); res = t(`Droga: ${p.map(G.L).join(' → ')}, długość ${fmt(g.get(o.dst))}. Sprawdzono ${closed.size + 1} z ${G.nodes.length} wierzchołków.`, `Path: ${p.map(G.L).join(' → ')}, length ${fmt(g.get(o.dst))}. Checked ${closed.size + 1} of ${G.nodes.length} vertices.`); }
    else res = t('Cel nieosiągalny.', 'The goal is unreachable.'); push(4, res, ds()); return { frames: F, result: res };
  } });

/* ---------- Floyd–Warshall ---------- */
def({ id: 'floyd', grp: 'path', name: () => t('Floyd–Warshall (wszystkie pary)', 'Floyd–Warshall (all pairs)'), needs: { dst: 2, src: 2 },
  info: () => t('Najkrótsze drogi między każdą parą wierzchołków. Po kolei pozwala, by droga przechodziła przez wierzchołek k = 1, 2, …, n. Złożoność O(n³).', 'Shortest paths between every pair of vertices. Allows paths through vertex k = 1, 2, …, n in turn. O(n³).'),
  code: () => [t('Floyd(G):', 'Floyd(G):'), t('  d[i][j] ← waga krawędzi i → j (0 na przekątnej, ∞ gdy brak)', '  d[i][j] ← weight of edge i → j (0 on the diagonal, ∞ if none)'), t('  dla k od 1 do n:', '  for k from 1 to n:'), t('    dla i od 1 do n, dla j od 1 do n:', '    for i from 1 to n, for j from 1 to n:'), t('      jeśli d[i][k] + d[k][j] < d[i][j]: d[i][j] ← d[i][k] + d[k][j]', '      if d[i][k] + d[k][j] < d[i][j]: d[i][j] ← d[i][k] + d[k][j]'), t('  koniec: macierz najkrótszych odległości', '  done: matrix of shortest distances')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const N = G.nodes.map(n => n.id); const n = N.length; const ix = new Map(N.map((v, i) => [v, i]));
    const d = N.map((_, i) => N.map((_, j) => (i === j ? 0 : INF))); const nx = N.map((_, i) => N.map((_, j) => (i === j ? j : -1)));
    for (const e of G.E) { const a = ix.get(e.a), b = ix.get(e.b); if (e.w < d[a][b]) { d[a][b] = e.w; nx[a][b] = b; } if (!P.directed && e.w < d[b][a]) { d[b][a] = e.w; nx[b][a] = a; } }
    const mat = (k, hl) => ({ t: t('Macierz d', 'Matrix d') + (k != null ? ` (k = ${G.L(N[k])})` : ''), mat: { head: N.map(G.L), rows: d.map((r, i) => [G.L(N[i]), ...r.map((v, j) => ({ v: fmt(v), hl: hl && hl.has(i + ',' + j), k: k != null && (i === k || j === k) }))]) } });
    push(1, t('Macierz startowa z wag krawędzi.', 'Initial matrix from edge weights.'), [mat()]);
    for (let k = 0; k < n; k++) { const hl = new Set(); Object.keys(st.n).forEach(x => delete st.n[x]); st.n[N[k]] = 'cur';
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) { d[i][j] = d[i][k] + d[k][j]; nx[i][j] = nx[i][k]; hl.add(i + ',' + j); }
      push(4, hl.size ? t(`Przez ${G.L(N[k])}: poprawiono ${hl.size} ${hl.size === 1 ? 'pole' : 'pól'} (zielone).`, `Via ${G.L(N[k])}: improved ${hl.size} cell(s) (green).`) : t(`Przez ${G.L(N[k])}: nic się nie poprawiło.`, `Via ${G.L(N[k])}: no improvement.`), [mat(k, hl)]); }
    Object.keys(st.n).forEach(x => delete st.n[x]);
    let neg = N.some((_, i) => d[i][i] < 0); let res = neg ? t('Uwaga: ujemny cykl (ujemna liczba na przekątnej).', 'Warning: negative cycle (negative value on the diagonal).') : t('Gotowa macierz najkrótszych odległości.', 'Matrix of shortest distances is ready.');
    if (o.src && o.dst && !neg) { let i = ix.get(o.src); const j = ix.get(o.dst); if (nx[i][j] >= 0) { const p = [N[i]]; while (i !== j && p.length <= n) { i = nx[i][j]; p.push(N[i]); } p.forEach(v => { st.n[v] = 'path'; }); for (let q = 1; q < p.length; q++) { const e = KG.edgeBetween(p[q - 1], p[q]); if (e) st.e[e.id] = 'path'; } res += ' ' + t(`Droga ${G.L(o.src)} → ${G.L(o.dst)}: ${p.map(G.L).join(' → ')} (${fmt(d[ix.get(o.src)][j])}).`, `Path ${G.L(o.src)} → ${G.L(o.dst)}: ${p.map(G.L).join(' → ')} (${fmt(d[ix.get(o.src)][j])}).`); } }
    push(5, res, [mat()]); return { frames: F, result: res, matrix: d };
  } });

/* ---------- Prim ---------- */
def({ id: 'prim', grp: 'tree', name: () => t('Prim – minimalne drzewo rozpinające', 'Prim – minimum spanning tree'), needs: { src: 1, undirected: 1 },
  info: () => t('Buduje najtańszą sieć łączącą wszystkie wierzchołki: zaczyna od jednego i za każdym razem dokłada najlżejszą krawędź wychodzącą z drzewa.', 'Builds the cheapest network connecting all vertices: starts from one and always adds the lightest edge leaving the tree.'),
  code: () => [t('Prim(s):', 'Prim(s):'), t('  drzewo ← {s}', '  tree ← {s}'), t('  dopóki są wierzchołki poza drzewem:', '  while some vertices are outside the tree:'), t('    znajdź najlżejszą krawędź (v, u): v w drzewie, u poza nim', '    find the lightest edge (v, u): v in the tree, u outside'), t('    dodaj u i krawędź (v, u) do drzewa', '    add u and edge (v, u) to the tree'), t('  koniec: suma wag krawędzi drzewa', '  done: total weight of tree edges')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const inT = new Set([o.src]); let total = 0; const tree = [];
    const ds = () => [{ t: t('Krawędzie drzewa', 'Tree edges'), v: tree.map(([a, b, w]) => `${G.L(a)}–${G.L(b)} (${w})`) }, { t: t('Suma', 'Total'), v: [fmt(total)] }];
    st.n[o.src] = 'done'; push(1, t(`Zaczynamy od ${G.L(o.src)}.`, `Start from ${G.L(o.src)}.`), ds());
    while (inT.size < G.nodes.length) {
      const cand = []; for (const v of inT) for (const { to: u, w, e } of G.A.get(v)) if (!inT.has(u)) cand.push({ v, u, w: P.weighted ? w : 1, e });
      if (!cand.length) { push(2, t('Pozostałe wierzchołki są nieosiągalne – graf nie jest spójny.', 'The remaining vertices are unreachable – the graph is not connected.'), ds()); break; }
      cand.forEach(c => { if (st.e[c.e] !== 'mst') st.e[c.e] = 'cand'; }); push(3, t(`Kandydaci: ${cand.map(c => `${G.L(c.v)}–${G.L(c.u)} (${c.w})`).join(', ')}.`, `Candidates: ${cand.map(c => `${G.L(c.v)}–${G.L(c.u)} (${c.w})`).join(', ')}.`), ds());
      cand.sort((a, b) => a.w - b.w); const c = cand[0]; cand.forEach(x => { if (st.e[x.e] === 'cand') st.e[x.e] = undefined; delete st.e[x.e]; });
      inT.add(c.u); total += c.w; tree.push([c.v, c.u, c.w]); st.e[c.e] = 'mst'; st.n[c.u] = 'done'; push(4, t(`Najlżejsza: ${G.L(c.v)}–${G.L(c.u)} (${c.w}). Dodajemy ${G.L(c.u)}.`, `Lightest: ${G.L(c.v)}–${G.L(c.u)} (${c.w}). Add ${G.L(c.u)}.`), ds());
    }
    P.edges.forEach(e => { if (!st.e[e.id]) st.e[e.id] = 'dim'; });
    const res = t(`Minimalne drzewo rozpinające: ${tree.length} krawędzi, łączna waga ${fmt(total)}.`, `Minimum spanning tree: ${tree.length} edges, total weight ${fmt(total)}.`); push(5, res, ds()); return { frames: F, result: res, total };
  } });

/* ---------- Kruskal ---------- */
def({ id: 'kruskal', grp: 'tree', name: () => t('Kruskal – minimalne drzewo rozpinające', 'Kruskal – minimum spanning tree'), needs: { undirected: 1 },
  info: () => t('Sortuje krawędzie od najlżejszej i dokłada każdą, która nie tworzy cyklu. Zbiory rozłączne (union-find) pilnują, co jest już połączone.', 'Sorts edges from the lightest and adds each one that does not form a cycle. Disjoint sets (union-find) track what is already connected.'),
  code: () => [t('Kruskal(G):', 'Kruskal(G):'), t('  posortuj krawędzie rosnąco według wag', '  sort edges by weight, ascending'), t('  każdy wierzchołek to osobny zbiór', '  each vertex is its own set'), t('  dla każdej krawędzi (u, v) po kolei:', '  for each edge (u, v) in order:'), t('    jeśli u i v są w różnych zbiorach:', '    if u and v are in different sets:'), t('      dodaj krawędź do drzewa; połącz oba zbiory', '      add the edge to the tree; merge the sets'), t('    w przeciwnym razie: pomiń (powstałby cykl)', '    otherwise: skip (it would make a cycle)'), t('  koniec: suma wag drzewa', '  done: total tree weight')],
  run(P) {
    const G = prep(P); const { F, st, push } = rec(); const par = new Map(G.nodes.map(n => [n.id, n.id])); const find = x => (par.get(x) === x ? x : (par.set(x, find(par.get(x))), par.get(x)));
    const E = [...G.E].sort((a, b) => a.w - b.w || G.L(a.a).localeCompare(G.L(b.a), 'pl', { numeric: true })); let total = 0, cnt = 0;
    const color = () => { const roots = [...new Set(G.nodes.map(n => find(n.id)))]; G.nodes.forEach(n => { st.n[n.id] = roots.indexOf(find(n.id)); }); };
    const ds = () => [{ t: t('Zbiory', 'Sets'), v: [...new Set(G.nodes.map(n => find(n.id)))].map(r => '{' + G.nodes.filter(n => find(n.id) === r).map(n => n.label).join(', ') + '}') }, { t: t('Kolejka krawędzi', 'Edge queue'), v: E.filter(e => !st.e[e.id]).map(e => `${G.L(e.a)}–${G.L(e.b)} (${e.w})`) }, { t: t('Suma', 'Total'), v: [fmt(total)] }];
    push(1, t('Krawędzie posortowane według wag.', 'Edges sorted by weight.'), ds()); color(); push(2, t('Każdy wierzchołek ma własny kolor (zbiór).', 'Each vertex has its own colour (set).'), ds());
    for (const e of E) { st.e[e.id] = 'cur'; push(3, t(`Krawędź ${G.L(e.a)}–${G.L(e.b)} (waga ${e.w}).`, `Edge ${G.L(e.a)}–${G.L(e.b)} (weight ${e.w}).`), ds());
      if (e.a !== e.b && find(e.a) !== find(e.b)) { par.set(find(e.a), find(e.b)); total += e.w; cnt++; st.e[e.id] = 'mst'; color(); push(5, t('Różne zbiory – dodajemy i łączymy.', 'Different sets – add and merge.'), ds()); }
      else { st.e[e.id] = 'reject'; push(6, t('Ten sam zbiór – utworzyłaby cykl, pomijamy.', 'Same set – would form a cycle, skip.'), ds()); }
      if (cnt === G.nodes.length - 1) break; }
    E.forEach(e => { if (!st.e[e.id]) st.e[e.id] = 'dim'; });
    const res = t(`Minimalne drzewo rozpinające: ${cnt} krawędzi, łączna waga ${fmt(total)}${cnt < G.nodes.length - 1 ? ' (graf niespójny – to las)' : ''}.`, `Minimum spanning tree: ${cnt} edges, total weight ${fmt(total)}${cnt < G.nodes.length - 1 ? ' (disconnected – a forest)' : ''}.`);
    push(7, res, ds()); return { frames: F, result: res, total };
  } });

/* ---------- sortowanie topologiczne (Kahn) ---------- */
def({ id: 'topo', grp: 'order', name: () => t('Sortowanie topologiczne', 'Topological sort'), needs: { directed: 1 },
  info: () => t('Ustawia zadania w kolejności, w której każde wykonujemy dopiero po wszystkich, od których zależy (np. plan nauki, kolejność kompilacji). Działa tylko dla grafów skierowanych bez cykli.', 'Orders tasks so each one comes after everything it depends on (e.g. study plan, build order). Works only for directed acyclic graphs.'),
  code: () => [t('Topo(G):', 'Topo(G):'), t('  policz stopień wejściowy deg[v] każdego wierzchołka', '  compute the in-degree deg[v] of every vertex'), t('  Q ← wierzchołki z deg = 0', '  Q ← vertices with deg = 0'), t('  dopóki Q nie jest pusta:', '  while Q is not empty:'), t('    v ← zdejmij z Q; dopisz v do wyniku', '    v ← dequeue Q; append v to the result'), t('    dla każdej krawędzi v → u: deg[u] ← deg[u] − 1', '    for each edge v → u: deg[u] ← deg[u] − 1'), t('      jeśli deg[u] = 0: dodaj u do Q', '      if deg[u] = 0: enqueue u'), t('  jeśli wynik ma mniej niż n wierzchołków: graf ma cykl', '  if the result has fewer than n vertices: there is a cycle')],
  run(P) {
    const G = prep(P); const { F, st, push } = rec(); const deg = new Map(G.nodes.map(n => [n.id, 0])); for (const e of G.E) deg.set(e.b, deg.get(e.b) + 1); const order = [];
    G.nodes.forEach(n => { st.b[n.id] = deg.get(n.id); }); const Q = G.nodes.filter(n => !deg.get(n.id)).map(n => n.id);
    const ds = () => [{ t: 'Q', v: Q.map(G.L) }, { t: t('Wynik', 'Result'), v: order.map(G.L) }];
    push(1, t('Plakietki pokazują stopień wejściowy (ile strzałek wchodzi).', 'Badges show the in-degree (incoming arrows).'), ds()); Q.forEach(v => { st.n[v] = 'queue'; }); push(2, t('Do kolejki trafiają wierzchołki bez wchodzących strzałek.', 'Vertices with no incoming arrows go to the queue.'), ds());
    while (Q.length) { const v = Q.shift(); order.push(v); st.n[v] = 'cur'; st.b[v] = '#' + order.length; push(4, t(`${G.L(v)} – nr ${order.length} w kolejności.`, `${G.L(v)} – number ${order.length} in order.`), ds());
      for (const { to: u, e } of G.A.get(v)) { deg.set(u, deg.get(u) - 1); st.e[e] = 'tree'; st.b[u] = deg.get(u); push(5, t(`Usuwamy strzałkę ${G.L(v)} → ${G.L(u)}: deg[${G.L(u)}] = ${deg.get(u)}.`, `Remove arrow ${G.L(v)} → ${G.L(u)}: deg[${G.L(u)}] = ${deg.get(u)}.`), ds()); if (!deg.get(u)) { Q.push(u); st.n[u] = 'queue'; push(6, t(`${G.L(u)} nie ma już poprzedników – do kolejki.`, `${G.L(u)} has no more predecessors – enqueue.`), ds()); } }
      st.n[v] = 'done'; }
    let res; if (order.length < G.nodes.length) { G.nodes.filter(n => !order.includes(n.id)).forEach(n => { st.n[n.id] = 'reject'; }); res = t(`Graf ma cykl (czerwone wierzchołki) – kolejności nie da się ustalić. Udało się ustawić: ${order.map(G.L).join(', ')}.`, `The graph has a cycle (red vertices) – no order exists. Ordered so far: ${order.map(G.L).join(', ')}.`); }
    else res = t(`Kolejność topologiczna: ${order.map(G.L).join(' → ')}.`, `Topological order: ${order.map(G.L).join(' → ')}.`);
    push(7, res, ds()); return { frames: F, result: res, order: order.map(G.L) };
  } });

/* ---------- kolorowanie (Welsh–Powell) ---------- */
def({ id: 'color', grp: 'order', name: () => t('Kolorowanie grafu (zachłanne)', 'Graph colouring (greedy)'), needs: {},
  info: () => t('Sąsiednie wierzchołki muszą mieć różne kolory (np. mapa, plan egzaminów bez konfliktów). Metoda Welsha–Powella: najpierw wierzchołki o największym stopniu, każdy dostaje najmniejszy wolny kolor.', 'Adjacent vertices must have different colours (e.g. a map, a clash-free exam plan). Welsh–Powell: highest degree first, each gets the smallest free colour.'),
  code: () => [t('Kolorowanie(G):', 'Colouring(G):'), t('  posortuj wierzchołki malejąco według stopnia', '  sort vertices by degree, descending'), t('  dla każdego wierzchołka v w tej kolejności:', '  for each vertex v in this order:'), t('    kolor[v] ← najmniejszy kolor nieużyty przez sąsiadów v', '    colour[v] ← smallest colour not used by v’s neighbours'), t('  wynik: liczba użytych kolorów', '  result: number of colours used')],
  run(P) {
    const G = prep(P); const { F, st, push } = rec(); const und = KG.adj(Object.assign({}, P, { directed: false })); const col = new Map();
    const order = [...G.nodes].sort((a, b) => und.get(b.id).length - und.get(a.id).length || a.label.localeCompare(b.label, 'pl', { numeric: true }));
    order.forEach(n => { st.b[n.id] = 'st.' + und.get(n.id).length; }); push(1, t(`Kolejność (według stopnia): ${order.map(n => n.label).join(', ')}.`, `Order (by degree): ${order.map(n => n.label).join(', ')}.`));
    for (const n of order) { const used = new Set(und.get(n.id).map(x => col.get(x.to)).filter(x => x != null)); und.get(n.id).forEach(x => { st.e[x.e] = 'cur'; }); push(2, t(`${n.label}: sąsiedzi mają kolory ${[...used].map(c => c + 1).join(', ') || '–'}.`, `${n.label}: neighbours use colours ${[...used].map(c => c + 1).join(', ') || '–'}.`));
      let c = 0; while (used.has(c)) c++; col.set(n.id, c); st.n[n.id] = c; st.b[n.id] = 'k' + (c + 1); und.get(n.id).forEach(x => { delete st.e[x.e]; }); push(3, t(`${n.label} dostaje kolor ${c + 1}.`, `${n.label} gets colour ${c + 1}.`)); }
    const k = new Set(col.values()).size; const res = t(`Użyto ${k} kolorów. (Metoda zachłanna nie zawsze daje najmniejszą możliwą liczbę.)`, `Used ${k} colours. (The greedy method does not always find the minimum.)`); push(4, res); return { frames: F, result: res, k };
  } });

/* ---------- dwudzielność ---------- */
def({ id: 'bip', grp: 'order', name: () => t('Czy graf jest dwudzielny?', 'Is the graph bipartite?'), needs: {},
  info: () => t('Graf dwudzielny da się podzielić na dwie grupy tak, by krawędzie łączyły tylko różne grupy (np. uczniowie i koła zainteresowań). Kolorujemy BFS-em na przemian dwoma kolorami.', 'A bipartite graph splits into two groups with edges only between groups (e.g. students and clubs). We colour alternately with BFS.'),
  code: () => [t('Dwudzielny(G):', 'Bipartite(G):'), t('  dla każdego niepokolorowanego s: kolor[s] ← 0; Q ← [s]', '  for each uncoloured s: colour[s] ← 0; Q ← [s]'), t('    dopóki Q nie jest pusta: v ← zdejmij z Q', '    while Q is not empty: v ← dequeue Q'), t('      dla każdego sąsiada u:', '      for each neighbour u:'), t('        jeśli u bez koloru: kolor[u] ← 1 − kolor[v]; dodaj u do Q', '        if u is uncoloured: colour[u] ← 1 − colour[v]; enqueue u'), t('        jeśli kolor[u] = kolor[v]: NIE jest dwudzielny', '        if colour[u] = colour[v]: NOT bipartite'), t('  graf jest dwudzielny', '  the graph is bipartite')],
  run(P) {
    const G = prep(P); const { F, st, push } = rec(); const und = KG.adj(Object.assign({}, P, { directed: false })); const col = new Map(); let bad = null;
    for (const s of G.nodes) { if (col.has(s.id) || bad) continue; col.set(s.id, 0); st.n[s.id] = 0; push(1, t(`${s.label} → grupa 1.`, `${s.label} → group 1.`)); const Q = [s.id];
      while (Q.length && !bad) { const v = Q.shift(); for (const { to: u, e } of und.get(v)) { if (!col.has(u)) { col.set(u, 1 - col.get(v)); st.n[u] = col.get(u); st.e[e] = 'tree'; Q.push(u); push(4, t(`${G.L(u)} → grupa ${col.get(u) + 1} (inna niż ${G.L(v)}).`, `${G.L(u)} → group ${col.get(u) + 1} (different from ${G.L(v)}).`)); } else if (col.get(u) === col.get(v)) { bad = e; st.e[e] = 'reject'; push(5, t(`Konflikt! ${G.L(v)} i ${G.L(u)} są w tej samej grupie, a łączy je krawędź.`, `Conflict! ${G.L(v)} and ${G.L(u)} are in the same group but connected.`)); break; } } } }
    const res = bad ? t('Graf NIE jest dwudzielny (ma cykl o nieparzystej długości).', 'The graph is NOT bipartite (it has an odd cycle).') : t(`Graf jest dwudzielny: {${G.nodes.filter(n => col.get(n.id) === 0).map(n => n.label).join(', ')}} i {${G.nodes.filter(n => col.get(n.id) === 1).map(n => n.label).join(', ')}}.`, `The graph is bipartite: {${G.nodes.filter(n => col.get(n.id) === 0).map(n => n.label).join(', ')}} and {${G.nodes.filter(n => col.get(n.id) === 1).map(n => n.label).join(', ')}}.`);
    push(bad ? 5 : 6, res); return { frames: F, result: res, ok: !bad };
  } });

/* ---------- droga / cykl Eulera (Hierholzer) ---------- */
def({ id: 'euler', grp: 'order', name: () => t('Droga Eulera (każda krawędź raz)', 'Euler path (each edge once)'), needs: { src: 2 },
  info: () => t('Czy da się przejść każdą krawędź dokładnie raz (jak rysowanie „bez odrywania ołówka”)? Graf nieskierowany: 0 albo 2 wierzchołki o nieparzystym stopniu. Algorytm Hierholzera.', 'Can you traverse every edge exactly once (drawing “without lifting the pencil”)? Undirected: 0 or 2 vertices of odd degree. Hierholzer’s algorithm.'),
  code: () => [t('Euler(G):', 'Euler(G):'), t('  sprawdź stopnie: 0 lub 2 wierzchołki nieparzyste', '  check degrees: 0 or 2 odd vertices'), t('  stos ← [start]; droga ← []', '  stack ← [start]; path ← []'), t('  dopóki stos nie jest pusty: v ← wierzchołek na szczycie', '  while the stack is not empty: v ← top of the stack'), t('    jeśli v ma nieużytą krawędź (v, u): zaznacz ją, połóż u na stos', '    if v has an unused edge (v, u): mark it, push u'), t('    w przeciwnym razie: zdejmij v i dopisz na początek drogi', '    otherwise: pop v and prepend it to the path'), t('  droga przechodzi każdą krawędź dokładnie raz', '  the path uses every edge exactly once')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const A = G.A; let start = o.src; let res;
    let odd; if (P.directed) { const inD = new Map(G.nodes.map(n => [n.id, 0])), outD = new Map(G.nodes.map(n => [n.id, 0])); for (const e of G.E) { outD.set(e.a, outD.get(e.a) + 1); inD.set(e.b, inD.get(e.b) + 1); } odd = G.nodes.filter(n => inD.get(n.id) !== outD.get(n.id)); G.nodes.forEach(n => { st.b[n.id] = inD.get(n.id) + '/' + outD.get(n.id); }); const s = G.nodes.find(n => outD.get(n.id) - inD.get(n.id) === 1); if (s) start = s.id; }
    else { odd = G.nodes.filter(n => A.get(n.id).length % 2); G.nodes.forEach(n => { st.b[n.id] = A.get(n.id).length; }); if (odd.length === 2) start = odd.find(n => n.id === o.src) ? o.src : odd[0].id; }
    odd.forEach(n => { st.n[n.id] = 'reject'; }); push(1, t(`Stopnie na plakietkach. Wierzchołki „nieparzyste”: ${odd.map(n => n.label).join(', ') || 'brak'}.`, `Degrees on badges. “Odd” vertices: ${odd.map(n => n.label).join(', ') || 'none'}.`));
    if (odd.length > 2 || (P.directed && odd.length && odd.length !== 2)) { res = t(`Drogi Eulera nie ma: ${odd.length} wierzchołki nieparzyste (może być 0 albo 2).`, `No Euler path: ${odd.length} odd vertices (must be 0 or 2).`); push(1, res); return { frames: F, result: res }; }
    if (!start) start = (G.nodes.find(n => A.get(n.id).length) || G.nodes[0] || {}).id;
    Object.keys(st.n).forEach(k => delete st.n[k]); const used = new Set(); const ptr = new Map(G.nodes.map(n => [n.id, 0])); const stack = [start]; const path = [];
    const ds = () => [{ t: t('Stos', 'Stack'), v: stack.map(G.L) }, { t: t('Droga (od końca)', 'Path (from the end)'), v: path.map(G.L) }];
    st.n[start] = 'cur'; push(2, t(`Start w ${G.L(start)}.`, `Start at ${G.L(start)}.`), ds());
    while (stack.length) { const v = stack[stack.length - 1]; const L = A.get(v); let i = ptr.get(v); while (i < L.length && used.has(L[i].e)) i++; ptr.set(v, i);
      if (i < L.length) { const { to: u, e } = L[i]; used.add(e); st.e[e] = 'used'; stack.push(u); st.n[v] = 'seen'; st.n[u] = 'cur'; push(4, t(`Idziemy ${G.L(v)} → ${G.L(u)}.`, `Go ${G.L(v)} → ${G.L(u)}.`), ds()); }
      else { stack.pop(); path.unshift(v); st.n[v] = 'done'; push(5, t(`${G.L(v)} nie ma już wolnych krawędzi – dopisujemy do drogi.`, `${G.L(v)} has no free edges – add it to the path.`), ds()); } }
    if (used.size < P.edges.length) res = t('Graf nie jest spójny – nie wszystkie krawędzie da się przejść.', 'The graph is not connected – not all edges can be traversed.');
    else { res = t(`${path[0] === path[path.length - 1] ? 'Cykl' : 'Droga'} Eulera: ${path.map(G.L).join(' → ')}.`, `Euler ${path[0] === path[path.length - 1] ? 'cycle' : 'path'}: ${path.map(G.L).join(' → ')}.`); P.edges.forEach(e => { st.e[e.id] = 'path'; }); }
    push(6, res, ds()); return { frames: F, result: res };
  } });

/* ---------- maksymalny przepływ (Edmonds–Karp) ---------- */
def({ id: 'flow', grp: 'tree', name: () => t('Maksymalny przepływ', 'Maximum flow'), needs: { src: 1, dst: 1, directed: 1, nonneg: 1 },
  info: () => t('Ile wody (danych, samochodów) da się przesłać ze źródła do ujścia, gdy wagi to przepustowości rur? Edmonds–Karp: szukamy BFS-em ścieżek z wolną przepustowością i je „napełniamy”.', 'How much water (data, cars) can flow from source to sink when weights are pipe capacities? Edmonds–Karp: find paths with spare capacity by BFS and fill them.'),
  code: () => [t('MaksPrzepływ(s, t):', 'MaxFlow(s, t):'), t('  przepływ ← 0 na każdej krawędzi', '  flow ← 0 on every edge'), t('  dopóki BFS znajduje ścieżkę s → t z wolną przepustowością:', '  while BFS finds a path s → t with spare capacity:'), t('    δ ← najmniejsza wolna przepustowość na ścieżce', '    δ ← the smallest spare capacity on the path'), t('    zwiększ przepływ wzdłuż ścieżki o δ', '    increase the flow along the path by δ'), t('  wynik: suma przepływu z s (= przepustowość minimalnego przekroju)', '  result: total flow out of s (= minimum cut capacity)')],
  run(P, o) {
    const G = prep(P); const { F, st, push } = rec(); const flow = new Map(P.edges.map(e => [e.id, 0])); const cap = new Map(P.edges.map(e => [e.id, Math.max(0, P.weighted ? +e.w : 1)])); let total = 0;
    const lbl = () => P.edges.forEach(e => { st.l[e.id] = flow.get(e.id) + '/' + cap.get(e.id); st.e[e.id] = flow.get(e.id) ? (flow.get(e.id) === cap.get(e.id) ? 'mst' : 'flow') : undefined; if (!st.e[e.id]) delete st.e[e.id]; });
    const res_ = () => { const R = new Map(P.nodes.map(n => [n.id, []])); for (const e of P.edges) { R.get(e.a).push({ to: e.b, e: e.id, r: cap.get(e.id) - flow.get(e.id), fw: 1 }); R.get(e.b).push({ to: e.a, e: e.id, r: flow.get(e.id), fw: -1 }); if (!P.directed) { R.get(e.b).push({ to: e.a, e: e.id, r: cap.get(e.id) - flow.get(e.id), fw: 1 }); } } return R; };
    lbl(); st.n[o.src] = 'queue'; st.n[o.dst] = 'path'; push(1, t('Etykiety: przepływ / przepustowość.', 'Labels: flow / capacity.'), [{ t: t('Przepływ', 'Flow'), v: ['0'] }]);
    for (let it = 0; it < 200; it++) {
      const R = res_(); const prev = new Map([[o.src, null]]); const Q = [o.src];
      while (Q.length && !prev.has(o.dst)) { const v = Q.shift(); for (const x of R.get(v)) if (x.r > 0 && !prev.has(x.to)) { prev.set(x.to, { v, x }); Q.push(x.to); } }
      if (!prev.has(o.dst)) { const reach = new Set(prev.keys()); P.nodes.forEach(n => { st.n[n.id] = reach.has(n.id) ? 'queue' : 'seen'; }); P.edges.forEach(e => { if (reach.has(e.a) !== reach.has(e.b)) st.e[e.id] = 'cut'; }); push(2, t('Nie ma już ścieżki z wolną przepustowością. Czerwone przerywane krawędzie to minimalny przekrój.', 'No more paths with spare capacity. Dashed red edges form the minimum cut.'), [{ t: t('Przepływ', 'Flow'), v: [String(total)] }]); break; }
      const path = []; let x = o.dst; while (prev.get(x)) { path.unshift(prev.get(x)); x = prev.get(x).v; } const delta = Math.min(...path.map(p => p.x.r));
      lbl(); path.forEach(p => { st.e[p.x.e] = 'cur'; }); push(3, t(`Ścieżka ${[o.src, ...path.map(p => p.x.to)].map(G.L).join(' → ')}, δ = ${delta}.`, `Path ${[o.src, ...path.map(p => p.x.to)].map(G.L).join(' → ')}, δ = ${delta}.`), [{ t: t('Przepływ', 'Flow'), v: [String(total)] }]);
      path.forEach(p => { flow.set(p.x.e, flow.get(p.x.e) + p.x.fw * delta); }); total += delta; lbl(); push(4, t(`Przepływ rośnie o ${delta} – razem ${total}.`, `Flow grows by ${delta} – total ${total}.`), [{ t: t('Przepływ', 'Flow'), v: [String(total)] }]);
    }
    const res = t(`Maksymalny przepływ z ${G.L(o.src)} do ${G.L(o.dst)}: ${total}.`, `Maximum flow from ${G.L(o.src)} to ${G.L(o.dst)}: ${total}.`); push(5, res, [{ t: t('Przepływ', 'Flow'), v: [String(total)] }]); return { frames: F, result: res, total };
  } });

KG.algo = id => ALG.find(a => a.id === id);
KG.ALGO_GROUPS = () => [['walk', t('Przeszukiwanie', 'Traversal')], ['path', t('Najkrótsze drogi', 'Shortest paths')], ['tree', t('Drzewa i sieci', 'Trees & networks')], ['order', t('Kolejność, kolory, Euler', 'Order, colours, Euler')]];
/** czy algorytm pasuje do grafu – zwraca opis problemu albo '' */
KG.algoProblem = (a, P, o) => {
  if (!P.nodes.length) return t('Graf jest pusty.', 'The graph is empty.');
  if (a.needs.src === 1 && !o.src) return t('Wybierz wierzchołek startowy.', 'Choose a start vertex.');
  if (a.needs.dst === 1 && !o.dst) return t('Wybierz wierzchołek końcowy.', 'Choose an end vertex.');
  if (a.needs.directed && !P.directed) return t('Ten algorytm działa na grafie skierowanym – włącz strzałki.', 'This algorithm needs a directed graph – turn on arrows.');
  if (a.needs.undirected && P.directed) return t('Ten algorytm działa na grafie nieskierowanym – wyłącz strzałki.', 'This algorithm needs an undirected graph – turn off arrows.');
  if (a.needs.nonneg && P.weighted && P.edges.some(e => +e.w < 0)) return t('Ujemne wagi! Użyj algorytmu Bellmana–Forda.', 'Negative weights! Use Bellman–Ford.');
  return '';
};
})();

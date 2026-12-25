"""Testy CappySimGraph w prawdziwej przeglądarce (Playwright + Chromium).
Użycie: python3 tools/test.py [--out katalog]
Sprawdza: wyniki algorytmów grafowych (porównanie z niezależnymi obliczeniami), automaty (DFA, NFA, minimalizacja, wyrażenia regularne,
maszyna Turinga), mysz (wierzchołki, krawędzie, wagi, przesuwanie), panel algorytmu i symulacji, druk czarno-biały, eksporty i importy."""
import sys, os, json, threading, http.server, functools, socketserver, shutil, subprocess, shlex
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/ksg-test'
os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class S(socketserver.TCPServer): allow_reuse_address = True
srv = S(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails, errs = [], []
def ok(cond, msg):
    print(('  ✓ ' if cond else '  ✗ ') + msg)
    if not cond: fails.append(msg)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e) + ' @ ' + (e.stack or '')[:300]))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    URL = f'http://127.0.0.1:{PORT}/index.html?nostart=1&lang=pl'
    def home():
        pg.goto(URL); pg.wait_for_timeout(400); pg.evaluate('window.showSaveFilePicker = undefined; window.showOpenFilePicker = undefined;')
    home()
    E = lambda js: pg.evaluate('async () => { ' + js + ' }')
    wait = lambda ms=60: pg.wait_for_timeout(ms)
    tpl = lambda k: E(f"KG.app.newProject(KG.template('{k}')); await new Promise(r => setTimeout(r, 60));")
    RUN = "const run = (id, src, dst) => { const a = KG.algo(id); const lab = l => (KG.byLabel(l) || {}).id; return a.run(KG.P, { src: lab(src), dst: lab(dst) }); };"

    print('1. Przykłady i rysowanie')
    r = E("const out = []; for (const tp of KG.TEMPLATES) { KG.app.newProject(tp); const s = KG.svg({}) + KG.svg({ mono: true }); out.push([tp.id, KG.P.nodes.length, KG.P.edges.length, /NaN|undefined|Infinity/.test(s)]); } return out;")
    ok(all(not x[3] and x[1] > 1 for x in r), f'{len(r)} przykładów rysuje się poprawnie: ' + ', '.join(x[0] for x in r))
    r = E("const bad = []; for (const tp of KG.TEMPLATES.filter(t => t.mode === 'graph')) { KG.app.newProject(tp); for (const a of KG.ALGOS) { const o = { src: KG.P.nodes[0].id, dst: KG.P.nodes[KG.P.nodes.length - 1].id }; if (KG.algoProblem(a, KG.P, o)) continue; try { const res = a.run(KG.P, o); if (!res.frames.length || res.frames.some(f => f.line == null || f.line >= a.code().length) || !res.result) bad.push(tp.id + ':' + a.id); for (const f of res.frames) if (/NaN|undefined/.test(KG.svg({ frame: f }))) { bad.push('svg ' + tp.id + ':' + a.id); break; } } catch (e) { bad.push(tp.id + ':' + a.id + ' ' + e.message); } } } return bad;")
    ok(not r, f'wszystkie 14 algorytmów działa na wszystkich przykładach grafów (klatki, pseudokod, rysunek) {r[:4]}')

    print('2. Wyniki algorytmów')
    tpl('cities')
    r = E(RUN + "const d = run('dijkstra', 'Szczecin').dist; const fw = run('floyd').matrix; const N = KG.sorted(); const i = N.findIndex(n => n.label === 'Szczecin'); const same = N.every((n, j) => fw[i][j] === d[n.label]); const bf = run('bf', 'Szczecin', 'Lublin').result; const as = run('astar', 'Szczecin', 'Lublin').result; return [d.Lublin, same, bf.includes('720'), as.includes('720')];")
    ok(r == [720, True, True, True], f'Dijkstra = Floyd–Warshall = Bellman–Ford = A* (Szczecin → Lublin 720 km) {r}')
    r = E(RUN + "return [run('prim', 'Gdańsk').total, run('kruskal').total];"); ok(r[0] == r[1] == 1515, f'Prim i Kruskal dają to samo drzewo (1515) {r}')
    tpl('bfs'); r = E(RUN + "return run('bfs', '0', '7').result;"); ok('0 → 1 → 4 → 7' in r and '(3' in r, f'BFS: najkrótsza droga w liczbie krawędzi ({r[-40:]})')
    tpl('topo'); r = E(RUN + "const o = run('topo').order; const pos = new Map(o.map((l, i) => [l, i])); return [o.length, KG.P.edges.every(e => pos.get(KG.node(e.a).label) < pos.get(KG.node(e.b).label))];"); ok(r == [8, True], f'sortowanie topologiczne zgodne ze wszystkimi strzałkami {r}')
    E("KG.P.edges.push(KG.newEdge(KG.byLabel('Grafy').id, KG.byLabel('Zmienne').id));"); r = E(RUN + "return run('topo').result;"); ok('cykl' in r, 'sortowanie topologiczne wykrywa cykl')
    tpl('color'); r = E(RUN + "const f = run('color').frames.at(-1); return KG.P.edges.every(e => f.n[e.a] !== f.n[e.b]) && Object.keys(f.n).length === KG.P.nodes.length;"); ok(r, 'kolorowanie: sąsiedzi mają różne kolory')
    r = E("const P = KG.generate('cycle', 6); KG.app.loadProject(P); const a = KG.algo('bip').run(KG.P, {}).ok; KG.app.loadProject(KG.generate('cycle', 5)); const b = KG.algo('bip').run(KG.P, {}).ok; return [a, b];"); ok(r == [True, False], f'dwudzielność: C6 tak, C5 nie {r}')
    tpl('euler'); r = E(RUN + "return run('euler', 'A').result;"); ok('Droga Eulera' in r and r.count('→') == 8, f'droga Eulera w „domku” ({r})')
    tpl('flow'); r = E(RUN + "return run('flow', 'S', 'T').total;"); ok(r == 16, f'maksymalny przepływ = 16 ({r})')
    r = E(RUN + "KG.P.weighted = true; KG.P.edges[0].w = -20; KG.P.edges.push(KG.newEdge(KG.P.edges[0].b, KG.P.edges[0].a, { w: 5 })); return [run('bf', 'S').result, KG.algoProblem(KG.algo('dijkstra'), KG.P, { src: KG.P.nodes[0].id })];"); ok('UJEMNY CYKL' in r[0] and 'Bellmana' in r[1], 'ujemne wagi: Bellman–Ford wykrywa ujemny cykl, Dijkstra odmawia')
    r = E("KG.app.loadProject(KG.generate('random', 14, { weighted: true })); const P = KG.P; const N = KG.sorted(); let ok2 = true; for (const s of N.slice(0, 5)) { const d = KG.algo('dijkstra').run(P, { src: s.id }).dist; const b = KG.algo('bf').run(P, { src: s.id }).frames.at(-1).ds[0].table; for (const [l, v] of b) { const x = d[l] === Infinity ? '∞' : String(d[l]); if (x !== v) ok2 = false; } } return ok2;"); ok(r, 'losowy graf: Dijkstra i Bellman–Ford zgodne dla 5 startów')

    print('3. Automaty i maszyna Turinga')
    r = E("const out = {}; for (const tp of KG.TEMPLATES.filter(t => t.mode === 'auto')) { KG.app.newProject(tp); out[tp.id] = KG.P.words.every(w => KG.au.accepts(w.w) === w.exp); } return out;"); ok(all(r.values()), f'wszystkie przykłady automatów dają oczekiwane wyniki {r}')
    r = E("KG.app.newProject(KG.template('endab')); const nfa = KG.P; const d = KG.au.toDFA(nfa); const m = KG.au.minimize(d.P); let same = true; const W = []; for (let n = 0; n <= 6; n++) for (let i = 0; i < 1 << n; i++) W.push([...Array(n)].map((_, k) => (i >> k) & 1 ? 'b' : 'a').join('')); for (const w of W) { const a = KG.au.accepts(w, nfa), b = KG.au.accepts(w, d.P), c = KG.au.accepts(w, m.P); if (a !== b || a !== c) same = false; } return [same, d.P.nodes.length, m.P.nodes.length, W.length];")
    ok(r[0] and r[2] == 3, f'NFA → DFA → minimalny DFA: ten sam język na {r[3]} słowach, {r[1]} → {r[2]} stany')
    r = E("const P = KG.au.fromRegex('(a|b)*abb'); const d = KG.au.minimize(KG.au.toDFA(P).P); const W = ['abb', 'aabb', 'babb', 'ab', 'abba', '']; return [W.map(w => KG.au.accepts(w, P)).join(','), d.P.nodes.length];"); ok(r == ['true,true,true,false,false,false', 4], f'wyrażenie regularne (a|b)*abb → NFA (Thompson) → minimalny DFA ma 4 stany {r}')
    r = E("KG.app.newProject(KG.template('even1')); const a = KG.au.accepts('11'); KG.au.complement(KG.P); return [a, KG.au.accepts('11'), KG.au.accepts('1')];"); ok(r == [True, False, True], f'dopełnienie języka {r}')
    r = E("KG.app.newProject(KG.template('tminc')); return ['1011', '111', '0', ''].map(w => KG.au.tm(w).out);"); ok(r == ['1100', '1000', '1', '1'], f'maszyna Turinga: +1 dwójkowo {r}')
    r = E("KG.app.newProject(KG.template('tmpal')); return ['abba', 'aba', 'abab', 'b'].map(w => KG.au.tm(w).acc);"); ok(r == [True, True, False, True], f'maszyna Turinga: palindromy {r}')
    r = E("KG.app.newProject(KG.template('even1')); return KG.au.words(KG.P, 3).join(' ');"); ok(r == 'ε 0 00 11 000 011 101 110', f'lista akceptowanych słów ({r})')

    print('4. Mysz i klawiatura')
    E("KG.app.newProject(null, 'graph'); await new Promise(r => setTimeout(r, 80)); KG.P.view = { x: 0, y: 0, z: 1 }; KG.ed.applyView();")
    st = pg.locator('#stage').bounding_box(); X = lambda x: st['x'] + x; Y = lambda y: st['y'] + y
    for (x, y) in [(150, 150), (350, 150), (250, 320)]: pg.mouse.dblclick(X(x), Y(y)); wait(60)
    ok(E("return KG.P.nodes.map(n => n.label).join(',');") == '0,1,2', 'dwuklik dodaje wierzchołki 0, 1, 2')
    def edge(a, b2, w=None):
        pg.keyboard.down('Shift'); pg.mouse.move(X(a[0]), Y(a[1])); pg.mouse.down(); pg.mouse.move(X(a[0] + 20), Y(a[1] + 10), steps=3); pg.mouse.move(X(b2[0]), Y(b2[1]), steps=8); pg.mouse.up(); pg.keyboard.up('Shift'); wait(80)
        if w is not None: pg.keyboard.press('Control+a'); pg.keyboard.type(str(w)); pg.keyboard.press('Enter'); wait(50)
    edge((150, 150), (350, 150), 4); edge((350, 150), (250, 320), 2); edge((150, 150), (250, 320), 7)
    r = E("return KG.P.edges.map(e => KG.node(e.a).label + KG.node(e.b).label + ':' + e.w).join(' ');"); ok(r == '01:4 12:2 02:7', f'Shift + przeciąganie tworzy krawędzie, wpisanie wagi ({r})')
    edge((250, 320), (500, 330)); ok(E("return [KG.P.nodes.length, KG.P.edges.length];") == [4, 4], 'przeciągnięcie w puste miejsce tworzy nowy wierzchołek z krawędzią'); pg.keyboard.press('Escape'); wait(30)
    pg.mouse.move(X(150), Y(150)); pg.mouse.down(); pg.mouse.move(X(170), Y(160), steps=3); pg.mouse.move(X(110), Y(210), steps=5); pg.mouse.up(); wait(40)
    r = E("const n = KG.byLabel('0'); return [n.x, n.y];"); ok(abs(r[0] - 108) <= 12 and abs(r[1] - 204) <= 12, f'przesuwanie wierzchołka (z siatką) {r}')
    pg.mouse.dblclick(X(r[0]), Y(r[1])); wait(60); pg.keyboard.press('Control+a'); pg.keyboard.type('S'); pg.keyboard.press('Enter'); wait(40); ok(E("return !!KG.byLabel('S');"), 'dwuklik na wierzchołku zmienia nazwę')
    E("KG.ui.bottom('algo'); KG.P.run = { algo: 'dijkstra' }; KG.render();"); wait(80)
    pg.click('#bottomBody [data-pick="src"]'); wait(30); pg.mouse.click(X(r[0]), Y(r[1])); wait(60); ok(E("return KG.node(KG.P.run.src).label;") == 'S', 'wybór startu algorytmu klikając 🎯 i wierzchołek')
    pg.click('#bottomBody [data-pl="run"]'); wait(100); pg.click('#bottomBody [data-pl="play"]'); wait(40)
    i0 = E("return KG.player.i;"); pg.click('#bottomBody [data-pl="next"]'); wait(40); i1 = E("return KG.player.i;"); pg.keyboard.press('ArrowLeft'); wait(40); i2 = E("return KG.player.i;")
    ok(i1 == i0 + 1 and i2 == i0, f'odtwarzacz: krok w przód i wstecz ({i0} → {i1} → {i2})')
    ok(pg.locator('#bottomBody pre.pc span.cur').count() == 1 and pg.locator('#bottomBody .msg').inner_text() != '', 'podświetlony wiersz pseudokodu i opis kroku')
    pg.click('#bottomBody [data-pl="last"]'); wait(60); r = pg.locator('#bottomBody .res').inner_text(); ok('S=0' in r and '2=6' in r, f'wynik Dijkstry w panelu ({r[:60]})')
    E("KG.ed.select([KG.P.edges[0].id]);"); pg.keyboard.press('Delete'); wait(40); ok(E("return [KG.P.edges.length, KG.player.has()];") == [3, False], 'Delete usuwa krawędź i kończy animację')
    pg.keyboard.press('Control+z'); wait(40); ok(E("return KG.P.edges.length;") == 4, 'Ctrl+Z przywraca')
    pg.click('#left [data-gp="directed"]'); wait(40); ok(E("return KG.P.directed;"), 'przełącznik „skierowany”')
    E("KG.ui.bottom('repr');"); wait(60); ok(pg.locator('#bottomBody table.mx td').count() == 16, 'macierz sąsiedztwa 4×4')
    E("KG.ui.bottom('props');"); wait(60); ok('spójny' in pg.locator('#bottomBody').inner_text(), 'właściwości grafu')

    print('5. Automat w edytorze i panele')
    E("KG.app.newProject(null, 'dfa'); await new Promise(r => setTimeout(r, 80)); KG.P.view = { x: 0, y: 0, z: 1 }; KG.ed.applyView();")
    pg.mouse.dblclick(X(150), Y(200)); wait(50); pg.mouse.dblclick(X(400), Y(200)); wait(50)
    edge((150, 200), (400, 200), 'a'); edge((400, 200), (400, 200)); pg.keyboard.press('Control+a'); pg.keyboard.type('a,b'); pg.keyboard.press('Enter'); wait(40)
    E("KG.ed.select([KG.byLabel('q1').id]);"); pg.check('#insp [data-np="accept"]'); wait(40)
    r = E("return [KG.byLabel('q0').start, KG.byLabel('q1').accept, KG.P.edges.map(e => e.label).join('|')];"); ok(r == [True, True, 'a|a,b'], f'stany, przejścia, pętla i stan akceptujący {r}')
    E("KG.ui.bottom('sim');"); wait(60); pg.fill('#bottomBody [data-k="word"]', 'abba'); pg.press('#bottomBody [data-k="word"]', 'Enter'); wait(60); pg.click('#bottomBody [data-pl="last"]'); wait(60)
    ok('AKCEPTUJE' in pg.locator('#bottomBody .verdict').inner_text(), 'symulacja słowa abba → akceptuje')
    pg.fill('#bottomBody [data-k="word"]', 'ba'); pg.click('#bottomBody [data-pl="sim"]'); wait(40); pg.click('#bottomBody [data-pl="last"]'); wait(60); ok('ODRZUCA' in pg.locator('#bottomBody .verdict').inner_text(), 'słowo ba → odrzuca (brak przejścia)')
    E("KG.ui.bottom('tests');"); wait(50)
    for w in ['a', 'b', 'ab']: pg.fill('#bottomBody [data-k="newword"]', w); pg.press('#bottomBody [data-k="newword"]', 'Enter'); wait(50)
    ok(E("return KG.P.words.map(w => w.w + (w.exp ? '+' : '-')).join(' ');") == 'a+ b- ab+', 'testy słów: dodawanie i wyniki')
    E("KG.ui.bottom('trans');"); wait(40); pg.click('#bottomBody [data-tr="complete"]'); wait(60); ok(E("return KG.P.nodes.some(n => n.label === '⊥');"), 'dodanie stanu pułapki')
    pg.click('#bottomBody [data-tr="min"]'); wait(100); r = E("return [KG.P.nodes.length, KG.au.accepts('abba'), KG.au.accepts('ba')];"); ok(r == [3, True, False], f'minimalizacja z panelu {r}')

    print('6. Druk oszczędzający tusz')
    r = E("""const out = {}; for (const tp of KG.TEMPLATES) { KG.app.newProject(tp); let frames = [null]; if (tp.mode === 'graph') { const a = KG.algo(KG.P.run.algo); frames = a.run(KG.P, KG.P.run).frames; } for (const f of [frames[Math.floor(frames.length / 2)], frames.at(-1)]) { const svg = KG.svg({ mono: true, frame: f }); const cols = new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{3,6})"/g)].map(x => x[1].toLowerCase())); const bad = [...cols].filter(c => { const n = c.length === 4 ? c.slice(1).split('').map(h => parseInt(h + h, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return Math.max(...n) - Math.min(...n) > 12; }); if (bad.length) out[tp.id] = bad.join(','); } } return out;""")
    ok(not r, f'tylko czerń, biel i szarości (także w trakcie algorytmu): {r}')
    E("KG.ui.printDlg(); document.querySelector('[data-o=\"mono\"][data-v=\"true\"]').click();"); r = E("const s = document.querySelector('.modal .thumb').innerHTML; return !/#16a34a|#f59e0b/i.test(s) && /#000/.test(s);"); ok(r, 'podgląd druku w wersji czarno-białej'); E("KG.ui.closeModal(); KG.prefs.printOpts = null;")

    print('7. Eksporty i importy')
    files = {}
    def export_all(k, prefix):
        tpl(k); E("KG.ui.runAlgo && !KG.isAuto() && KG.ui.runAlgo(); KG.player.pause(); KG.player.goto(KG.player.frames.length - 1);")
        ids = E("return KG.io.formats().map(f => f.id);")
        for i, fid in enumerate(ids):
            if i and i % 6 == 0: home(); tpl(k); E("!KG.isAuto() && KG.ui.runAlgo(); KG.player.pause(); KG.player.goto(KG.player.frames.length - 1);")
            with pg.expect_download(timeout=30000) as dl:
                E(f"const f = KG.io.formats().find(x => x.id === '{fid}'); await f.run({{ scale: 1, title: true, mono: false, frame: true }});")
            d = dl.value; path = os.path.join(OUT, prefix + fid + KG_EXT(fid)); d.save_as(path); files[prefix + fid] = path
        return ids
    KG_EXT = lambda fid: {'ksg': '.CappySimGraph', 'png': '.png', 'svg': '.svg', 'pdf': '.pdf', 'docx': '.docx', 'pptx': '.pptx', 'md': '.md', 'dot': '.dot', 'jff': '.jff', 'graphml': '.graphml', 'txt': '.txt', 'csv': '.csv'}[fid]
    g_ids = export_all('cities', 'g-'); home(); a_ids = export_all('endab', 'a-')
    for k, path in files.items(): ok(os.path.getsize(path) > 100, f'{k}: {os.path.getsize(path)} B')
    from pypdf import PdfReader
    ok(len(PdfReader(files['g-pdf']).pages) == 2, 'PDF: rysunek + macierz')
    import docx
    dd = docx.Document(files['g-docx']); txt = '\n'.join(p.text for p in dd.paragraphs); ok('Mapa miast' in txt and len(dd.tables) == 1 and 'Dijkstra' in txt and '720' in txt, 'DOCX grafu: rysunek, macierz, wynik i pseudokod algorytmu')
    dd = docx.Document(files['a-docx']); ok(len(dd.tables) == 2, 'DOCX automatu: tabela przejść i testy słów')
    import pptx
    ok(len(pptx.Presentation(files['g-pptx']).slides) == 2, 'PPTX: 2 slajdy')
    home()
    def reopen(k, name):
        with open(files[k], 'rb') as fh: data = list(fh.read())
        return E(f"await KG.io.openFile(new File([new Uint8Array({json.dumps(data)})], '{name}')); return [KG.P.mode, KG.P.kind, KG.P.nodes.length, KG.P.edges.length, KG.P.directed, KG.P.weighted, KG.P.weighted ? KG.P.edges.reduce((s, e) => s + e.w, 0) : 0];")
    ref = [ 'graph', 'dfa', 9, 15, False, True, 3505 ]
    for k, nm in [('g-ksg', 'x.CappySimGraph'), ('g-txt', 'x.txt'), ('g-dot', 'x.dot'), ('g-graphml', 'x.graphml'), ('g-csv', 'x.csv')]:
        r = reopen(k, nm); ok(r == ref, f'import {nm}: {r}')
    r = E(RUN + "return run('dijkstra', 'Szczecin').dist.Lublin;"); ok(r == 720, 'po imporcie CSV Dijkstra nadal daje 720')
    r = reopen('a-jff', 'x.jff'); ok(r[:4] == ['auto', 'nfa', 3, 3], f'import JFLAP (.jff) {r[:4]}'); ok(E("return ['ab', 'bab', 'ba'].map(w => KG.au.accepts(w));") == [True, True, False], 'automat z JFLAP działa')
    r = E("KG.app.newProject(KG.template('tminc')); const x = KG.io.toJFF(); const P = KG.io.fromJFF(x); KG.app.loadProject(P); return [KG.P.kind, KG.au.tm('1011').out];"); ok(r == ['tm', '1100'], f'maszyna Turinga: eksport i import JFLAP {r}')
    r = E("const P = KG.io.fromText('A -> B 3\\nB -> C 4\\nA -> C 10'); return [P.directed, P.weighted, P.nodes.length, P.edges.length];"); ok(r == [True, True, 3, 3], f'graf z tekstu (strzałki i wagi) {r}')
    r = E("const P = KG.io.fromText('0 1 1\\n1 0 0\\n1 0 0'); return [P.directed, P.weighted, P.edges.length];"); ok(r == [False, False, 2], f'graf z macierzy sąsiedztwa {r}')

    print('8. LibreOffice')
    so = shutil.which('soffice') or shutil.which('libreoffice')
    if so:
        for k in ('g-docx', 'g-pptx', 'a-docx'):
            od = os.path.join(OUT, 'lo-' + k); shutil.rmtree(od, ignore_errors=True); os.makedirs(od, exist_ok=True)
            subprocess.run(f'{shlex.quote(so)} --headless --convert-to pdf --outdir {shlex.quote(od)} {shlex.quote(files[k])}', shell=True, capture_output=True, timeout=180)
            ok(any(f.endswith('.pdf') for f in os.listdir(od)), f'LibreOffice otwiera {k}')
    else: print('  – brak LibreOffice, pomijam')

    print('9. Język, motyw, start, adres z przykładem')
    E("KG.app.setLang('en');"); r = E("return [document.querySelector('[data-menu=file]').textContent, KG.algo('bfs').name()];"); ok(r[0] == 'File' and r[1].startswith('BFS – breadth'), f'interfejs po angielsku {r}'); E("KG.app.setLang('pl');")
    E("KG.app.theme();"); ok(E("return document.body.classList.contains('dark');"), 'ciemny interfejs'); E("KG.app.theme();")
    E("KG.ui.start();"); ok(pg.locator('.st-card').count() == E("return KG.TEMPLATES.length;"), 'ekran startowy z przykładami'); E("KG.ui.closeModal();")
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?template=mst&run=1&embed=1&lang=pl'); wait(1500)
    r = E("return [KG.P.title, KG.player.has(), document.body.classList.contains('embed')];"); ok(r[1] and r[2], f'adres ?template=…&run=1&embed=1 od razu uruchamia algorytm {r}')
    b.close()

errs = [e for e in errs if 'favicon' not in e]
ok(not errs, 'brak błędów w konsoli' + (': ' + '; '.join(errs[:5]) if errs else ''))
print('\nWynik:', 'OK' if not fails else f'BŁĘDY ({len(fails)})')
sys.exit(1 if fails else 0)

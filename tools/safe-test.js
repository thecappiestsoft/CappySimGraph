#!/usr/bin/env node
/* node tools/safe-test.js   Dane z pliku, importu, pamięci przeglądarki i adresu nie mogą stać się kodem: ani w aplikacji, ani w eksportach.
   Chrome lub Edge, bez internetu. Znacznik w danych próbuje tylko ustawić zmienną window.__zle. PLIK=dist/CappySimGraph.html sprawdza wersję w jednym pliku. */
'use strict';
const path = require('path'), { run, wait } = require('./browser.js'), ROOT = path.join(__dirname, '..');
const J = JSON.stringify, FILE = process.env.PLIK || 'index.html';
const Z = '"\'></text></style></script><img src=x onerror="window.__zle=1"><svg onload="window.__zle=1">';
const open = async (b, x = '') => { const T = await b.tab(b.page(FILE, 'nostart=1&lang=pl' + x)); await T.until('window.KG&&KG.P&&KG.app.ready'); return T; };
/** projekt, w którym każde pole niesie znacznik; m: graph, dfa, nfa, tm */
const bad = m => `(()=>{const Z=${J(Z)},m=${J(m)},auto=m!=='graph';const P={format:'KapiSimGraph',version:Z,title:'Tytuł'+Z,mode:auto?'auto':'graph',kind:auto?m:Z,directed:auto||Z,weighted:Z,allowLoops:Z,labels:Z,nodes:[],edges:[],words:[{w:'ab'+Z,exp:Z},{w:'',exp:null}],run:{algo:'dijkstra',src:'n0'+Z,dst:'n4'+Z},view:{x:Z,y:Z,z:Z}};
 for(let i=0;i<5;i++)P.nodes.push({id:'n'+i+Z,label:'w'+i+Z,x:i%2?100+i*120:String(100+i*120),y:i%3?200:'90',start:i===0?Z:undefined,accept:i===4?Z:undefined});P.nodes.push({id:'n5'+Z,label:'w5'+Z,x:Z,y:Z});
 [[0,1],[1,2],[2,3],[3,4],[0,2],[1,3],[2,4],[4,5],[0,1],[3,3]].forEach(([a,b],i)=>P.edges.push({id:'e'+i+Z,a:'n'+a+Z,b:'n'+b+Z,w:i===7?Z:i%3?i+1:String(i+1),label:m==='tm'?'a→b'+Z+',R | _→_,S':'ab'.charAt(i%2)+','+'b'.repeat(i%2)+Z}));return P})()`;
/** każda zakładka, algorytm, okno i eksport; zwraca, co się uruchomiło */
const tour = T => T.ev(`(async()=>{window.__zle=0;const w=ms=>new Promise(r=>setTimeout(r,ms)),E=KG.ed,U=KG.ui,out=[];window.print=()=>{};
 const md=()=>KG.io.toMarkdown().replace(/^(\x60{3,})\\n[^]*?\\n\\1$/gm,'');const mark='[onerror],[onload],[onclick]',chk=async(n,ms=12)=>{await w(ms);if(window.__zle||document.querySelector(mark))out.push(n);window.__zle=0;};
 const act=async(n,f,ms)=>{try{await f()}catch(e){out.push(n+': '+e.message)}await chk(n,ms)};
 await act('widok',()=>KG.render());const tabs=KG.isAuto()?['sim','tests','trans','table']:['algo','repr','props'];for(const t of tabs)await act('zakładka '+t,()=>{U.bottom(t);U.renderBottom()});
 for(const n of KG.P.nodes)await act('panel wierzchołka',()=>{E.select([n.id]);U.renderSide()});for(const e of KG.P.edges)await act('panel krawędzi',()=>{E.select([e.id]);U.renderSide()});E.select([]);
 const ev=s=>({target:document.querySelector(s),clientX:50,clientY:50});await act('menu wierzchołka',()=>U.contextMenu(ev('.kg-n')));await act('menu krawędzi',()=>U.contextMenu(ev('.kg-e')));await act('menu tła',()=>U.contextMenu({target:document.querySelector('#stage'),clientX:9,clientY:9}));U.closeMenus();E.select([]);
 await act('przeciąganie',()=>{const st=document.querySelector('#stage'),h=document.querySelector('.kg-n .hit'),r=h.getBoundingClientRect(),o={bubbles:true,shiftKey:true,button:0,pointerId:1};st.setPointerCapture=()=>{};h.dispatchEvent(new PointerEvent('pointerdown',{...o,clientX:r.x+9,clientY:r.y+9}));window.dispatchEvent(new PointerEvent('pointermove',{...o,clientX:r.x+99,clientY:r.y+99}));st.dispatchEvent(new PointerEvent('pointermove',{...o,clientX:r.x+99,clientY:r.y+99}));KG.render();E.cancel&&E.cancel();document.querySelector('#over').innerHTML=''});
 const X=(n,h)=>{const d=new DOMParser().parseFromString(h,'application/xml');if(d.querySelector('parsererror')||d.querySelector('img,[onload],[onerror]'))out.push('XML '+n);return d};
 const frames=async n=>{const L=KG.player.frames;for(const i of new Set([0,1,L.length>>1,L.length-1]))if(L[i])await act(n,()=>{KG.player.goto(i);U.renderBottom();X(n,KG.svg({frame:L[i],title:KG.P.title}))},2)};
 if(KG.isAuto()){for(const x of KG.P.words)await act('symulacja',async()=>{U.prepSim(x.w);U.bottom('sim');await frames('symulacja')});await act('słowa',()=>{U._words=KG.au.words(KG.P,4,20);U.bottom('tests');U.renderBottom()})}
 else{const run=KG.P.run,D=KG.P.directed;U.bottom('algo');for(const a of KG.ALGOS)for(const d of [false,true])await act('algorytm '+a.id,async()=>{KG.P.directed=d;KG.P.run={algo:a.id,src:run.src,dst:run.dst};U.renderBottom();if(KG.algoProblem(a,KG.P,KG.P.run))return;const r=a.run(KG.P,KG.P.run);KG.player.load(r.frames,{kind:'algo',result:r.result});await frames(a.id);if(/<(img|svg)/i.test(md()))out.push('Markdown '+a.id)},2);KG.P.directed=D;KG.P.run=run}
 for(const n of ['start','help','about','printDlg','genDlg','textDlg','regexDlg'])await act(n,()=>{U[n]()});for(const f of KG.io.formats())await act('okno '+f.id,()=>U.exportDlg(f.id));U.closeModal();
 for(const m of [false,true])X('SVG',KG.svg({mono:m,title:KG.P.title,frame:KG.player.frame()}));X('GraphML',KG.io.toGraphML());X('JFLAP',KG.io.toJFF());if(/<(img|svg)/i.test(md()))out.push('Markdown');
 if(KG.io.toDOT().split('\\n').some(l=>(l.match(/"/g)||[]).length%2))out.push('DOT');
 for(const [n,f] of [['Word','toDocx'],['PowerPoint','toPptx']])await act(n,async()=>{for(const [k,v] of Object.entries(await KG.readZip(await (await KG.io[f]({})).arrayBuffer())))if(/\\.(xml|rels)$/.test(k))X(n+' '+k,new TextDecoder().decode(v))});
 await act('druk',async()=>{KG.io.print({title:true,table:true,frame:true});await w(40);const f=[...document.querySelectorAll('iframe')].pop();f.contentWindow.print=()=>{};if(f.contentWindow.__zle||f.contentDocument.querySelector(mark))out.push('druk');await w(420)});
 return [...new Set(out)]})()`);
const quiet = async (T, ok, what) => { const r = await tour(T); ok(!r.length, what + (r.length ? ' | uruchomiło się lub popsuło: ' + r.join(', ').slice(0, 600) : '')); };
const file = (T, o, n = 'x.CappySimGraph') => T.ev(`KG.io.openFile(new File([typeof ${o}==='string'?${o}:JSON.stringify(${o})],${J(n)}))`);

run(ROOT, {
  async plik(b, ok) {
    const T = await open(b);
    for (const m of ['graph', 'nfa', 'tm']) { await file(T, bad(m)); await wait(100); ok(await T.ev('KG.P.nodes.length===6&&KG.P.edges.length===10&&KG.P.words.length===2'), `spreparowany plik (${m}) otwiera się`); await quiet(T, ok, `spreparowany plik (${m}) niczego nie uruchamia`); }
    await file(T, bad('graph')); await wait(100);
    ok(await T.ev(`(()=>{const P=KG.P,N=P.nodes;return P.run.src===N[0].id&&P.run.dst===N[4].id&&P.edges[2].a===N[2].id&&P.edges[2].b===N[3].id&&N[0].start===true&&N.every(n=>/^\\w[\\w-]*$/.test(n.id))})()`), 'zmienione identyfikatory: krawędzie, start i cel nadal pasują');
    ok(await T.ev(`KG.P.nodes[0].label===${J('w0' + Z)}&&KG.P.title===${J('Tytuł' + Z)}`), 'nazwy zostają bez zmian');
    ok(await T.ev(`(()=>{const f=o=>JSON.stringify([o.nodes,o.edges,o.words,o.run,o.title]);return f(KG.normalize(JSON.parse(KG.app.serialize())))===f(KG.P)})()`), 'ponowne otwarcie niczego już nie zmienia');
    await T.ev('KG.change(()=>{KG.P.nodes[0].x+=5});KG.undo();KG.redo()'); await quiet(T, ok, 'cofnij i ponów');
    await T.ev('KG.app.autosave()'); await wait(900); await T.reload(); await T.until('window.KG&&KG.app.ready'); ok(await T.ev('KG.P.nodes.length') === 6, 'autozapis wczytany');
    await file(T, J('{"format":"KapiSimGraph","mode":"constructor","kind":"toString","__proto__":{"zle":1},"nodes":[{"id":"__proto__","label":"A","x":1,"y":1,"__proto__":{"zle":1}},{"id":"constructor","label":7,"x":99,"y":1}],"edges":[{"id":"constructor","a":"__proto__","b":"constructor","w":2},{"id":"constructor","a":"constructor","b":"__proto__","w":"3"},null,5],"words":"x","run":{"algo":"constructor","src":"__proto__"}}')); await wait(100);
    ok(await T.ev(`({}).zle===undefined&&KG.P.zle===undefined&&KG.P.nodes[0].zle===undefined&&KG.P.nodes.length===2&&KG.P.edges.length===2&&KG.P.edges[0].id!==KG.P.edges[1].id&&KG.P.mode==='graph'&&KG.P.run.src===KG.P.nodes[0].id&&KG.P.nodes[1].label==='7'`), 'klucze typu __proto__ nie zmieniają obiektów');
  },
  async import(b, ok) {
    const T = await open(b), X = Z.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), D = Z.replace(/"/g, "'");
    for (const [n, src] of [['a.txt', `A${D.replace(/ /g, '')} B 5\nB "C ${D}" 2`], ['a.csv', `;A${D};B\nA${D};0;1\nB;1;0`], ['a.dot', `digraph "G${D}" {\n "A${D}" -> "B" [label="3"];\n}`], ['a.graphml', `<graphml><key id="l${X}" attr.name="label"/><key id="w" attr.name="weight"/><graph edgedefault="directed"><node id="a${X}"><data key="l${X}">A${X}</data></node><node id="b"/><edge source="a${X}" target="b"><data key="w">${X}</data></edge></graph></graphml>`], ['a.jff', `<structure><type>fa</type><automaton><state id="0${X}" name="q${X}"><x>${X}</x><y>1</y><initial/></state><state id="1" name="r"><x>90</x><y>1</y><final/></state><transition><from>0${X}</from><to>1</to><read>a${X}</read></transition></automaton></structure>`]]) { await file(T, J(src), n); await wait(100); ok(await T.ev(`KG.P.nodes.some(n=>n.label.includes('onerror'))&&KG.P.edges.length>0`), 'import ' + n); await quiet(T, ok, 'import ' + n + ' niczego nie uruchamia'); }
  },
  async wstawianie(b, ok) { // drugi poziom: nawet dane, które ominęły sprawdzanie na wejściu, są zabezpieczone przy wstawianiu
    const T = await open(b); for (const m of ['graph', 'nfa', 'tm']) { await T.ev(`(()=>{const P=${bad(m)};P.view=null;if(P.mode==='auto')P.nodes.forEach((n,i)=>{n.accept=i===4});KG.player.clear(true);KG.P=P;KG.ed.sel.clear();KG.render()})()`); await quiet(T, ok, `widok, okna i eksporty bez sprawdzania na wejściu (${m})`); }
  },
  async pamiec(b, ok) {
    const T = await open(b); await T.ev(`(()=>{const Z=${J(Z)};localStorage.setItem('kapisimgraph.prefs',JSON.stringify({lang:Z,tab_graph:Z,tab_auto:Z,genKind:Z,genN:Z,regex:Z,simWord:Z,speed:Z,seen:true,dark:Z,snap:Z,expOpts:{scale:Z,mono:Z},printOpts:{paper:Z,orient:Z},lastExport:Z}));localStorage.setItem('kapisimgraph.recent',JSON.stringify([{title:'x'+Z,at:Z,n:Z,data:'{'},Z,null,{title:{}}]));localStorage.setItem('kapisimgraph.autosave',JSON.stringify(${bad('graph')}));Storage.prototype.setItem=()=>{}})()`);
    await T.reload(); await T.until('window.KG&&KG.app.ready'); await quiet(T, ok, 'spreparowane ustawienia, autozapis i lista ostatnich'); await T.ev('KG.app.openRecent(0)'); ok(await T.ev('KG.P.nodes.length') === 6, 'uszkodzony wpis z listy ostatnich nie psuje projektu');
    const e = encodeURIComponent(Z).replace(/'/g, '%27'), V = await b.tab(b.page(FILE, `nostart=1&lang=${e}&template=dfa01&tab=${e}&word=${e}&algo=${e}&src=${e}&run=1`)); await V.until('window.KG&&KG.app.ready'); await wait(500); await V.ev('KG.player.pause()'); await quiet(V, ok, 'spreparowany adres'); ok(await V.ev(`KG.lang==='pl'||KG.lang==='en'`), 'język tylko z listy');
  },
  async zgodnosc(b, ok) { // zwykłe pliki otwierają się bez zmian
    const T = await open(b); const r = await T.ev(`(()=>{const out=[],s=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v);const all=[...KG.TEMPLATES.map(x=>x.make()),...KG.GEN().map(([k])=>KG.generate(k,7,{directed:true,weighted:true}))];
      all.forEach(P=>{P=JSON.parse(JSON.stringify(P));P.view={x:1.5,y:-2,z:0.7};P.wlasne={x:[1,{y:2}]};if(P.nodes[0]){P.nodes[0].label='ż < "&\\'';P.nodes[0].nowe=[1];P.nodes[0].x=-3.25}if(P.edges[0])P.edges[0].w=-2.5;const q=KG.normalize(JSON.parse(JSON.stringify(P)));for(const k of new Set([...Object.keys(P),...Object.keys(q)]))if(s(P[k])!==s(q[k]))out.push(P.title+' '+k+' '+s(P[k])+' => '+s(q[k]))});return out})()`); ok(!r.length, 'wszystkie przykłady i generatory bez zmian ' + r.join('\n').slice(0, 900));
    await file(T, `({format:'KapiSimGraph',nodes:[{id:1,label:'A',x:'10',y:20},{id:'wierzchołek 2',label:5,x:200,y:20},{label:'bez id'},{id:1,label:'powtórka'}],edges:[{a:1,b:'wierzchołek 2',w:'4'},{a:1,b:'brak'}],run:{algo:'bfs',src:'wierzchołek 2'},weighted:true})`); await wait(100); ok(await T.ev(`KG.P.nodes.length===2&&KG.P.edges.length===1&&KG.P.edges[0].b===KG.P.nodes[1].id&&KG.P.run.src===KG.P.nodes[1].id&&KG.P.nodes[0].x===10&&KG.P.edges[0].w===4`), 'stary plik z liczbami, spacjami i polskimi znakami w identyfikatorach');
    ok(await T.ev(`(()=>{const P=KG.newProject('graph');P.title='T';P.directed=P.weighted=true;P.nodes=[{id:'a',label:'a\\\\\\\\b',x:0,y:0},{id:'b',label:'c d',x:9,y:9}];P.edges=[{id:'e',a:'a',b:'b',w:3,label:''}];const q=KG.normalize(KG.io.fromDOT(KG.io.toDOT(P)));return q.nodes.map(n=>n.label).join()===P.nodes.map(n=>n.label).join()&&q.edges.length===1&&q.edges[0].w===3})()`), 'eksport i import DOT z ukośnikiem w nazwie');
  }
});

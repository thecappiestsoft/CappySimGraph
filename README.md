# 🦫 CappySimGraph

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappySimGraph na CappySoft.pl](https://cappysoft.pl/2026/12/18/cappysimgraph/)

**Grafy i automaty z symulacją, w przeglądarce.** Rysujesz graf myszą, wybierasz algorytm i oglądasz krok po kroku, jak działa. Przy każdym kroku widać kolory na rysunku, podświetlony wiersz pseudokodu i zawartość kolejki, stosu albo tablicy odległości. W drugim trybie budujesz automaty skończone i maszyny Turinga i sprawdzasz, jak czytają słowa.

Program jest pomyślany dla uczniów (algorytmika, matura z informatyki, olimpiady) i nauczycieli. Działa bez instalacji i bez internetu. Jest podpięty do kursu **CappyPasta – Algorytmy**.

👉 **Uruchom:** otwórz `index.html` albo jednoplikową wersję `dist/CappySimGraph.html`.

---

## 🕸️ Grafy

### Rysowanie
- **Dwuklik** w puste miejsce dodaje wierzchołek. **Shift + przeciągnij** od wierzchołka do wierzchołka tworzy krawędź; jest też osobne narzędzie ↗️. Przeciągnięcie krawędzi w puste miejsce tworzy od razu nowy wierzchołek.
- Grafy mogą być **skierowane** albo nieskierowane, **ważone** albo nie, z pętlami i krawędziami wielokrotnymi. Wierzchołki są nazywane 0, 1, 2… albo A, B, C….
- Wierzchołki układasz w kole, w siatce, warstwami albo automatycznie („sprężyny”).
- **Generator**: graf losowy, pełny Kₙ, cykl, ścieżka, gwiazda, drzewo binarne, siatka, dwudzielny Kₘ,ₙ, graf Petersena.
- Zakładki **macierz sąsiedztwa, listy sąsiedztwa i lista krawędzi**; graf możesz też wpisać jako tekst.
- **Właściwości**:
  - stopnie i gęstość,
  - spójność, cykle, drzewo,
  - graf dwudzielny, pełny, regularny,
  - droga albo cykl Eulera.

### 14 algorytmów krok po kroku
| Grupa | Algorytmy |
|---|---|
| Przeszukiwanie | BFS (wszerz), DFS (w głąb, z czasami wejścia i wyjścia oraz wykrywaniem cykli), spójne składowe |
| Najkrótsze drogi | Dijkstra, Bellman–Ford (ujemne wagi, wykrywa ujemny cykl), A* (z heurystyką odległości), Floyd–Warshall (macierz z zaznaczonymi poprawkami) |
| Drzewa i sieci | Prim, Kruskal (zbiory rozłączne), maksymalny przepływ Edmondsa–Karpa (z minimalnym przekrojem) |
| Kolejność i kolory | sortowanie topologiczne (Kahn), kolorowanie zachłanne (Welsh–Powell), test dwudzielności, droga Eulera (Hierholzer) |

Każdy krok ma opis słowny, podświetlony wiersz pseudokodu, stan struktur danych i kolory na rysunku: przetwarzany, w kolejce, gotowy, droga, odrzucony. Krokami można iść w przód i w tył (⏪ ⏩, strzałki ← →) albo odtwarzać je z wybraną szybkością. Start i cel wybierasz z listy albo klikając 🎯 i wierzchołek.

## 🤖 Automaty i maszyna Turinga
- **DFA i NFA (z przejściami ε)**. Stan początkowy ma strzałkę, akceptujący jest otoczony podwójnym kółkiem. Na strzałce symbole oddziela się przecinkami.
- **Symulacja słowa**: krok po kroku widać przeczytaną część słowa, bieżące stany i użyte przejścia, a na końcu werdykt.
- **Testy słów**: lista słów z oczekiwanym wynikiem, zaznaczonymi niezgodnościami i podglądem najkrótszych akceptowanych słów.
- **Przekształcenia**:
  - NFA → DFA (konstrukcja podzbiorów, z tabelą),
  - **minimalizacja DFA** (podział na klasy równoważności, z krokami),
  - stan pułapka,
  - dopełnienie języka,
  - **wyrażenie regularne → NFA** (konstrukcja Thompsona: `|` albo `+`, `*`, `?`, nawiasy).
- **Tabela przejść** z kontrolą poprawności: czy automat jest deterministyczny i zupełny.
- **Maszyna Turinga**:
  - reguły w zapisie `czytaj→pisz,ruch` (`1→0,L`, `_` to pusta komórka, kilka reguł na strzałce oddziela się `|`);
  - taśma z głowicą krok po kroku;
  - wykrywanie zapętlenia.

## Gotowe przykłady
- Grafy:
  - 🗺️ mapa miast (Dijkstra),
  - 🌊 BFS i DFS,
  - 🌲 sieć światłowodów (Kruskal),
  - 📚 plan nauki (sortowanie topologiczne),
  - 🎨 plan egzaminów (kolorowanie),
  - ✏️ domek jednym pociągnięciem (Euler),
  - 💧 wodociąg (maksymalny przepływ),
  - 🧭 robot w magazynie (A*).
- Automaty:
  - parzysta liczba jedynek,
  - liczby dwójkowe podzielne przez 3,
  - NFA „kończy się na ab”,
  - automat z kawą.
- Maszyny Turinga: +1 w systemie dwójkowym, palindromy.

Adres `index.html?template=cities&run=1` otwiera przykład i od razu uruchamia jego algorytm (`&algo=prim&src=A&dst=F` wybiera algorytm i wierzchołki; parametry można też podać po `#`). Z `&embed=1` program działa w trybie osadzonym w kursie CappyPasta – Algorytmy: nie zapisuje projektu ani listy ostatnich, a Esc zamyka okno laboratorium.

## Zapis, eksport, import i druk

| Rodzaj | Formaty |
|---|---|
| Projekt | **`.CappySimGraph`** (JSON) z autozapisem i listą ostatnich projektów |
| Obrazy | PNG, SVG, z bieżącym krokiem animacji |
| Dokumenty | PDF (rysunek i tabela), **Word – sprawozdanie** (rysunek, macierz albo tabela przejść, testy słów, wynik i pseudokod algorytmu), PowerPoint, Markdown |
| Inne programy | **Graphviz DOT**, **GraphML** (yEd, Gephi), **JFLAP `.jff`** (automaty i maszyny Turinga), lista krawędzi, macierz sąsiedztwa CSV |
| Import | `.CappySimGraph`, DOT, GraphML, JFLAP, lista krawędzi lub macierz (`.txt`), CSV |

**🖨️ Druk** obejmuje rysunek, opcjonalnie macierz albo tabelę przejść i bieżący krok algorytmu z opisem. Tryb **🖤 oszczędzania tuszu** daje czarne linie i białe tła, a stany algorytmu rozróżnia grubością i przerywaniem linii oraz odcieniami szarości. Jest on widoczny w podglądzie.

## Skróty

| Klawisz | Działanie |
|---|---|
| V / N / E / D | narzędzie: zaznacz / wierzchołek / krawędź / gumka |
| dwuklik, F2 | nowy wierzchołek; zmiana nazwy, wagi albo symboli |
| Shift + przeciągnij | nowa krawędź / przejście |
| Del | usuń |
| Ctrl+C / X / V, Ctrl+A | schowek, zaznacz wszystko |
| Ctrl+Z / Ctrl+Y | cofnij / ponów |
| ← / → | krok animacji wstecz / dalej |
| kółko, spacja + przeciągnij; Ctrl + kółko | przesuwanie; powiększenie |
| Ctrl+0 | pokaż całość |
| Ctrl+S / O / E / P | zapisz / otwórz / eksport / druk |

## Budowa

Czysty JavaScript bez bibliotek i bez kroku budowania.

- `js/kapi-office.js`: wspólny moduł CappyOffice (DOCX, PDF, PPTX, XLSX, ZIP, BMP, druk), podłączony w `js/office.js`; nie zmieniać w aplikacji
- `js/model.js`: projekt (graf albo automat), sąsiedztwo, historia
- `js/render.js`: rysowanie wierzchołków, stanów, krawędzi prostych, łukowych i pętli, stany algorytmu, SVG
- `js/algos.js`: 14 algorytmów jako listy klatek (pseudokod, kolory, struktury danych)
- `js/auto.js`: automaty skończone, konstrukcje (podzbiory, minimalizacja, Thompson), maszyna Turinga
- `js/templates.js`: przykłady, generatory, układanie wierzchołków
- `js/player.js`: odtwarzacz klatek
- `js/editor.js`: plansza, narzędzia, edycja w miejscu
- `js/io.js`: eksporty i importy (DOT, GraphML, JFLAP, tekst, CSV), raporty, druk
- `js/ui.js`, `js/panels.js`: interfejs, panel algorytmu i automatu
- `js/app.js`: start, zapis, autozapis, logo
- `tools/test.py`: testy w Chromium (Playwright):
  - wyniki algorytmów porównane ze sobą (Dijkstra = Floyd = Bellman–Ford = A*, Prim = Kruskal) i z oczekiwanymi;
  - automaty: równoważność NFA, DFA i minimalnego DFA na wszystkich słowach do długości 6; regex; maszyna Turinga;
  - mysz i panele;
  - druk czarno-biały;
  - eksporty i importy w obie strony;
  - LibreOffice
- `tools/safe-test.js`: spreparowany plik, import, autozapis, ustawienia i adres niczego nie uruchamiają w aplikacji ani w eksportach, a zwykłe pliki otwierają się bez zmian (`node tools/safe-test.js`, bez bibliotek, potrzebny Chrome lub Edge)
- `tools/bundle.js`: wersja w jednym pliku `dist/CappySimGraph.html`

```
pip install playwright pypdf python-docx python-pptx
python -m playwright install chromium
python tools/test.py
```

## Źródła

- T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, *Wprowadzenie do algorytmów*, PWN (wyd. ang. *Introduction to Algorithms*, MIT Press): BFS, DFS, Dijkstra, Bellman–Ford, Floyd–Warshall, Prim, Kruskal, sortowanie topologiczne, przepływy.
- E. W. Dijkstra, *A note on two problems in connexion with graphs*, Numerische Mathematik 1, 1959.
- P. E. Hart, N. J. Nilsson, B. Raphael, *A Formal Basis for the Heuristic Determination of Minimum Cost Paths*, IEEE Trans. SSC 4(2), 1968 (A*).
- J. Edmonds, R. M. Karp, *Theoretical improvements in algorithmic efficiency for network flow problems*, Journal of the ACM 19(2), 1972.
- A. B. Kahn, *Topological sorting of large networks*, Communications of the ACM 5(11), 1962; D. J. A. Welsh, M. B. Powell, *An upper bound for the chromatic number of a graph*, The Computer Journal 10(1), 1967; C. Hierholzer, 1873 (droga Eulera).
- R. J. Wilson, *Wprowadzenie do teorii grafów*, PWN.
- J. E. Hopcroft, R. Motwani, J. D. Ullman, *Wprowadzenie do teorii automatów, języków i obliczeń*, PWN: DFA, NFA, konstrukcja podzbiorów, minimalizacja, wyrażenia regularne, maszyna Turinga.
- K. Thompson, *Regular expression search algorithm*, Communications of the ACM 11(6), 1968.
- A. M. Turing, *On Computable Numbers, with an Application to the Entscheidungsproblem*, Proc. London Math. Society, 1936.
- Formaty: Graphviz DOT Language, GraphML Primer (graphml.graphdrawing.org), JFLAP (jflap.org).
- Podstawa programowa kształcenia ogólnego – informatyka (zakres rozszerzony): grafy, algorytmy na grafach, automaty.

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappySimGraph/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.

## Licencja

Kod: [MIT](LICENSE). © 2026 [CappySoft.pl](https://cappysoft.pl)

## Dostępność

Stan dostępności (WCAG 2.2 AA) opisuje [DOSTEPNOSC.md](DOSTEPNOSC.md).

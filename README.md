# Globo terrestre

Globo 3D interattivo con carta fisica e politica sovrapponibili, in una sola pagina HTML statica: nessun server, nessuna compilazione, nessun servizio esterno a parte i caratteri Google Fonts.

## Pubblicare su GitHub Pages

1. Crea un nuovo repository su GitHub (es. `globo`) e carica **tutto il contenuto di questa cartella** nella radice, compreso il file `.nojekyll`.
2. Nel repository apri **Settings → Pages**.
3. In *Build and deployment* scegli **Deploy from a branch**, ramo `main`, cartella `/ (root)`, poi **Save**.
4. Dopo un minuto il globo è online su `https://<tuo-utente>.github.io/globo/`.

Per provarlo in locale, apri la cartella con un qualunque server statico (per esempio l'estensione Live Server di VS Code). Se apri `index.html` con un doppio clic non funziona, perché il browser blocca il caricamento dei file di dati.

## Struttura

| Percorso | Contenuto |
|---|---|
| `index.html` | pagina, stile e logica |
| `img/fisica.jpg` | carta fisica 4096×2048 (fasce altimetriche, ombreggiatura, ghiacciai, fondali anche polari) |
| `img/rilievo.png` | mappa delle altitudini usata per il rilievo 3D |
| `data/paesi.json` | Stati e territori (TopoJSON) con nome italiano, popolazione, status |
| `data/idrografia.json` | fiumi e laghi principali (TopoJSON) |
| `data/etichette.json` | mari, oceani, catene montuose, regioni, vette, capitali |
| `vendor/` | librerie incluse localmente: globe.gl (three.js), d3-geo, d3-array, topojson-client |

Le librerie sono nel repository, non caricate da CDN, così il sito non smette di funzionare se un servizio esterno cambia.

## Aggiornare i confini

I dati politici vengono da Natural Earth 5.2, scala 1:50 milioni. Quando esce una nuova versione, scarica `ne_50m_admin_0_countries.geojson` da <https://github.com/nvkelso/natural-earth-vector/tree/master/geojson>, poi rigenera il file con [mapshaper](https://github.com/mbloch/mapshaper) (`npm i -g mapshaper`):

```
mapshaper ne_50m_admin_0_countries.geojson \
  -each 'n=NAME_IT||NAME, en=NAME, iso=ISO_A3_EH!="-99"?ISO_A3_EH:ADM0_A3, sov=SOVEREIGNT, ty=TYPE, cont=CONTINENT, sub=SUBREGION, pop=POP_EST, popy=POP_YEAR, mc=MAPCOLOR7, lr=LABELRANK, lx=LABEL_X, ly=LABEL_Y, fc=FCLASS_ISO, a3=ADM0_A3' \
  -filter-fields n,en,iso,sov,ty,cont,sub,pop,popy,mc,lr,lx,ly,fc,a3 \
  -simplify 40% keep-shapes \
  -o data/paesi.json format=topojson quantization=100000
```

Poi aggiorna la versione citata in *Fonti e note* dentro `index.html`.

## Fonti e licenze

- **Natural Earth**: confini, nomi, capitali, idrografia, nomi geografici. Dominio pubblico. Confini *de facto*.
- **NASA**: Blue Marble Shaded Relief and Bathymetry, per i fondali, e rilievo altimetrico. Dominio pubblico.
- **Natural Earth**, anche per la carta fisica: batimetrie delle regioni polari (oltre 75°, dove i dati NASA si fermano), ghiacciai e piattaforme glaciali antartiche.
- **globe.gl / three.js** (MIT), **d3-geo / d3-array / topojson-client** (ISC).

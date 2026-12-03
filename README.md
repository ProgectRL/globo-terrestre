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
| `data/paesi.json` | Stati e territori (TopoJSON, scala 1:10 milioni) con nome italiano, popolazione, status |
| `data/idrografia.json` | fiumi e laghi (TopoJSON, scala 1:10 milioni), con il livello di zoom da cui compaiono |
| `data/etichette.json` | mari, oceani, catene montuose, regioni, vette, capitali; città, fiumi e laghi con nome |
| `vendor/` | librerie incluse localmente: globe.gl (three.js), d3-geo, d3-array, topojson-client |
| `strumenti/prepara-dati.js` | script che rigenera i dati da Natural Earth (non serve al sito) |

Le librerie sono nel repository, non caricate da CDN, così il sito non smette di funzionare se un servizio esterno cambia.

Confini, coste, fiumi e rive dei laghi sono disegnati come linee vettoriali sopra il globo, quindi restano nitidi a ogni ingrandimento. I fiumi minori e i nomi di città, fiumi e laghi compaiono man mano che ci si avvicina, secondo i livelli di zoom indicati da Natural Earth.

## Aggiornare i dati

I dati vengono da Natural Earth 5.2, scala 1:10 milioni. Quando esce una nuova versione, scarica da <https://github.com/nvkelso/natural-earth-vector/tree/master/geojson> in una cartella a parte questi file:

- `ne_10m_admin_0_countries.geojson`
- `ne_10m_rivers_lake_centerlines.geojson` e `ne_10m_rivers_europe.geojson`
- `ne_10m_lakes.geojson` e `ne_10m_lakes_europe.geojson`
- `ne_10m_populated_places_simple.geojson`

Poi, con [mapshaper](https://github.com/mbloch/mapshaper) installato (`npm i -g mapshaper`):

```
node strumenti/prepara-dati.js <cartella con i file scaricati>
```

Lo script riscrive `data/paesi.json` e `data/idrografia.json` e aggiorna in `data/etichette.json` solo città, fiumi e laghi; mari, regioni, vette e capitali restano come sono. I nomi italiani dei grandi fiumi extraeuropei, che Natural Earth non fornisce, sono in una tabella dentro lo script.

Poi aggiorna la versione citata in *Fonti e note* dentro `index.html`.

## Fonti e licenze

- **Natural Earth**: confini, nomi, capitali, idrografia, nomi geografici. Dominio pubblico. Confini *de facto*.
- **NASA**: Blue Marble Shaded Relief and Bathymetry, per i fondali, e rilievo altimetrico. Dominio pubblico.
- **Natural Earth**, anche per la carta fisica: batimetrie delle regioni polari (oltre 75°, dove i dati NASA si fermano), ghiacciai e piattaforme glaciali antartiche.
- **globe.gl / three.js** (MIT), **d3-geo / d3-array / topojson-client** (ISC).

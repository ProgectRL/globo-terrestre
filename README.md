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
| `img/fisica-8k.jpg`, `img/fisica.jpg` | carta fisica 8192×4096 per gli schermi grandi e 4096×2048 per telefoni e schede grafiche modeste (fasce altimetriche, ombreggiatura, ghiacciai, fondali) |
| `img/rilievo-4k.png`, `img/rilievo.png` | mappa delle altitudini usata per il rilievo 3D, 4096×2048 e 2048×1024 |
| `img/luna.jpg` | carta della Luna 1024×512 (CGI Moon Kit del NASA Scientific Visualization Studio, immagini del Lunar Reconnaissance Orbiter) |
| `data/paesi.json` | Stati e territori (TopoJSON, scala 1:10 milioni) con nome italiano, popolazione, status |
| `data/idrografia.json` | fiumi e laghi (TopoJSON, scala 1:10 milioni), con il livello di zoom da cui compaiono |
| `data/etichette.json` | mari, oceani, catene montuose, regioni, vette, capitali; città, fiumi e laghi con nome |
| `vendor/` | librerie incluse localmente: globe.gl (three.js), d3-geo, d3-array, topojson-client |
| `strumenti/prepara-dati.js` | script che rigenera i dati da Natural Earth (non serve al sito) |
| `strumenti/prepara-fisica.py` | script che rigenera carta fisica e rilievo da ETOPO1 e Natural Earth (non serve al sito) |
| `manifest.webmanifest` | nome e icone per chi salva il sito sulla schermata Home di un telefono Android |
| `img/icona-*.png` | icone: 180 px per iPhone, 192 e 512 px per Android (anche nella versione ritagliabile a cerchio), 32 px per la scheda del browser |
| `strumenti/prepara-icone.py` | script che ridisegna le icone dalla carta fisica (non serve al sito) |
| `strumenti/prepara-citta.js` | script che prepara i nomi delle città e le capitali dei territori, con le correzioni a mano (non serve al sito) |
| `strumenti/prova-ricerca.js` | prove della ricerca di Stati e città e delle capitali, da lanciare con `node strumenti/prova-ricerca.js` dopo aver toccato la ricerca o `data/etichette.json` (non serve al sito) |
| `strumenti/prova-astronomia.js` | prove dei calcoli di Sole e Luna, da lanciare con `node strumenti/prova-astronomia.js` dopo averli toccati (non serve al sito) |

Le librerie sono nel repository, non caricate da CDN, così il sito non smette di funzionare se un servizio esterno cambia.

Confini, coste, fiumi e rive dei laghi sono disegnati come linee vettoriali sopra il globo, quindi restano nitidi a ogni ingrandimento. I fiumi minori e i nomi di città, fiumi, laghi, mari, regioni e vette compaiono man mano che ci si avvicina, secondo i livelli di zoom indicati da Natural Earth.

### Sole e stagioni

Il globo è illuminato dal Sole nella sua posizione reale, ricalcolata ogni 15 secondi dall'orologio del dispositivo: il lato in ombra si scurisce, con una fascia di crepuscolo e una tinta calda vicino al confine tra giorno e notte. La posizione viene dalle formule approssimate dell'*Astronomical Almanac* (errore di circa un centesimo di grado), scritte direttamente in `index.html`, senza servizi esterni.

Intorno al globo si vedono l'asse di rotazione terrestre con il piano dell'equatore, l'asse e il piano dell'eclittica (l'orbita della Terra), l'angolo di circa 23,4° tra i due assi e il raggio del Sole che cade sul punto in cui il Sole è allo zenit. Questi elementi sfumano quando ci si avvicina al globo. Nel pannello si può scegliere un altro giorno e un'altra ora, saltare agli equinozi e ai solstizi dell'anno, e guardare il globo dalla parte del Sole oppure di lato, con i due assi affiancati.

### Luna

La Luna gira intorno al globo nella sua posizione reale ed è illuminata dal Sole: la metà illuminata guarda sempre il Sole, e le fasi nascono dalla posizione della Luna rispetto alla Terra, senza essere disegnate a parte. La posizione viene dalle serie di Jean Meeus (*Astronomical Algorithms*, cap. 47), scritte anch'esse in `index.html`; gli istanti delle fasi coincidono con quelli pubblicati entro due minuti. Come per il Sole, distanza e dimensioni sono simboliche: la Luna vera sta a circa 60 raggi terrestri. Intorno al globo si vede l'orbita, tratteggiata, inclinata di circa 5° sul piano dell'eclittica, con i due nodi in cui lo attraversa. La Luna rivolge alla Terra sempre la stessa faccia, disegnata con la carta lunare della NASA.

Nel pannello un riquadro mostra la Luna come appare in cielo dal punto toccato sul globo, o cercato per nome (Roma finché non si sceglie nulla), con lo zenit in alto: fase, parte illuminata, altezza e direzione, oppure «sotto l'orizzonte». Nell'emisfero australe la falce appare capovolta. I pulsanti delle quattro fasi portano all'istante di Luna nuova, primo quarto, Luna piena e ultimo quarto della lunazione in corso; *Vista dalla Luna* mostra la Terra, che da lassù ha la fase opposta.

Chi modifica i calcoli di Sole e Luna può provarli con `node strumenti/prova-astronomia.js`: lo script li confronta con gli esempi di Meeus, con le fasi di gennaio 2024, con l'eclissi dell'8 aprile 2024 e con le 50 fasi del 2026 pubblicate dallo U.S. Naval Observatory.

### Sulla schermata Home del telefono

Su iPhone (Safari: Condividi → Aggiungi alla schermata Home) e su Android (Chrome: menu → Aggiungi a schermata Home) il sito si salva con il nome «Globo» e un'icona propria: il globo con la carta fisica, il lato in ombra e l'asse dorato inclinato di 23,4°, su fondo blu notte. Aperto dall'icona, occupa tutto lo schermo senza la barra del browser. Le icone si ridisegnano con `python strumenti/prepara-icone.py` (servono numpy e Pillow), per esempio dopo aver cambiato la carta fisica.

La carta fisica è la texture fissa del globo; la carta politica, i laghi, il reticolato e lo Stato scelto stanno su uno strato trasparente appena sopra. La carta politica è un'immagine a parte, fusa con lo strato dalla scheda grafica: spostare il cursore Fisica/Politica non ridisegna nulla e resta fluido. La pagina sceglie l'immagine da 8192×4096 solo se la scheda grafica la supporta, lo schermo è grande e il dispositivo ha almeno 4 GB di memoria.

## Aggiornare i dati

I dati vengono da Natural Earth 5.2, scala 1:10 milioni. Quando esce una nuova versione, scarica da <https://github.com/nvkelso/natural-earth-vector/tree/master/geojson> in una cartella a parte questi file:

- `ne_10m_admin_0_countries.geojson`
- `ne_10m_rivers_lake_centerlines.geojson` e `ne_10m_rivers_europe.geojson`
- `ne_10m_lakes.geojson` e `ne_10m_lakes_europe.geojson`
- `ne_10m_geography_marine_polys.geojson`, `ne_10m_geography_regions_polys.geojson`, `ne_10m_geography_regions_points.geojson` e `ne_10m_geography_regions_elevation_points.geojson`

Poi, con [mapshaper](https://github.com/mbloch/mapshaper) installato (`npm i -g mapshaper`):

```
node strumenti/prepara-dati.js <cartella con i file scaricati>
```

Lo script riscrive `data/paesi.json` e `data/idrografia.json` e aggiorna in `data/etichette.json` fiumi, laghi, mari, regioni e vette. Mari, regioni e vette già presenti conservano la loro posizione. I nomi italiani dei grandi fiumi extraeuropei, che Natural Earth non fornisce, sono in una tabella dentro lo script.

### Città e capitali

Serve un solo file, `ne_10m_populated_places.geojson` (19 MB, dalla stessa cartella di Natural Earth; non la versione `_simple`, che non ha i nomi italiani):

```
node strumenti/prepara-citta.js <ne_10m_populated_places.geojson>
node strumenti/prova-ricerca.js
```

Lo script riscrive in `data/etichette.json` le città e le capitali dei territori. I nomi italiani di Natural Earth vengono da Wikidata e non sono sempre buoni: le eccezioni, riviste a mano, sono nelle tabelle in cima allo script. Le capitali degli Stati sovrani restano come sono, perché alcune in Natural Earth sono superate: sono state confrontate con Wikidata il 23 dicembre 2026 e corrette a mano. Nei dati, `r` è il ruolo della città dove le sedi sono più d'una, `a` gli altri nomi con cui la si può cercare, `z` il livello di zoom da cui compare.

### Carta fisica

Per rifare la carta fisica servono anche `ne_10m_glaciated_areas.geojson` e `ne_10m_antarctic_ice_shelves_polys.geojson`, nella stessa cartella, e il modello ETOPO1 della NOAA a passo di 2 primi, circa 117 MB:

<https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.nc?altitude%5B(-90.0):2:(90.0)%5D%5B(-180.0):2:(180.0)%5D>

Poi, con Python e i pacchetti numpy, scipy e Pillow:

```
python strumenti/prepara-fisica.py <file etopo180.nc> <cartella con i file Natural Earth>
```

Lo script riscrive le quattro immagini in `img/`. I colori delle fasce altimetriche sono gli stessi della legenda in `index.html`: se li cambi in un posto, cambiali anche nell'altro.

Poi aggiorna la versione citata in *Fonti e note* dentro `index.html`.

## Fonti e licenze

- **Natural Earth**: confini, nomi, capitali, idrografia, nomi geografici. Dominio pubblico. Confini *de facto*.
- **NOAA**: ETOPO1, altitudini e fondali della carta fisica e del rilievo 3D. Dominio pubblico.
- **Natural Earth**, anche per la carta fisica: linea di costa, laghi, ghiacciai e piattaforme glaciali antartiche.
- **NASA Scientific Visualization Studio**: carta della Luna dal [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), con le immagini del Lunar Reconnaissance Orbiter. Riusabile citando la fonte.
- **globe.gl / three.js** (MIT), **d3-geo / d3-array / topojson-client** (ISC).

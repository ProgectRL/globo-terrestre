# La Luna e le sue fasi — progetto

Data: 5 dicembre 2026. Riguarda `index.html`, `README.md` e una nuova immagine `img/luna.jpg`.

## Scopo

Aggiungere al globo la Luna nella sua posizione reale, illuminata dal Sole. Le fasi non si disegnano: sono l'effetto della luce del Sole e della posizione della Luna rispetto alla Terra, come nella realtà. Chi guarda deve poter capire perché la Luna cambia aspetto, e vedere com'è in cielo, in un momento dato, da un punto della Terra che sceglie.

La Luna segue lo schema già usato per il Sole: posizione calcolata nella pagina dall'orologio del dispositivo, nessun servizio esterno, distanza simbolica, spiegazioni nel pannello.

## Obiettivi

- Luna 3D intorno al globo, nella direzione vera, illuminata dal Sole: la metà illuminata guarda sempre il Sole.
- Orbita della Luna disegnata come anello, inclinata di circa 5° sul piano dell'eclittica, con i due nodi, cioè i punti in cui attraversa quel piano.
- Riquadro nel pannello con la Luna come la si vede dal punto toccato sul globo (Roma finché non si tocca nulla): fase, inclinazione della parte illuminata rispetto all'orizzonte, altezza e direzione, oppure «sotto l'orizzonte».
- Pulsanti delle quattro fasi principali della lunazione in corso, che portano al loro istante, come quelli di equinozi e solstizi.
- Pulsante «Vista dalla Luna»: il globo visto da dove sta la Luna, per vedere la fase della Terra, complementare a quella della Luna.
- Dati nel pannello e spiegazione «Come leggere la Luna».

## Fuori dal progetto

- Eclissi: l'ombra della Luna sul globo e l'ombra della Terra sulla Luna. Il calcolo scelto è abbastanza preciso per aggiungerle in seguito.
- Distanza e dimensioni in scala: la Luna sta a circa 60 raggi terrestri e il globo diventerebbe un puntino.
- Librazione (la piccola oscillazione della faccia visibile), rifrazione dell'atmosfera, luce della Luna sul lato notturno della Terra.
- Posizione dell'utente da GPS: il punto si sceglie toccando il globo.

## Da evitare

- Fasi disegnate a parte, come icone, staccate dalla geometria: tradirebbero il senso del lavoro.
- Orari delle fasi sbagliati di decine di minuti presentati come esatti.
- Una Luna che copre il globo o il Sole e ingombra la vista da vicino.

## Vincoli

- Pagina statica in un solo file: nessuna compilazione, nessuna dipendenza nuova, three.js solo attraverso le classi ricavate da globe.gl (`T3`), come già oggi.
- Deve restare leggera sui telefoni: calcoli e ridisegni solo quando cambiano il momento, il punto scelto o la vista.
- Testi in italiano, con lo stesso tono e la stessa cura delle fonti del resto della pagina.

## Approcci considerati

| Scelta | Alternative | Decisione |
|---|---|---|
| Come nascono le fasi | icona della fase nel pannello · Luna 3D illuminata dal Sole | **Luna illuminata dal Sole**: la fase vista dalla Terra è giusta a qualunque distanza simbolica, perché la luce del Sole arriva parallela. Approvato. |
| Distanza | in scala (60 raggi terrestri) · simbolica | **Simbolica**, come il Sole: in scala il globo diventerebbe un puntino. Approvato. |
| Precisione | formule brevi dell'*Astronomical Almanac* (circa 0,3°, orari delle fasi sbagliati fino a un'ora) · serie di Meeus, *Astronomical Algorithms* cap. 47 (circa 10″) | **Meeus**: costa solo una tabella di numeri e dà l'ora delle fasi a pochi minuti. Approvato. |
| Da dove guarda il riquadro | sempre dall'Italia · dal punto toccato sul globo · posizione del dispositivo | **Dal punto toccato**, con Roma se non si è toccato nulla: mostra che dall'emisfero australe la falce è capovolta, senza chiedere permessi di posizione. Scelto da Lodovico. |

## Come funziona

### Calcolo

- Posizione geocentrica della Luna con Meeus cap. 47 (ELP-2000/82 ridotta): longitudine e latitudine eclittiche, distanza. Nutazione trascurata: si annulla nella differenza tra le longitudini di Luna e Sole, che è ciò che decide le fasi. ΔT (circa 69 s) come costante.
- Da eclittiche a equatoriali con l'ε già calcolato in `astro()`; punto con la Luna allo zenit come per il Sole: latitudine = declinazione, longitudine = ascensione retta − tempo siderale di Greenwich.
- Angolo di fase e frazione illuminata (Meeus cap. 48); crescente se la longitudine della Luna supera quella del Sole di meno di 180°.
- Dal punto scelto: altezza e azimut, con la correzione di parallasse (fino a circa 1° per la Luna); angolo della parte illuminata (Meeus 48.5) meno l'angolo parallattico (Meeus 14.1), per orientare il disco con lo zenit in alto.
- Istanti delle fasi: si cerca quando la differenza di longitudine Luna − Sole vale 0°, 90°, 180°, 270°, con poche iterazioni come fa `istante()` per equinozi e solstizi (velocità media relativa circa 12,19° al giorno).
- Ricalcolo con il Sole, ogni 15 secondi in tempo reale o a ogni spostamento dei cursori.

### Luna nella scena

- Sfera di raggio circa 0,11 raggi terrestri su un'orbita di raggio circa 1,7 raggi terrestri: fra il bordo del piano dell'eclittica (1,45) e il Sole (1,95), così alla Luna nuova la Luna sta fra la Terra e il Sole, e non lo copre.
- Materiale proprio, che non dipende dalle luci della scena: luminosità data dalla direzione del Sole (`SOLE.dir`), terminatore morbido, lato in ombra appena visibile (luce cinerea), così la sagoma resta leggibile. Resta giusta anche con «Giorno e notte» spento.
- Superficie da `img/luna.jpg`; la faccia rivolta alla Terra è sempre la stessa (rotazione sincrona), nord lunare verso il polo dell'eclittica.
- Anello dell'orbita, sottile e argenteo, nel piano inclinato di 5,145° sull'eclittica, con il nodo ascendente alla longitudine Ω di Meeus (che arretra in 18,6 anni); due puntini sui nodi.
- Visibilità come per assi ed eclittica: sfuma avvicinandosi al globo; si attenua quando sta fra la camera e il globo, con la stessa regola del Sole, così la «Vista dalla Luna» non è coperta dalla Luna stessa.

### Pannello

Nuova sezione «Luna» subito dopo «Sole e stagioni». Usa il momento scelto in quella sezione (`T`, «Adesso», cursori del giorno e dell'ora).

```
 Luna
 [x] Luna e orbita
 ┌──────────┐  Vista da: Italia
 │  disco   │  41,9° N, 12,5° E
 │  lunare  │  Gibbosa crescente, illuminata al 78%
 └──────────┘  Alta 35° sull'orizzonte, verso sud-est
 [Luna nuova] [Primo quarto] [Luna piena] [Ultimo quarto]   ← data sotto il nome
 Età             9,3 giorni dalla Luna nuova
 Luna allo zenit 12,4° N, 87,1° E (India)
 Distanza        368 410 km
 [Vista dalla Luna]
 ▸ Come leggere la Luna
```

- Riquadro: tela di circa 140 px (nitida sugli schermi ad alta densità), disegnata pixel per pixel come una sfera vista da lontano, con la carta lunare, il terminatore e lo zenit in alto. Sotto l'orizzonte il disco resta disegnato ma spento, con la scritta «ora è sotto l'orizzonte».
- Punto scelto: quello che la scheda dello Stato mostra come «Punto scelto», cioè il punto toccato, o il punto dell'etichetta se lo Stato è cercato per nome; in mare aperto vale lo stesso. Prima di ogni scelta: Roma, 41,9° N, 12,5° E.
- Pulsanti delle fasi: la lunazione che contiene il momento scelto, dalla Luna nuova precedente alla successiva, così premere un pulsante non cambia i pulsanti. Ogni pulsante porta al suo istante e mette «momento scelto». Per non far saltare i pulsanti al mese prima quando il momento è proprio una Luna nuova, una Luna nuova calcolata entro un paio di minuti dopo il momento conta come già avvenuta.
- «Luna e orbita» accende e spegne solo la Luna 3D e l'anello; riquadro e dati restano.
- Nomi delle fasi: le quattro principali entro ±6° dalla loro differenza di longitudine (circa mezza giornata), altrimenti falce crescente, gibbosa crescente, gibbosa calante, falce calante.
- «Vista dalla Luna»: vola sopra il punto con la Luna allo zenit, a una distanza oltre l'orbita.
- «Come leggere la Luna»: metà sempre illuminata; la fase è la parte illuminata che vediamo dalla Terra; mese sinodico di 29,5 giorni contro i 27,3 di un giro completo; orbita inclinata e perché le eclissi capitano solo vicino ai nodi; falce capovolta nell'emisfero australe; Terra e Luna viste da fuori mostrano quasi la stessa fase, e dalla Luna la Terra ha la fase opposta.

### Testi e fonti

- «Fonti e note»: Meeus, *Astronomical Algorithms*, 2ª ed., cap. 47, 48 e 14; precisione e limiti (librazione e rifrazione trascurate, distanza e dimensioni simboliche); carta lunare NASA.
- `README.md`: sezione «Luna» accanto a «Sole e stagioni» e riga di `img/luna.jpg` nella tabella.

### Immagine

`img/luna.jpg`: `lroc_color_poles_1k.jpg` del CGI Moon Kit del NASA Scientific Visualization Studio, dati del Lunar Reconnaissance Orbiter, 1024×512, 139 KB, riusabile liberamente citando la fonte. Si scarica solo dopo il via di Lodovico.

## Verifica

- Calcolo, con uno script nella cartella temporanea che carica le funzioni della pagina: esempio 47.a di Meeus (12 aprile 1992, 0h TD: λ = 133,162655°, β = −3,229126°, Δ = 368 409,7 km), esempio 48.a (frazione illuminata 0,6786, angolo della parte illuminata 285,0°), esempio 49.a (Luna nuova del 18 febbraio 1977, 3h 37m 42s TD), più qualche fase del 2026–2027 confrontata con effemeridi pubblicate.
- Orientamento del riquadro: una falce crescente la sera in Italia ha la parte illuminata in basso a destra; dall'Australia appare capovolta.
- Nel browser: niente errori in console; Luna, orbita e riquadro coerenti fra loro con «Vista dal Sole», «Vista di lato», «Vista dalla Luna»; telefono (vista stretta) leggibile; nessun ridisegno continuo a scena ferma.

## Lasciato a chi costruisce

Colori, spessori e trasparenze esatti di Luna, anello e nodi, purché coerenti con assi ed eclittica; nomi interni delle funzioni; disposizione fine del riquadro nel pannello; come raccogliere la tabella dei termini di Meeus nel codice.

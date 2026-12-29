# ULTIMO GONG 2.0 – Fase 5: pugili italiani e internazionali

![Elenco dei pugili, scheda con il modello che gira, incontro libero, ring](img/fase5-pugili.jpg)

## Che cosa era stato chiesto e che cosa c'è adesso

| Il roster deve avere | Risultato |
| --- | --- |
| Pugili italiani | 13 |
| Pugili europei | 6 |
| Pugili messicani e americani | 4 messicani, 5 degli Stati Uniti |
| Pugili asiatici | 6 |
| Altre zone | 4 del Medio Oriente, 4 del resto del mondo |
| Campioni mondiali | 6: cinque campioni di categoria e il campione del mondo |

In tutto **48 pugili**, 26 dei quali nuovi, di 34 paesi, 5 mancini. Sono tutti inventati: nessun nome, volto o
somiglianza di persone vere.

| Ogni pugile deve avere | Come |
| --- | --- |
| Aspetto e modello 3D | Corpo, volto, capelli, barba, pantaloncini, scarpe e guardia suoi |
| Nazionalità | Città e paese, con la bandiera |
| Categoria di peso | Dal peso misurato sul suo modello: da piuma a massimi |
| Altezza (e allungo) | Misurati sul modello |
| Stile di combattimento | Nove: stilista, incontrista, picchiatore, incalzatore, demolitore, velocista, illusionista, incassatore, completo |
| Potenza, velocità, resistenza, tecnica | Calcolate da quello che fa davvero sul ring |
| Intelligenza artificiale individuale | Un piano di gara, reazioni e cose che impara di te |

## Le schede: numeri veri

I quattro valori non sono scritti a mano. Escono dai numeri con cui il pugile combatte: quanto pesano i suoi colpi,
quanto presto arrivano, quanto spesso li tira, quanta salute e quanto fiato ha, quanto reagisce, legge e finta. Sono
confrontati tra pugili dello stesso livello, e una barra più alta di 8 punti vuol dire che il numero sotto è davvero
più alto: c'è una prova automatica che lo controlla. Il «valore» in grande è il punto della carriera in cui lo si
incontra lungo la strada (da 50 a 95).

## Come ragionano

- **All'inizio della ripresa** c'è chi ti studia mezzo minuto, chi parte a razzo, chi cresce piano.
- **Quando è ferito** c'è chi si scatena, chi si chiude, chi scappa e chi resta lucido.
- **Con il punteggio in mano** c'è chi amministra e chi vuole chiudere; chi è sotto, verso la fine, si gioca tutto.
- **Ti impara**: da che parte schivi, dove tieni la guardia, quanti colpi tiri di fila, se entri sempre dritto.
- **Sfrutta le corde** e, se ti vede barcollare, viene a chiudere.

Durante l'incontro una riga sotto il suo nome dice che cosa sta pensando; all'angolo Ada ti dice che cosa ha capito
di te. Le abitudini di ognuno sono scritte anche nella sua scheda, sotto «Come ragiona».

## Sulla mappa

Ci sono 25 sfide nuove: 21 pugili nelle sette zone e 4 campioni di categoria nella zona del mondo. I 21 sono
facoltativi: non servono per andare avanti. I quattro campioni servono solo dopo il titolo mondiale: battuti tutti, si apre il
campione dei campioni, e con lui l'atto della leggenda ([fase 8](FASE-8.md)). Chi vince guadagna la borsa e una seduta di
allenamento; come dopo ogni incontro vinto, la voce gira e gli avversari successivi si preparano di più.

## Le due pagine nuove, dalla palestra

- **Pugili**: l'elenco, per zona. Chi non hai ancora incontrato è un'ombra. La scheda mostra il modello che gira (si
  ruota con il dito), misure, stile, valori, come ragiona, il colpo firma e la sua storia.
- **Incontro libero**: scegli chi sta nei due angoli tra quelli che hai battuto, oppure il tuo pugile contro uno di
  loro; tre o cinque riprese. Non tocca la carriera: niente borsa, niente record, il salvataggio resta identico.

## Prove

| Prova | Esito |
| --- | --- |
| `node --test tests/*.test.mjs` (18 gruppi) | 284 prove, 0 fallite |
| Pagine nuove nel browser (dal telefono piccolo al tablet, verticale e orizzontale) | Tutto dentro lo schermo, nessun errore |
| Incontro libero fino al verdetto, con i due angoli, e abbandonato a metà | Carriera invariata |
| Riga del pensiero dell'avversario, anche mancino e in orizzontale | Non copre niente |
| Profilo Android emulato (tocco) e browser da PC (tastiera) | Si parte e si combatte; non sono dispositivi veri |

## Equilibrio

- I nove avversari di casa sono come prima (60 incontri per casella: scarti entro il margine della misura).
- Le sfide facoltative sono alla portata di un giocatore medio; i campioni di categoria sono difficili (un medio ne
  vince circa la metà, un esperto sempre).
- Vulcano e Falco, i campioni di Messico e Medio Oriente, erano diventati più duri di 7-9 punti: ritoccati, ora
  sono entro 1 punto dalla versione precedente per un giocatore medio.

## Da sapere

- Il primo scaricamento del gioco cresce da circa 9,8 a 14,1 MB (corpi e ritratti dei nuovi).
- Non ancora provato su un iPhone vero né compilato con Xcode (serve un Mac).

## I quattordici arrivati dopo

I pugili sono diventati **62**, di 42 paesi. Dieci sono sfidanti facoltativi, ognuno con la sua città sulla mappa: non servono
per andare avanti, e chi ha già vinto tutto li trova come incontri nuovi.

| Zona | Pugile | Città | Categoria | Come combatte |
| --- | --- | --- | --- | --- |
| Europa | Marionetta | Praga | leggeri | illusionista: più di tre colpi su dieci non partono |
| Messico | Talpa | Puebla | piuma | demolitore basso e fitto, sempre sotto |
| Messico | L'Ancora | Veracruz | supermedi | incassatore: fermo, e la corda si tira piano |
| Stati Uniti | Murale | Atlanta | welter | completo: sopra, sotto, sopra |
| Stati Uniti | Spazzaneve | Minneapolis | mediomassimi | incalzatore: avanti piano, senza fermarsi mai |
| Medio Oriente | Gambetto | Erevan | leggeri | illusionista a mani basse, ti regala un pezzo |
| Medio Oriente | Nodo | Isfahan | piuma | incalzatore mancino, tanti colpi leggeri |
| Asia | Arciere | Ulan Bator | welter | stilista da lontano, un destro che aspetta |
| Resto del mondo | Sarto | Dakar | supermedi | completo: ti prende le misure, poi taglia |
| Resto del mondo | Domino | San Juan | welter | demolitore che ricorda che cosa hai già tirato |

Gli altri quattro sono le **leggende**: Campana (Buenos Aires), Baleniere (Nuuk), Aquilone (Calcutta) e Il Ritratto
(Montevideo), l'uomo della fotografia appesa nella palestra di Ada. Si incontrano nell'ultimo atto della carriera, raccontato in
[FASE-8](FASE-8.md); prima di allora nell'elenco restano ombre.

| Contro una leggenda, alla sua tappa, con tutto allenato (200 incontri) | Giocatore medio | Esperto |
| --- | --- | --- |
| Campana | 71% | 100% |
| Baleniere | 70% | 100% |
| Aquilone | 66% | 100% |
| Il Ritratto | 56% | 100% |

- I 48 di prima non sono cambiati: stessi dati, stesse schede, stessi incontri (318 rifatti uguali colpo per colpo). La linea con
  cui si calcolano le schede resta quella dei primi 48, così nessun numero si muove quando arriva qualcun altro.
- Il file dei corpi che si scarica al primo incontro con uno di loro passa da 1,66 a 2,56 MB; i ritratti da 2,2 a 2,8 MB. Tutto il gioco: da 12,9 a 14,5 MB.

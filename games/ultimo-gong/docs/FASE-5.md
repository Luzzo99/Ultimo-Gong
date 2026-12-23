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

Ci sono 25 sfide nuove: 21 pugili facoltativi nelle sette zone e 4 campioni di categoria nella zona del mondo. Non
servono per andare avanti. Chi li batte guadagna la borsa e una seduta di allenamento; come dopo ogni incontro vinto,
la voce gira e gli avversari successivi si preparano di più.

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

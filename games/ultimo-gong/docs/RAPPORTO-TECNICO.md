# ULTIMO GONG – Rapporto tecnico prima del progetto 2.0

Stato fotografato: commit `49ff4ee`, versione 1. Quel commit è il backup: da lì si torna alla
prima versione quando si vuole. Il gioco risponde a
<https://luzzo99.github.io/Ultimo-Gong/>, pubblicato dal ramo `claude/nifty-brahmagupta-4ozl9v`.
Il lavoro 2.0 avviene sul ramo dedicato `claude/ultimo-gong-2.0` e passa sul sito solo a fase
finita e provata.

## 1. Che cosa c'è oggi

| Area | Funzionalità esistenti |
| --- | --- |
| Incontro | Diretti, ganci, montanti e colpi al corpo con le due mani, caricati e finte; schivata a destra e a sinistra con tempo perfetto; guardia alta e parata; sei combinazioni; colpo speciale; fiato, grinta, stordimento; conteggio e rialzata; angolo tra i round con tre scelte; tre giudici |
| Avversari | 9, su 3 circuiti, ciascuno con ritmo, sequenze, colpo firma e battute proprie |
| Allenamento | 4 esercizi: sacco, colpitori, corda, schivate |
| Carriera | Quattro statistiche, borse, 15 oggetti di equipaggiamento, storia con finale |
| Pugile | 4 corporature, capelli, barba, carnagione, divisa |
| Luoghi | Porto, mercato, teatro e palestra, con pubblico animato |
| Audio | Musica, colpi e folla sintetizzati dal gioco, nessun file registrato |
| Comandi | Tocco, tastiera, gamepad |
| Distribuzione | PWA installabile e offline, progetto Xcode, pagina privata su claude.ai |

## 2. Come è fatto

- **Motore**: JavaScript a moduli e three.js r187, senza compilazione. Tutto il gioco è in
  `web/` (6,8 MB, 80 file) e gira da iOS 16.4.
- **Combattimento** (`sim.js`): simulazione a 120 passi al secondo, separata dalla grafica e
  riproducibile. Si prova da riga di comando, senza schermo.
- **Animazione** (`anim.js`, `rig.js`, `poses.js`, `ragdoll.js`): nessun filmato registrato.
  Pose, cinematica inversa, molle e caduta fisica calcolate in tempo reale.
- **Pugili** (`mesh.js`, `skin.js`, `fighter.js`): corpi MakeHuman (CC0) con una sola
  topologia, pelle e divise dipinte dal codice.
- **Immagine** (`stage.js`): luce HDR, bagliore, profondità di colore e quattro livelli di
  qualità che si adattano al telefono.
- **Salvataggi** (`career.js`): un solo formato, versione 1, sul dispositivo.

## 3. Misure di partenza

| Misura | Valore |
| --- | --- |
| Test automatici | 48 su 48 superati |
| Triangoli in un incontro | 293.000–340.000 |
| Oggetti disegnati per fotogramma | 36–42 |
| Triangoli per pugile | 61.000 |
| Texture della pelle | 1024 px corpo, 1024×2048 px testa |

![Versione 1 in verticale](img/v1-verticale.jpg)
![Versione 1 in orizzontale](img/v1-orizzontale.jpg)

Che cosa si vede nelle immagini:

- la telecamera è fissa, alta e di lato: in verticale il proprio pugile è tagliato dal bordo;
- schiena e spalle sono lisce, con pochi muscoli leggibili;
- la luce è calda e uniforme, le ombre sono molli e i piedi non toccano davvero il tappeto;
- il pubblico è fatto di figure quasi uguali e poco nitide;
- mancano tralicci, maxischermi, bordo ring, fotografi: non sembra un evento professionale;
- i due pugili girano su un binario automatico: nessuno decide dove andare.

## 4. Giudizio

### Solido, da conservare

- Nucleo del combattimento, con i suoi test.
- Scheletro, cinematica inversa e cadute.
- Catena dell'immagine e livelli di qualità.
- Funzionamento offline, salvataggi, audio.

### Da migliorare

| Parte | Perché | Fase |
| --- | --- | --- |
| Telecamera | Non è dietro il pugile e non si regola | 1 |
| Pelle e muscoli | Il corpo è liscio quando la schiena è in primo piano | 1 |
| Luci, ombre, arena, pubblico | Manca l'atmosfera da grande incontro | 1 |
| Movimento dei pugili | Pochi passi e poco peso | 1 e 2 |
| Opzioni | Nessun controllo della telecamera, nessun indicatore di fluidità | 1 |
| Avversari | 9 sono pochi per un mondo intero | 5 |

### Da costruire o ricostruire

| Parte | Stato attuale | Fase |
| --- | --- | --- |
| Difesa e gioco di gambe | Solo schivata laterale e guardia alta; distanza e posizione non esistono nella simulazione | 2 |
| Allenamento | Mancano speed bag, footwork e difesa; nessuna difficoltà crescente | 3 |
| Mappa mondiale | Assente | 4 |
| Editor del pugile | Solo scelte già pronte | 6 |
| Catalogo dell'equipaggiamento | Tre tipi di oggetto; mancano calze, fasce, accessori | 7 |
| Classifiche, tornei, titoli | Assenti | 8 |
| Formato dei salvataggi | La versione 1 scarta i campi che non conosce: serve una versione 2 con conversione | 9 |

## 5. Piano

Una fase alla volta: analisi, progetto, sviluppo, prove, correzioni, documentazione, rapporto.

1. Grafica e telecamera: **fatta**, [rapporto](FASE-1.md)
2. Combattimento e schivate: **fatta**, [rapporto](FASE-2.md); comandi rifatti dopo la consegna, [rapporto](COMANDI.md), poi portati a soli gesti, [rapporto](COMANDI-3.md), poi sei pugni, pugno caricato, deviazione, controller e prestazioni, [rapporto](COMANDI-4.md), poi un lato dello schermo per mano, [rapporto](COMANDI-5.md)
3. Minigiochi di allenamento: **fatta**, [rapporto](FASE-3.md)
4. Mappa mondiale: **fatta**, [rapporto](FASE-4.md)
5. Pugili
6. Crea il tuo pugile
7. Equipaggiamento
8. Carriera
9. Salvataggi e offline
10. Qualità e test

Il formato dei salvataggi cresce insieme alle fasi: ogni fase che aggiunge dati porta con sé
la propria conversione, e prima di convertire si tiene una copia del salvataggio precedente.

## 6. Rischi

| Rischio | Come si affronta |
| --- | --- |
| Più dettaglio, meno fluidità sull'iPhone | Ogni novità ha una versione leggera; il gioco scende di livello da solo; in Opzioni compare la fluidità misurata |
| Le prove qui girano su un computer senza scheda grafica | La fluidità reale va confermata su un iPhone |
| Perdere la carriera di chi già gioca | Conversione provata con salvataggi veri della versione 1 e copia di sicurezza |
| Marchi e persone reali | Solo pugili, marchi e grafiche originali |

## 7. Decisioni che restano a chi possiede il gioco

- **Acquisti premium**: servono un negozio e un conto per incassare. Fino ad allora il catalogo
  premium si vede ma non si compra.
- **App Store e Steam**: servono gli account da sviluppatore. Il progetto Xcode c'è già; per
  Steam si aggiunge un contenitore da computer.

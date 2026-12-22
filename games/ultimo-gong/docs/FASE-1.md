# ULTIMO GONG 2.0 – Fase 1: grafica e telecamera

![Un incontro al Teatro Imperiale](img/fase1-incontro.jpg)

## Che cosa era stato chiesto e che cosa c'è adesso

| Richiesta | Risultato |
| --- | --- |
| Visuale in terza persona dietro il pugile | La telecamera sta dietro le spalle del giocatore, in verticale e in orizzontale |
| Spalle e schiena ben visibili | Restano nell'inquadratura per tutto l'incontro, con muscoli scolpiti che si tendono nei colpi |
| Telecamera regolabile e rotabile | Quattro viste (dietro, spalla, dall'alto, di lato), rotazione, distanza, altezza e scelta della spalla, con dito, tastiera, mouse o gamepad. La scelta si salva |
| Inquadratura dinamica | Respira, segue la testa dell'avversario, arretra ai colpi forti, cambia regia per atterramenti, rialzate, angolo e finale. Si può spegnere |
| Modello del pugile più dettagliato | Rilievo dei muscoli, vene, pelle da fotografie, capelli a strati, guantoni, calzoncini e stivaletti nuovi |
| Luci, ombre, materiali, texture | Fari sul ring che seguono la ripresa, ombre a contatto con il tappeto, sudore, sfocatura dello sfondo |
| Animazioni di movimento realistiche | Passi veri con i piedi che si appoggiano, peso che si sposta, rotazione attorno all'avversario, rinculo, muscoli in tensione, stoffa che ondeggia |
| Arena da incontro professionale | Tralicci, fasci di luce, maxischermi con i nomi, tabelloni, fotografi, tavolo a bordo ring, pubblico più fitto e vario |
| La visuale non deve coprire l'avversario | Se i guantoni del giocatore finiscono davanti al volto dell'avversario, la telecamera gira attorno a loro fino a 11 gradi |

## Prima e dopo

Stesse scene, stessa posizione nel gioco.

Versione 1:

![Versione 1 in verticale](img/v1-verticale.jpg)

Fase 1:

![Fase 1 in verticale](img/fase1-verticale.jpg)

Versione 1:

![Versione 1 in orizzontale](img/v1-orizzontale.jpg)

Fase 1:

![Fase 1 in orizzontale](img/fase1-orizzontale.jpg)

## Misure

| Misura | Versione 1 | Fase 1 |
| --- | --- | --- |
| Test automatici | 48 su 48 | 67 su 67 |
| Triangoli in un incontro | 293.000–340.000 | 320.000–353.000 |
| Oggetti disegnati per fotogramma | 36–42 | 34–38 |
| Tempo per un'immagine, qualità minima | 639 ms | 763 ms |
| Tempo per un'immagine, qualità alta | 585 ms | 662 ms |
| Calcolo per fotogramma, esclusa la grafica | 0,4–0,5 ms | 0,5–0,7 ms |
| Peso del gioco | 6,8 MB | 7,2 MB |

I tempi vengono da un computer **senza scheda grafica**: servono solo per confrontare le due
versioni. Un'immagine costa fra il 13 e il 19 % in più. La velocità reale va letta su un iPhone.

**Volto dell'avversario in vista**, misurato con tutti e nove gli avversari, in verticale e in
orizzontale: in media dal 97 al 100 % con il pugile destro, dal 91 al 100 % con il mancino.

## Prove eseguite

- Test automatici: combattimento, carriera, esercizi, qualità adattiva, telecamera, movimento,
  visuale libera, copia senza rete.
- Carriera intera, dal primo incontro al titolo, giocata da un bot attraverso l'interfaccia:
  nove vittorie, nessun errore, memoria stabile.
- Comandi della telecamera con tocchi, mouse, tastiera e gamepad.
- Lezione, quattro esercizi, angolo, atterramento, rialzata, vittoria per KO e ai punti, sconfitta.
- Motore di Safari (WebKit, su Linux): apertura senza rete con la carriera, aggiornamento da una
  versione all'altra, invito alla schermata Home, un incontro completo.
- Copia senza rete in Chromium: sei situazioni, compresa la rete che cade a metà e un
  aggiornamento pubblicato solo in parte.
- Salvataggi su claude.ai con archivio simulato: dieci situazioni.

## Errori trovati e corretti

| Errore | Correzione |
| --- | --- |
| Il guantone del giocatore copriva il volto dell'avversario | Angolo più largo, guardia che segue l'altezza dell'avversario, telecamera che gira attorno ai guantoni |
| Il lampo di un colpo preso alla pancia si vedeva sulla schiena | Ora resta nascosto dal corpo |
| La rialzata dal tappeto era ripresa troppo da vicino | Nuova ripresa che arretra e sale |
| Spalle troppo alte in guardia e a riposo | Clavicole abbassate: torna la pendenza del collo |
| Occhi bianchi del vincitore, comandi visibili a incontro finito | Sguardo limitato, comandi nascosti |
| Le vertebre sembravano una cucitura | Rilievo attenuato |
| Volto di Tamburo troppo scuro | Tono della pelle e luce riflessa dal tappeto più chiari |

## Che cosa resta aperto

- **Fluidità su un iPhone vero: non verificata.** Dopo un incontro si legge in **Opzioni**, riga
  «Fluidità nell'ultimo incontro». Se il telefono fatica, il gioco abbassa da solo il dettaglio;
  a mano si sceglie **Opzioni > Grafica > Leggera**.
- Compilazione in Xcode e ascolto dell'audio: non verificati.
- I pugili si spostano ancora da soli: decidere dove andare è il cuore della Fase 2.

## Tornare indietro

La versione 1 è il commit `49ff4ee`. Il formato dei salvataggi non è cambiato: la carriera resta
valida in entrambe le versioni.

# ULTIMO GONG 2.0 – Fase 3: minigiochi di allenamento

> Questo è il rapporto della Fase 3 com'era alla consegna. Dopo, gli esercizi sono diventati undici, gli obiettivi 165 e i premi con le stelle sei;
> «Riflessi» si chiama di nuovo «Schivate». I quattro nuovi e le regole di oggi sono in [OATH-FASE-3.md](OATH-FASE-3.md).

![I sette esercizi](img/fase3-esercizi.jpg)

## Che cosa era stato chiesto e che cosa c'è adesso

La palestra aveva quattro esercizi, sempre uguali. Adesso sono sette, ognuno con cinque livelli.

| Richiesta | Esercizio | Come si gioca | Migliora |
| --- | --- | --- | --- |
| Sacco pesante: potenza e combinazioni | **Sacco** | Colpire quando il sacco torna, seguendo la serie scritta in alto. Finché la serie è pulita ogni colpo pesa di più | Potenza |
| Speed bag: velocità | **Pera veloce** | Due pollici, metà schermo per mano. Chi tiene il ritmo la fa accelerare | Velocità |
| Reflex trainer: riflessi e schivate | **Riflessi** | Schivare lontano dal guantone arancio, colpire dove si accende il verde, non muoversi sulle finte | Mascella |
| Corda: resistenza | **Corda** | Un tocco a ogni giro, due pollici insieme per il doppio salto. Chi inciampa perde fiato, e senza fiato la prova finisce | Fiato |
| Colpitori: precisione e combinazioni | **Colpitori** | Il colpo giusto quando il cerchio si chiude sul guanto di Ada. Dal terzo livello risponde: prima si schiva | Velocità e Potenza |
| Footwork: spostamenti | **Gambe** | Raggiungere i cerchi a terra con il joystick, prima che si stringano, senza restare fermi davanti ad Ada | Fiato e Velocità |
| Difesa: parate e contrattacchi | **Difesa** | Guardia alzata all'ultimo istante, bassa per i colpi al corpo, poi la risposta con la mano indicata | Mascella e Potenza |

| Ogni minigioco deve avere | Risultato |
| --- | --- |
| Obiettivi | Tre per livello, 105 in tutto, visibili prima, durante e dopo la prova |
| Punteggio | Punti per precisione, con un moltiplicatore da ×1 a ×4 dopo 6, 14 e 26 gesti riusciti di fila |
| Record | Uno per ogni livello di ogni esercizio, salvato con la carriera |
| Difficoltà crescente | Cinque livelli: Novizio, Dilettante, Professionista, Sfidante, Campione |
| Ricompense | Punti borsa per ogni stella nuova, quattro capi di attrezzatura che si ottengono solo con le stelle |
| Miglioramento delle statistiche | Ogni seduta fa crescere le qualità dell'esercizio, di più se il lavoro è preciso e il livello alto |

## Livelli e stelle

Ogni obiettivo raggiunto è una stella. Il primo è sempre il punteggio, e **apre il livello successivo**.
Le stelle restano: si possono prendere una per volta, in prove diverse.

| Esercizio | Secondo e terzo obiettivo al livello 1 | Al livello 5 |
| --- | --- | --- |
| Sacco | 19 serie pulite, 8 colpi pesanti | 14 serie più lunghe, 18 colpi pesanti |
| Pera veloce | 48 colpi, 135 al minuto | 115 colpi, 245 al minuto |
| Riflessi | 8 schivate perfette, reazione entro 620 millesimi | 17 perfette, entro 430 |
| Corda | 20 salti di fila, 60 % di fiato alla fine | 12 doppi salti, 20 % di fiato |
| Colpitori | 20 combinazioni pulite, 9 di fila | 13 combinazioni più lunghe, 8 schivate |
| Gambe | 26 cerchi al volo, 26 di fila | 20 al volo, non più di 2 colpi presi |
| Difesa | 7 parate, 9 contrattacchi | 27 parate, 13 contrattacchi |

## Ricompense

- **Punti borsa** (`pt`), solo la prima volta che si prende una stella: 10, 15, 20, 30 e 40 secondo il livello.
- **Qualità**: +0,1 la prima volta che si supera un livello, anche senza sedute a disposizione.
- **Attrezzatura**, non in vendita:

| Stelle | Premio | Effetto |
| --- | --- | --- |
| 12 | Guantoni «Cuoio di Ada» | +6 guardia, +2 % mascella |
| 30 | Calzoncini «Gesso e sudore» | +8 fiato, +4 vita |
| 55 | Stivaletti «Mille salti» | +2 % velocità, +6 fiato |
| 85 | Guantoni «Maestro» | +5 % potenza, +2 % velocità |

Le sedute restano due per ogni incontro. Finite quelle ci si allena lo stesso: le qualità non
salgono, ma stelle, record, denaro e premi sì.

## Come leggere gli esercizi

| Colore | Significato |
| --- | --- |
| Arancio | Sta arrivando un colpo |
| Blu | Il colpo è al corpo. Nella corda, due pollici insieme |
| **Verde** | Adesso tocca a te: colpisci |
| Spento | È una finta |

Riflessi, Gambe e Difesa usano il **motore vero dell'incontro**: gli stessi tempi di schivata e di parata, le
stesse distanze, gli stessi pulsanti. Quello che si impara lì vale sul ring.

## Che cosa è cambiato per chi stava già giocando

- La carriera resta com'è. I vecchi risultati aprono i primi livelli degli esercizi che esistevano già.
- L'esercizio «Schivate» si chiama «Riflessi».
- **Corretta la corda**: con i comandi nuovi la metà sinistra dello schermo era diventata il joystick, e i
  salti da quella parte si perdevano.

## Prove eseguite

- **163 test automatici su 163**; 50 in più rispetto alla fase precedente.
- **Giocatori simulati** di quattro abilità su tutti i 35 livelli, per regolare gli obiettivi: al primo livello chi comincia
  prende la prima stella da una volta su due in su (in Gambe quasi sempre); al quinto il giocatore medio
  quasi mai, quello bravo tra il 57 e il 98 %. Un giocatore perfetto prende tutto, chi non tocca nulla non
  prende niente. Premere a raffica non dà la stella del punteggio.
- **Gioco vero, con dita simulate sullo schermo**: tutti e sette gli esercizi ai livelli 1, 4 e 5, in verticale e in
  orizzontale; tastiera e gamepad su una parte.
- **Motore di Safari (WebKit su Linux)**: tutti e sette al livello 3, con salvataggio finale.
- **Carriera intera** fino al titolo, giocata da un robot, senza errori.
- **Aggiornamento** dalla versione online: carriera uguale campo per campo, gioco completo anche a rete staccata.

### Difetti trovati e corretti

| Difetto | Correzione |
| --- | --- |
| Alzare la guardia a raffica dava la stella delle parate | Una parata conta solo se la guardia era rimasta giù per almeno 0,30 secondi |
| Due guantoni accesi insieme, uno oro e uno verde | Negli esercizi si accende solo quello verde |
| Nei Colpitori, dopo la schivata, la testa del pugile copriva Ada | La telecamera le gira intorno insieme al pugile |
| Sui telefoni più piccoli il pulsante «Via» restava sotto il bordo | Pulsanti sempre in vista |
| Il lampo della parata mostrava un bordo quadrato, anche negli incontri | Il bagliore sfuma prima del bordo |
| «Livello superato» anche con la sola seconda o terza stella | Il titolo segue il punteggio, come l'apertura del livello |

### Che cosa non è stato provato

- Un iPhone vero: fluidità, sensazione dei gesti, vibrazione.
- L'ascolto dei suoni: controllati solo durata, volume e assenza di errori nei dati.
- L'app compilata in Xcode.

## Dove sono le cose

| File | Contenuto |
| --- | --- |
| `web/src/games.js` | Obiettivi, livelli, punteggio, ricompense: i numeri da toccare per cambiare la difficoltà |
| `web/src/drills.js` | Gli esercizi a tempo: sacco, pera, corda, colpitori |
| `web/src/floor.js` | Quelli sul motore dell'incontro: riflessi, gambe, difesa |
| `web/src/props.js` | Sacco, pera, corda, cerchi e segni a terra |
| `tests/gymbots.mjs` | I giocatori simulati |

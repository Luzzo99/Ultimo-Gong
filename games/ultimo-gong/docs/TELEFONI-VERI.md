# Provare il gioco su telefoni Android veri, senza averne uno

Scritto il 28 e 29 dicembre 2026, leggendo le pagine di Google: il servizio non l'abbiamo provato, perché serve un conto e il conto è tuo. Dove c'è scritto **CONTROLLA** il dettaglio è dubbio: fidati di quello che vedi.

**Che cos'è.** Google presta da lontano dei telefoni veri: il servizio si chiama **Firebase Test Lab**. Tu carichi un file e scegli i telefoni; su ognuno il gioco si apre e combatte da solo. Alla fine
trovi un video e una pagina in italiano (immagini al secondo, tempi di apertura, memoria, calore) da mandare a noi.

**Quanto costa.** Niente, con il piano gratuito, che si chiama **Spark** e non chiede una carta. Dà 5 prove al giorno su telefoni veri, e ogni telefono scelto ne usa una.
I «30 minuti al giorno» di cui parlano le stesse pagine sono del piano a pagamento, e non ti riguardano.
**Non passare mai al piano a pagamento**: se una pagina parla di «Blaze», «Upgrade», fatturazione o carta, torna indietro.

**Fino a quando.** Google ha scritto che Test Lab chiude il **30 settembre 2027**. Al suo posto propone «Developer Device Platform», che vuole la fatturazione accesa, cioè una carta: non accettarlo.

**Da dove.** Da un computer è più comodo. Da un telefono o da un tablet, anche un iPhone, si può provare con il browser, il programma con cui apri i siti: il file si scarica, e quando la pagina lo chiede si sceglie tra i file scaricati.
Le pagine di Google sono fatte per uno schermo grande (CONTROLLA): se qualcosa non ci sta, gira il telefono di lato, oppure scegli «Sito desktop» nel menu del browser.

## 1. Il file

Entra in GitHub con il tuo account e apri la pagina **Releases** del progetto. Nella bozza (**Draft**) «OATH per Android, copia di prova» scarica `OATH-prova-….apk`. La vede solo chi può scrivere nel progetto.
Serve proprio quella: nella copia per il negozio la prova automatica non c'è. Guarda anche le sette lettere nel nome del file: la prova automatica c'è dalla copia `3dfcbfc` in poi. In quella
prima, `OATH-prova-64d7d48.apk`, manca: se nella pagina trovi ancora quella, scrivicelo e la rifacciamo noi.

## 2. Il progetto, una volta sola

1. Vai su `console.firebase.google.com` con il tuo account Google e premi **Crea un progetto** (Create a project). Come nome va bene `oath-prove`.
   Fanne uno solo per queste prove, non quello delle statistiche: così resta gratuito anche se un giorno l'altro passa a pagamento.
2. Se propone **Google Analytics** o l'aiuto di **Gemini**, spegni l'interruttore. Qui non servono.
3. Accanto al nome del progetto, o in fondo al menu di lato, deve esserci scritto **Spark**. Finché c'è scritto quello, non c'è nessuna carta e niente da pagare.

## 3. La prova

1. Nel menu di lato apri **Test Lab** (a dicembre 2026 sta sotto **DevOps & Engagement**). La prima volta premi **Run Your First Test** e poi **Run an Android Game Loop**: «game loop» è il nome che Google dà a un gioco che si prova da solo.
2. Dove c'è scritto **Upload App** premi **Browse** e scegli il file `.apk`.
3. In **Scenarios** (scenari) scrivi il numero della prova: la prima volta `1`. Uno solo alla volta.
4. In **Devices** (dispositivi) togli quelli già scelti e prendi solo telefoni **fisici** (Physical): quelli «Virtual» sono finti e non servono a niente.
5. Se c'è un campo per il tempo massimo (**Test timeout**), scrivi 15 minuti (CONTROLLA: per queste prove può non esserci).
6. **Start Tests**. Puoi chiudere la pagina e tornare più tardi.

| Scenario | Si chiama | Quanto dura | Che cosa dice |
| --- | --- | --- | --- |
| `1` | «Un incontro» | circa 3 minuti | come va il gioco di solito |
| `2` | «La sala più pesante» | circa 3 minuti | il caso peggiore: New York, con tutto il pubblico |
| `3` | «Dieci minuti di fila» | circa 11 minuti | se con il tempo rallenta o scalda |

**Primo giorno**: `1` su tre telefoni; se è andata bene, `2` su quello economico e su quello medio. Sono 5 prove. **Secondo giorno**: `3` su quello economico e su quello medio. **Quando vuoi**: `3` su quello forte.

## 4. Quali telefoni

Tre: uno economico, uno medio, uno forte, se puoi di marche diverse; niente tablet e niente pieghevoli. L'elenco dà il nome e la versione di Android, non dice quanto sono forti.
La parola **capacity** (low, medium, high) dice solo quanti ne ha Google: con «low» si può aspettare molto di più. Per capirlo cerca il nome su internet con le parole «prezzo» e «RAM». Le soglie sono nostre, per orientarti:

- **economico**: 3 o 4 GB di memoria, nuovo costava meno di 200 euro;
- **medio**: 6 o 8 GB, tra 250 e 450 euro;
- **forte**: 8 GB o più, oltre 700 euro, uscito da non più di due anni.

Scegli **Android 14 o più nuovo** (API 34 o più): al gioco serve una pagina web di sistema recente, e lì può essere rimasta quella di fabbrica (CONTROLLA). Se quello economico c'è solo con Android 13, provalo lo stesso.

## 5. Mandaci il risultato

1. A prova finita, nella pagina dei risultati apri un telefono alla volta. Guarda il **video**: si vede il gioco che combatte. Una finestrina del sistema sullo schermo intero, all'inizio, è normale.
2. **View Source Files** (oppure **Test results**) apre la cartella dei file. Quello del gioco comincia con «OATH OF THE RING · prova su un telefono vero»: scaricalo.
3. Se non lo trovi, apri **Logs** e scarica il registro intero: le stesse righe sono anche lì, dopo la scritta `loop |`.
4. Mandaci un file per telefono, così com'è, **anche se dice che qualcosa è mancato**. Dentro non c'è niente di tuo: il telefono è di Google e la carriera è finta. Google li conserva 90 giorni.

## Che cosa vogliono dire i numeri

| Riga | Come leggerla |
| --- | --- |
| Che cosa è mancato | c'è solo se la prova si è fermata prima della fine, e dice perché. Se il gioco si è arreso da solo, ci sono le parole che ha lasciato sullo schermo |
| La pagina è caduta, il telefono ha tolto la grafica | di solito è la memoria che non basta. È una delle cose che più ci serve sapere, e su che telefono |
| Immagini al secondo | il gioco ne cerca 60; su uno schermo più veloce può farne anche di più. Più ci va vicino, più è fluido; sotto 30 si vede andare a scatti |
| Nei momenti peggiori | la stessa cosa, contando solo le immagini più lente: se è molto più bassa, ogni tanto il gioco inciampa |
| Immagine disegnata al …%, dettaglio … su 4 | parte da 100% e 3 su 4. Più basso: il gioco si è alleggerito da solo per non rallentare. 4 su 4: gli avanzava forza |
| Calore | da 0 a 6, come lo dice il telefono. 0 e 1 vanno bene; da 3 in su il telefono rallenta apposta per raffreddarsi |
| Memoria libera | se alla fine è quasi finita, il telefono può chiudere il gioco |
| L'apertura | secondi dall'avvio dell'app al menu. È quasi sempre la prima apertura di tutte, la più lunga |

Mentre il gioco corre Google registra anche il video, e questo può togliergli qualcosa: in mano a una persona lo stesso telefono può andare un po' meglio.

## Se una pagina è diversa da come è scritto qui

- I nomi cambiano spesso, e la tua pagina può essere in italiano. Se non trovi una cosa, mandaci una fotografia dello schermo e si va avanti insieme. L'unica regola: non premere niente che parli di pagare.
- **Dice che l'app non ha nessun «game loop»**: è il file sbagliato, oppure una copia troppo vecchia. Serve `OATH-prova-….apk`, come dice il punto 1.
- **Dice che la quota è finita**: per oggi le prove gratuite sono finite. Riprova domani.
- **La prova dura pochi secondi e scrive che la pagina web di sistema è troppo vecchia**: scegli un telefono con un Android più nuovo.
- **La prova risulta fallita o interrotta**: mandaci lo stesso il file e il registro. Quello che ha misurato fino a quel momento c'è.

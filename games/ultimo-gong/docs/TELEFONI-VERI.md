# Provare il gioco su telefoni Android veri, senza averne uno

Scritto il 28 dicembre 2026, leggendo le pagine di Google: il servizio non l'abbiamo provato, perché serve un conto e il conto è tuo. Dove c'è scritto **CONTROLLA** il dettaglio è dubbio: fidati di quello che vedi.

**Che cos'è.** Google presta da lontano dei telefoni veri: il servizio si chiama **Firebase Test Lab**. Tu carichi un file e scegli i telefoni; su ognuno il gioco si apre e combatte da solo. Alla fine
trovi un video e una pagina in italiano (immagini al secondo, tempi di apertura, memoria, calore) da mandare a noi.

**Quanto costa.** Niente, con il piano gratuito, che si chiama **Spark** e non chiede una carta. Dà 5 prove al giorno su telefoni veri, e ogni telefono scelto ne usa una (CONTROLLA).
**Non passare mai al piano a pagamento**: se una pagina parla di «Blaze», «Upgrade», fatturazione o carta, torna indietro.

**Fino a quando.** Google ha scritto che Test Lab chiude il **30 settembre 2027**. Al suo posto propone «Developer Device Platform», che a quanto abbiamo letto vuole la carta (CONTROLLA): non accettarlo.

## 1. Il file

Da un computer, entra in GitHub con il tuo account e apri la pagina **Releases** del progetto. Nella bozza (**Draft**) «OATH per Android, copia di prova» scarica `OATH-prova-….apk`. La vede solo chi può scrivere nel progetto.
Serve proprio quella: nella copia per il negozio la prova automatica non c'è.

## 2. Il progetto, una volta sola

1. Vai su `console.firebase.google.com` con il tuo account Google e premi **Crea un progetto** (Create a project). Come nome va bene `oath-prove`.
   Fanne uno solo per queste prove, non quello delle statistiche: così resta gratuito anche se un giorno l'altro passa a pagamento.
2. Se propone **Google Analytics**, spegni l'interruttore. Qui non serve.
3. Accanto al nome del progetto deve esserci scritto **Spark**.

## 3. La prova

1. Nel menu di lato apri **Test Lab** (a dicembre 2026 sta sotto **DevOps & Engagement**) e scegli **Android Game Loop**.
2. Carica il file `.apk`.
3. In **Scenarios** (scenari) scrivi il numero della prova: la prima volta `1`.
4. In **Devices** (dispositivi) togli quelli già scelti e prendi solo telefoni **fisici** (Physical): quelli «Virtual» sono finti e non servono a niente.
5. Se c'è un campo per il tempo massimo (**Test timeout**), scrivi 15 minuti (CONTROLLA: per queste prove può non esserci).
6. **Start Tests**. Puoi chiudere la pagina e tornare più tardi.

| Scenario | Si chiama | Quanto dura | Che cosa dice |
| --- | --- | --- | --- |
| `1` | «Un incontro» | circa 3 minuti | come va il gioco di solito |
| `2` | «La sala più pesante» | circa 3 minuti | il caso peggiore: New York, con tutto il pubblico |
| `3` | «Dieci minuti di fila» | circa 11 minuti | se con il tempo rallenta o scalda |

**Primo giorno**: `1` su tre telefoni; se è andata bene, `2` su quello economico e su quello medio. Sono 5 prove. **Secondo giorno**: `3` su quello economico e su quello medio. **Quando vuoi**: `3` su quello forte.
Così resti anche dentro i 30 minuti al giorno di cui parla un'altra pagina di Google (CONTROLLA).

## 4. Quali telefoni

Tre: uno economico, uno medio, uno forte, se puoi di marche diverse; niente tablet e niente pieghevoli. L'elenco dà il nome e la versione di Android, non dice quanto sono forti.
La parola **capacity** (low, medium, high) dice solo quanti ne ha Google. Per capirlo cerca il nome su internet con le parole «prezzo» e «RAM». Le soglie sono nostre, per orientarti:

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
| Immagini al secondo | il gioco ne cerca 60; su uno schermo più veloce può farne anche di più. Più ci va vicino, più è fluido; sotto 30 si vede andare a scatti |
| Nei momenti peggiori | la stessa cosa, contando solo le immagini più lente: se è molto più bassa, ogni tanto il gioco inciampa |
| Immagine disegnata al …%, dettaglio … su 4 | parte da 100% e 3 su 4. Più basso: il gioco si è alleggerito da solo per non rallentare. 4 su 4: gli avanzava forza |
| Calore | da 0 a 6, come lo dice il telefono. 0 e 1 vanno bene; da 3 in su il telefono rallenta apposta per raffreddarsi |
| Memoria libera | se alla fine è quasi finita, il telefono può chiudere il gioco |
| L'apertura | secondi dall'avvio dell'app al menu. È quasi sempre la prima apertura di tutte, la più lunga |

Mentre il gioco corre Google registra anche il video, e questo può togliergli qualcosa: in mano a una persona lo stesso telefono può andare un po' meglio.

## Se una pagina è diversa da come è scritto qui

- I nomi cambiano spesso, e la tua pagina può essere in italiano. Se non trovi una cosa, mandaci una fotografia dello schermo e si va avanti insieme. L'unica regola: non premere niente che parli di pagare.
- **Dice che l'app non ha nessun «game loop»**: è il file sbagliato. Serve `OATH-prova-….apk`.
- **Dice che la quota è finita**: per oggi le prove gratuite sono finite. Riprova domani.
- **La prova dura pochi secondi e scrive che la pagina web di sistema è troppo vecchia**: scegli un telefono con un Android più nuovo.
- **La prova risulta fallita o interrotta**: mandaci lo stesso il file e il registro. Quello che ha misurato fino a quel momento c'è.

// Every word the interface says, in one place. Opponent texts live in roster.js.
export const T = {
  title: 'Ultimo Gong',
  tapStart: 'Tocca il gong', searching: 'Cerco la tua carriera…',
  loading: ['Fasciamo le mani…', 'Accendiamo le luci…', 'Il pubblico prende posto…', 'Ada cerca gli occhiali…'],
  noGl: 'Questo dispositivo non riesce a mostrare la grafica 3D (serve WebGL 2). Prova con un browser aggiornato.',
  crash: 'Qualcosa è andato storto. Tocca lo schermo per ripartire: i progressi sono salvati.',
  euro: (n) => '€ ' + n.toLocaleString('it-IT'),

  home: {
    strip: {
      steps: ['Mettilo fra le tue app', 'Schermo intero, anche senza rete', 'Come'], ask: ['Mettilo fra le tue app', 'Schermo intero, anche senza rete', 'Installa'],
      news: ['Versione nuova', 'La tua carriera resta com’è', 'Aggiorna'], copy: ['Preparo il gioco', 'Tra poco andrà anche senza rete'], ready: ['Tutto pronto', 'Da adesso va anche senza rete'],
    },
    title: 'Mettilo fra le tue app', why: 'Avrà la sua icona, lo schermo intero, e andrà anche senza rete.',
    steps: ['In Safari tocca # Condividi. Se non c’è, tocca prima i tre puntini.', 'Scorri l’elenco e scegli «Aggiungi alla schermata Home».', 'Lascia acceso «Apri come app web» e tocca Aggiungi.', 'Da lì in poi apri il gioco dalla sua icona.'],
    note: 'Fallo prima di cominciare: l’app tiene una carriera tutta sua, e la conserva. Safari invece cancella i progressi di chi non gioca per una settimana.', shut: 'Ho capito',
    kept: 'Il gioco è tutto su questo dispositivo: va anche senza rete.',
  },

  create: { title: 'Chi sale sul ring?', name: 'Nome', namePh: 'Il tuo nome', nick: 'Come ti chiama il pubblico', guard: 'Guardia', right: 'Destro', left: 'Mancino', rightHint: 'Diretto forte con la destra', leftHint: 'Diretto forte con la sinistra', go: 'Entra in palestra', random: 'Dado' },
  looks: { p_nino: 'Nino', p_malik: 'Malik', p_kenji: 'Kenji', p_rocco: 'Rocco' },
  names: { p_nino: 'Nino Ferraro', p_malik: 'Malik Diallo', p_kenji: 'Kenji Mori', p_rocco: 'Rocco Greco' },

  hub: { next: 'Prossimo incontro', rematch: 'Rivincita', train: 'Allenamento', locker: 'Spogliatoio', board: 'Tabellone', combos: 'Combinazioni', options: 'Opzioni', champion: 'Campione in carica', sessions: (n) => (n === 1 ? '1 seduta' : `${n} sedute`), none: 'Nessuna seduta', purse: 'Borsa' },
  adaFound: 'Ho tenuto i guantoni al tuo posto. Si riprende da qui.',
  adaHub: [
    'I tuoi pollici sono i tuoi pugni. Il resto è pazienza.',
    'Chi colpisce per primo fa rumore. Chi colpisce per ultimo torna a casa.',
    'Al corpo, ragazzo. La testa si muove, le costole no.',
    'Una schivata all’ultimo istante vale tre pugni.',
    'Se resti senza fiato, resti senza braccia.',
    'Quel gong l’ho visto suonare per tutti. Fallo suonare per te.',
  ],
  adaBefore: 'Prima ti alleni, poi sali. Hai ancora sedute da spendere.',

  stats: { power: 'Potenza', speed: 'Velocità', wind: 'Fiato', chin: 'Mascella' },
  statHint: { power: 'Pugni più pesanti', speed: 'Colpi e schivate più rapidi', wind: 'Più energia, recupero più veloce', chin: 'Più vita e guardia più solida' },
  drills: {
    bag: { name: 'Sacco', stat: 'power', how: 'Colpisci quando il sacco torna verso di te. Alterna le mani.' },
    mitts: { name: 'Colpitori', stat: 'speed', how: 'Ada chiama il pugno: fai il gesto quando il cerchio si chiude.' },
    rope: { name: 'Corda', stat: 'wind', how: 'Tocca a sinistra e a destra, a ogni giro di corda.' },
    dodge: { name: 'Schivate', stat: 'chin', how: 'Ada tira piano. Schiva dal lato opposto al guantone acceso, o para.' },
  },
  trainTitle: 'Scegli l’esercizio', trainNone: 'Per oggi basta. Le sedute tornano dopo ogni incontro.', trainFree: 'Prova libera', trainFreeHint: 'Senza sedute ti alleni per il gusto di farlo: le qualità non salgono.',
  drillEnd: ['Ci sei quasi.', 'Discreto.', 'Bene così!', 'Magnifico!'], drillGain: (s, n) => `${s} +${n.toFixed(1).replace('.', ',')}`, go: 'Via', record: 'record', newRecord: 'Nuovo record', again: 'Ancora', back: 'Indietro', next: 'Avanti', quit: 'Esci', close: 'Chiudi',
  perfect: 'Perfetto', good: 'Bene', late: 'Tardi', early: 'Presto', wrong: 'Altro colpo', miss: 'Perso', trip: 'Inciampato',

  locker: { gloves: 'Guantoni', shorts: 'Calzoncini', boots: 'Stivaletti', buy: 'Compra', wear: 'Indossa', worn: 'Addosso', owned: 'Tuo', guard: 'Guardia', poor: 'La borsa non basta', noPerk: 'Nessun effetto' },
  perks: { power: 'Potenza', speed: 'Velocità', grit: 'Grinta', guard: 'Guardia', hp: 'Vita', stamina: 'Fiato', chin: 'Mascella' },

  board: { title: 'Tabellone', locked: 'Prima batti gli altri', beaten: 'Battuto', now: 'Tocca a te', record: 'Record', from: 'Da', purse: 'Borsa', rounds: 'riprese', boss: 'Titolo di circuito', final: 'Titolo assoluto', south: 'Mancino', sig: 'Colpo firma', ada: 'Il consiglio di Ada', up: 'Sali sul ring', free: 'Incontro amichevole: borsa ridotta.' },
  vs: 'contro', presents: 'La palestra popolare Ultimo Gong presenta', round: (n) => `Ripresa ${n}`, last: 'Ultima ripresa', fight: 'Combatti!', skip: 'Tocca per saltare',

  hud: { grit: 'Grinta', ready: 'Tocca!', pause: 'Pausa', tapNow: 'Ora!' },
  special: 'Dodicesimo Rintocco', specialQ: ['Di striscio', 'Pieno', 'Perfetto!'],
  call: { counter: 'D’incontro!', caught: 'Preso d’incontro', parry: 'Parata!', perfect: 'Schivata perfetta', dodged: { duck: 'Sotto!', weave: 'Sotto i pugni!', side: 'Passo perfetto', pivot: 'Girato di fianco!', step: 'Fuori misura!' }, side: 'Di fianco!', guardP: 'Guardia rotta', guardF: 'Guardia sfondata!', stunF: 'Barcolla! Finiscilo', stunP: 'Tieni duro!', gasp: 'Senza fiato', wall: 'Si chiude. Fermati!', wallbreak: 'Ti travolge!', shove: 'Si scrolla di dosso', grit: 'Grinta al massimo', down: 'Al tappeto!', up: 'Si rialza', streak: (n) => `${n} di fila` },
  count: { you: 'Rialzati!', how: 'Alterna i pollici: sinistra, destra', left: 'Sinistra', right: 'Destra', numbers: ['', 'Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci'] },

  corner: { title: (n) => `Angolo · ripresa ${n} tra poco`, pick: 'Cosa ti serve?', ice: 'Ghiaccio', iceHint: 'Recuperi vita', water: 'Acqua', waterHint: 'Fiato pieno e recupero rapido', grit: 'Carica', gritHint: 'Quasi mezza Grinta',
    good: ['Bene. Continua così e non farti prendere la mano.', 'Lo senti? Il pubblico è dalla tua.', 'Sta respirando con la bocca. È stanco.'],
    even: ['È in equilibrio. Vince chi sbaglia di meno.', 'Meno pugni, più mira.', 'Aspetta la luce sul guantone, poi muoviti.'],
    bad: ['Respira. Guardami. Ora ricominciamo da capo.', 'Stai picchiando contro la guardia. Lavora al corpo.', 'Schiva una volta, una sola, e poi entra.'] },
  cards: 'Cartellini',

  result: { win: 'Vittoria', lose: 'Sconfitta', draw: 'Pari', KO: 'per KO', TKO: 'per KO tecnico', PUNTI: 'ai punti', at: (r, t) => `Ripresa ${r} · ${t}`, landed: 'Colpi a segno', dodged: 'Schivate', best: 'Serie più lunga', downs: 'Atterramenti', purse: 'Borsa', sessions: '2 sedute di allenamento', again: 'Rivincita', gym: 'In palestra', next: 'Continua', newCircuit: 'Si apre un nuovo circuito' },
  adaLose: ['Hai perso un incontro, non le gambe. Alleniamoci.', 'Adesso sai cosa tira. È già qualcosa.', 'Capita. A me è capitato tre volte, e sono qui.'],
  end: { title: 'Campione', text: ['Il gong suona dodici volte sopra Porto Cenere.', 'Ada non dice niente. Stacca la vecchia foto dal muro e ci appende la tua.', 'Domattina alle sette, in palestra. Si ricomincia dal jab.'], cont: 'Torna in palestra' },

  combos: { title: 'Combinazioni', hint: 'L’ultimo colpo della serie fa molto più male.', done: 'Riuscita', todo: 'Da provare' },
  punch: { straight: 'Diretto', hook: 'Gancio', upper: 'Montante', body: 'Al corpo' }, side: { L: 'sinistro', R: 'destro' },

  options: { title: 'Opzioni', music: 'Musica', sfx: 'Effetti', level: 'Difficoltà', levels: ['Dura', 'Giusta', 'Morbida'], aid: 'Aiuti visivi', aids: ['Spenti', 'Lievi', 'Pieni'], shake: 'Scossoni', shakes: ['No', 'Lievi', 'Pieni'], flash: 'Lampi ridotti', calm: 'Movimento ridotto', blood: 'Sangue', haptics: 'Vibrazione', on: 'Sì', off: 'No', how: 'Come si gioca', credits: 'Crediti', reset: 'Ricomincia da zero', resetAsk: 'Cancello carriera, borsa e allenamenti?', resetYes: 'Cancella tutto', resetNo: 'Tieni la carriera', quality: 'Grafica', qualities: ['Auto', 'Leggera', 'Alta'], grip: 'Tastiera e gamepad', grips: ['Guantoni', 'Passi'],
    pulse: (p) => `Fluidità nell’ultimo incontro: ${p.fps} immagini al secondo, quasi mai sotto ${p.low}. Dettaglio ${p.tier + 1} su 4, ${p.w} × ${p.h} punti.`, noPulse: 'Dopo un incontro qui leggi quanto è fluido il gioco su questo dispositivo.' },
  camera: { title: 'Telecamera', views: ['Dietro', 'Spalla', 'In alto', 'Di lato'], names: ['Dietro le spalle', 'Sopra la spalla', 'Dall’alto', 'Di lato'], turn: 'Rotazione', zoom: 'Distanza', rise: 'Altezza', side: 'Quale spalla', sides: ['Auto', 'Sinistra', 'Destra'], live: 'Segue l’azione', reset: 'Ripristina', map: 'Il ring visto dall’alto: trascina la telecamera',
    hint: 'Durante l’incontro: trascina un dito nella parte alta dello schermo per girarla, due dita per avvicinarla. Il tasto con la cinepresa cambia vista.' },
  pause: { title: 'Pausa', resume: 'Riprendi', leave: 'Getta la spugna', leaveHint: 'Conta come sconfitta' },
  how: {
    title: 'Come si gioca', intro: 'Metà sinistra dello schermo: guantone sinistro. Metà destra: guantone destro.',
    rows: [['tap', 'Tocca', 'Diretto'], ['in', 'Scorri verso il centro', 'Gancio'], ['up', 'Scorri in su', 'Montante'], ['down', 'Scorri in giù', 'Al corpo'],
      ['hold', 'Tieni premuto', 'Guardia alta'], ['low', 'Due pollici in giù, e restano giù', 'Guardia bassa'], ['out', 'Scorri verso il bordo', 'Schivata'], ['far', 'Scorri lungo verso il bordo', 'Passo di lato'],
      ['duck', 'Due pollici in giù, insieme', 'Abbassata'], ['under', 'Schiva da una parte e subito dall’altra', 'Sotto i pugni'], ['turn', 'Due pollici dallo stesso lato, insieme', 'Perno'], ['drag', 'Tieni premuto, poi trascina piano', 'Passi']],
    more: ['Guantone arancio: schiva dal lato opposto, abbassati, o para. Quando la luce sbianca il pugno è partito e non ti segue più: è il momento.', 'Guantone blu: colpo al corpo. Guardia bassa, o un passo via.', 'Guantone rosso: sfonda la guardia. Schiva e basta.', 'Le finte non si accendono.',
      'I ganci girano intorno alla schivata: passaci sotto. I montanti invece cercano chi si abbassa.', 'Dopo una bella schivata si accende il tuo guantone giusto: quel contrattacco fa molto più male. Più la mossa è difficile, più vale la risposta.', 'Guardia alzata all’ultimo istante: parata, e contrattacco più forte.', 'Di fianco la guardia copre poco: gira con il perno e colpisci.', 'Una schivata dietro l’altra costa fiato. Lontano, con le mani ferme, torna in fretta.',
      'Medaglione pieno: toccalo, poi tocca di nuovo quando il cerchio si chiude.', 'Telecamera: trascina un dito nella parte alta dello schermo per girarla, due dita per avvicinarla. Il tasto con la cinepresa cambia vista.'],
    keys: {
      gloves: ['Tastiera: WASD guantone sinistro, frecce guantone destro, F e J diretti, Spazio guardia, X ci si abbassa (tenuto: guardia bassa), Invio colpo firma, Esc pausa. Maiusc presta quei tasti ai piedi. A o → tenuti: passo di lato. A con ←, o D con →: perno. Telecamera: C cambia vista, Q ed E la girano, R e V la avvicinano e la allontanano, 0 la rimette a posto. Con il mouse: tasto destro e rotella.',
        'Gamepad: levette i guantoni, dorsali i diretti, grilletti la guardia, tutti e due guardia bassa, A il colpo firma, Menu la pausa. Con il grilletto sinistro tenuto la levetta sinistra muove i piedi. Croce la telecamera, levetta destra premuta cambia vista.', 'Preferisci una mano per i piedi e una per i pugni? Opzioni, Tastiera e gamepad, Passi.'],
      legs: ['Tastiera: WASD i passi, J e L diretti, U e O ganci, K e I montanti, M e punto al corpo, Q ed E schivate (tenuti: passo di lato), Maiusc ci si abbassa (tenuto: guardia bassa), Z e X perno, Spazio guardia, F o Invio colpo firma, Esc pausa. Telecamera: frecce, C cambia vista, 0 la rimette a posto. Con il mouse: tasto destro e rotella.',
        'Gamepad: levetta sinistra i passi, levetta destra le schivate, X e Y diretti, A e B ganci; con LB tenuto al corpo, con RB montanti, LB e RB insieme il colpo firma. Grilletto destro guardia alta, sinistro guardia bassa. Croce: destra e sinistra perno, su e giù la distanza della telecamera. Levetta destra premuta cambia vista, Menu la pausa.'],
    },
  },
  credits: ['Ideazione, codice, animazioni, musica e suoni: originali di questo gioco.', 'Corpi e volti ricavati dal modello base di MakeHuman (CC0).', 'Grafica 3D: three.js (licenza MIT).', 'Caratteri: Anton, Bowlby One, Barlow Condensed (OFL), Ultra (Apache 2.0).', 'Personaggi, luoghi e fatti sono inventati.'],

  lesson: { title: 'Prima lezione', skip: 'Salta la lezione', keys: { gloves: { jab: 'F', cross: 'J', upper: '↑', hook: 'D', body: '↓', guard: 'Spazio', slip: '→', slipB: 'A' }, legs: { jab: 'J', cross: 'L', upper: 'I', hook: 'U', body: '.', guard: 'Spazio', slip: 'E', slipB: 'Q' } }, steps: {
    hello: 'Io sono Ada. Qui dentro si comincia dalle mani: i tuoi pollici sono i tuoi pugni.',
    jab: 'Tocca a sinistra. È il diretto sinistro.', cross: 'Adesso a destra.', upper: 'Scorri il pollice destro in su: montante.', hook: 'Pollice sinistro verso il centro: gancio.', body: 'Pollice destro in giù: al corpo.',
    guard: 'Ora tiro io. Tieni premuto: guardia.', slip: 'Il guantone si accende a sinistra? Scorri il pollice destro verso il bordo.', slipB: 'Dall’altra parte. Pollice sinistro verso il bordo.', bye: 'Hai capito tutto. Il resto te lo insegna il ring.' } },
  /** The second lesson. steps: what Ada says; then: once the first half is done; how: the gesture; keys: the same on a keyboard. */
  legs: {
    title: 'Le gambe', ask: 'Adesso sul ring si usano anche le gambe. Vieni, te le insegno in due minuti.', go: 'Impara', news: 'Novità',
    steps: {
      hello: 'Le mani le sai usare. Adesso le gambe: chi sta fermo, le prende.', walk: 'Muoviti. Vai sulla luce.', side: 'Un passo di lato, deciso.', duck: 'Arriva un gancio, largo. Passaci sotto quando il guantone sbianca.', low: 'Adesso miro al corpo. Guardia bassa.',
      weave: 'Da una parte e subito dall’altra: così si passa sotto i pugni.', pivot: 'Girami intorno, sul piede davanti.', counter: 'L’ultima. Schiva il mio diretto verso destra.', bye: 'Mani e gambe: adesso sei un pugile. Vai, fammi vedere.',
    },
    then: { pivot: 'Sei al mio fianco, sono scoperta. Colpisci!', counter: 'E rispondi subito!' },
    how: { walk: 'Tieni premuto, poi trascina piano', side: 'Scorri lungo, verso il bordo', duck: 'Due pollici in giù, insieme', low: 'Due pollici in giù, e restano giù', weave: 'Sinistra e subito destra', pivot: 'Due pollici a destra, insieme', pivot2: 'Tocca', counter: 'Pollice destro verso il bordo', counter2: 'Tocca a destra' },
    keys: {
      gloves: { walk: 'Maiusc + WASD', side: '→ tenuto', duck: 'X', low: 'X tenuto', weave: 'A e subito →', pivot: 'D + → insieme', pivot2: 'J', counter: '→', counter2: 'J' },
      legs: { walk: 'WASD', side: 'E tenuto', duck: 'Maiusc', low: 'Maiusc tenuto', weave: 'Q e subito E', pivot: 'X', pivot2: 'L', counter: 'E', counter2: 'L' },
    },
    why: { late: 'Tardi', early: 'Presto', slow: 'Più in fretta', high: 'Più in basso!', guard: 'Niente guardia: schiva', other: 'Ancora', far: 'Più vicino' },
  },
  tips: { slip: 'Schiva dal lato opposto al guantone acceso', guard: 'Colpo al corpo: tieni premuto per la guardia', pierce: 'Rosso: la guardia non basta, schiva', tired: 'Sei stanco: fermati un attimo', covered: 'Guardia alta? Colpisci al corpo', low: 'Guardia bassa? Colpisci alla testa', grit: 'Tocca il medaglione',
    walk: 'Tieni premuto un pollice, poi trascinalo: ti muovi', far: 'Sei lontano: tieni premuto e trascina in su', duck: 'Gancio: due pollici in giù e ci passi sotto', lowguard: 'Colpo al corpo: due pollici in giù, guardia bassa', ropes: 'Sei alle corde: due pollici dallo stesso lato e giri' },
  /** The same advice for a keyboard, where it has other names. */
  tipKeys: {
    gloves: { guard: 'Colpo al corpo: tieni Spazio per la guardia', walk: 'Tieni Maiusc e usa WASD: ti muovi', far: 'Sei lontano: Maiusc e W per avvicinarti', duck: 'Gancio: X e ci passi sotto', lowguard: 'Colpo al corpo: tieni X, guardia bassa', ropes: 'Sei alle corde: A e ← insieme, e giri', grit: 'Premi Invio' },
    legs: { guard: 'Colpo al corpo: tieni Spazio per la guardia', walk: 'WASD: ti muovi', far: 'Sei lontano: W per avvicinarti', duck: 'Gancio: Maiusc e ci passi sotto', lowguard: 'Colpo al corpo: tieni Maiusc, guardia bassa', ropes: 'Sei alle corde: Z o X, e giri', grit: 'Premi F' },
  },
};

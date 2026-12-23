// Every word the interface says, in one place. Opponent texts live in roster.js.
/** 12.480 */
export const dots = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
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
    'Le gambe a sinistra, le mani a destra. Il resto è pazienza.',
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
    bag: { name: 'Sacco', how: 'Colpisci quando il sacco torna verso di te. In alto leggi i gesti della serie: finché resta pulita, ogni colpo pesa di più.', keys: 'J e L diretti, U e O ganci, K e I montanti, M e . al corpo.' },
    ball: { name: 'Pera veloce', how: 'Due pollici, metà schermo per mano: tocca il lato che si accende, a tempo. Se tieni il ritmo la pera accelera.', keys: 'J o A la sinistra, L o D la destra.' },
    dodge: { name: 'Riflessi', how: 'Guantone arancio: scorri di lato, lontano da lui. Luce verde: colpisci con quella mano, il gesto è disegnato lì. Se non si accende niente è una finta: resta fermo.', keys: 'Q ed E schivano, J e L colpiscono.' },
    rope: { name: 'Corda', how: 'Tocca il lato che si accende, a ogni giro. «Doppio» vuol dire due pollici insieme. Chi inciampa perde fiato: finito quello, finita la prova.', keys: 'J o A la sinistra, L o D la destra, insieme per il doppio salto.' },
    mitts: { name: 'Colpitori', how: 'Ada apre un guanto con sopra un gesto: fallo quando il cerchio si chiude. Se il suo guantone si accende d’arancio, prima schiva e poi rispondi.', keys: 'J e L diretti, U e O ganci, K e I montanti, M e . al corpo, Q ed E schivate.' },
    feet: { name: 'Gambe', how: 'Con il pollice sinistro arriva sul cerchio prima che si stringa. Cerchio verde: entra e colpisci dove si accende la luce. Non restare fermo davanti ad Ada.', keys: 'W A S D per camminare, Z e X per girarle intorno, J e L colpiscono.' },
    block: { name: 'Difesa', how: 'Tieni premuto per la guardia: alzata all’ultimo istante è una parata. Al corpo, tieni e scendi. Finita la serie si apre un guanto verde: rispondi con quella mano.', keys: 'Spazio la guardia, Maiusc la guardia bassa, J e L rispondono, Q ed E schivano.' },
  },
  levels: ['Novizio', 'Dilettante', 'Professionista', 'Sfidante', 'Campione'], level: 'Livello',
  /** The three goals of a level: in full on the page, short while he works. */
  goals: {
    points: (n) => `${dots(n)} punti`, series: (n, k) => (k === 'bag' ? `${n} serie pulite` : `${n} combinazioni pulite`), heavy: (n, k, L) => `${n} colpi da ${L.heavy} kg in su`, hits: (n) => `${n} colpi a segno`, pace: (n) => `Ritmo di ${n} colpi al minuto`, perfect: (n) => `${n} schivate perfette`, react: (n) => `Reazione media entro ${n} millesimi`,
    streak: (n) => `${n} di fila`, breath: (n) => `Arriva in fondo con ${n}% di fiato`, doubles: (n) => `${n} doppi salti`, run: (n) => `${n} colpi perfetti di fila`, slips: (n) => `${n} schivate`, quick: (n) => `${n} cerchi al volo`, strikes: (n) => `${n} colpi sui cerchi verdi`, taken: (n) => (n ? `Non più di ${n} colpi presi` : 'Nessun colpo preso'), parries: (n) => `${n} parate`, counters: (n) => `${n} contrattacchi`,
  },
  goal: { points: 'punti', series: 'serie', heavy: 'pesanti', hits: 'a segno', pace: 'al min', perfect: 'perfette', react: 'ms', streak: 'di fila', breath: 'fiato oltre', doubles: 'doppi', run: 'perfetti di fila', slips: 'schivate', quick: 'al volo', strikes: 'sui verdi', taken: 'presi', parries: 'parate', counters: 'risposte' },
  steps: { alt: 'Passo alternato', both: 'Piedi uniti', twice: 'Doppi salti' }, both: 'Insieme', any: 'Dove vuoi',
  series: 'Serie pulita',
  prize: (n, name) => `${name}: ti mancano ${n === 1 ? 'una stella' : `${n} stelle`}`, prizeDone: 'Hai tutti i premi della palestra', prizeWon: (name) => `Premio: ${name}`, opened: (n) => `Aperto il livello ${n}`, star: (n) => (n === 1 ? '1 stella' : `${n} stelle`), starPay: (n) => `Ogni stella nuova vale ${n} €`, passed: 'Il primo obiettivo apre il livello dopo', bestWork: (n) => `Precisione migliore ${n}%`, work: 'Precisione', points: 'punti', nextLevel: 'Livello dopo', reaction: (n) => `${n} ms`, kilos: (n) => `${n} kg`, dropped: 'Senza fiato',
  trainTitle: 'Una seduta fa crescere le qualità.', trainNone: 'Per oggi basta. Le sedute tornano dopo ogni incontro.', trainFree: 'Prova libera', trainFreeHint: 'Senza sedute le qualità non salgono, ma stelle, record e premi sì.',
  drillEnd: ['Ci sei quasi.', 'Livello superato', 'Bene così!', 'Magnifico!'], drillGain: (s, n) => `${s} +${Math.max(0.1, n).toFixed(1).replace('.', ',')}`, go: 'Via', record: 'record', newRecord: 'Nuovo record', again: 'Ancora', back: 'Indietro', next: 'Avanti', quit: 'Esci', close: 'Chiudi',
  perfect: 'Perfetto', good: 'Bene', late: 'Tardi', early: 'Presto', wrong: 'Altro colpo', miss: 'Perso', trip: 'Inciampato', half: 'Insieme!', hit: 'Preso', quick: 'Al volo', calm: 'Finta vista', bait: 'Era una finta', hands: 'Schiva, non parare', far: 'Resta vicino', parry: 'Parata', counter: 'Contrattacco', strike: 'A segno', slow: 'Rispondi!', high: 'Guardia alta', low: 'Guardia bassa',

  locker: { gloves: 'Guantoni', shorts: 'Calzoncini', boots: 'Stivaletti', buy: 'Compra', wear: 'Indossa', worn: 'Addosso', owned: 'Tuo', guard: 'Guardia', poor: 'La borsa non basta', need: (n) => `ne servono ${n}`, noPerk: 'Nessun effetto', one: { gloves: 'Guantoni', shorts: 'Calzoncini', boots: 'Stivaletti' }, dare: 'Sfida', from: (n, c) => `Si vince: ${n}, ${c}` },
  perks: { power: 'Potenza', speed: 'Velocità', grit: 'Grinta', guard: 'Guardia', hp: 'Vita', stamina: 'Fiato', chin: 'Mascella' },

  /** The map of the world tour. */
  map: {
    title: 'Giro del mondo', all: 'Mondo', tile: 'Giro del mondo', here: 'Sei qui', fresh: 'Appena aperta', news: 'Zona nuova', half: 'A metà', yours: 'Ti aspettano a casa',
    kind: { gym: 'Palestra', bout: 'Incontro', cup: 'Torneo', title: 'Campionato', dare: 'Sfida speciale' }, icons: { gym: 'train', bout: 'glove', cup: 'cup', title: 'belt', dare: 'dare' },
    intro: 'Sette titoli in sette zone. Poi si torna a casa, per quello che conta.', wonAll: 'Sette titoli e il mondiale. Non resta nessuno, ma le palestre sono sempre aperte.',
    done: (n, of) => `${n} su ${of}`, titles: (n) => `Titoli vinti: ${n} su 7`, needFoe: (n) => `Si apre battendo ${n} nei circuiti di casa`, needStop: (n, c) => `Si apre vincendo: ${n}, ${c}`, needAll: 'Prima batti gli altri otto', needTitles: (n) => (n === 1 ? 'Manca un titolo' : `Mancano ${n} titoli`),
    boost: 'Qui rendono di più', homeGym: 'Tutti gli esercizi, e il caffè di Ada.', train: 'Allenati', trainGo: (c) => `Parti per ${c}`, local: 'Palestra giusta: +30%',
    enter: 'Entra nel torneo', dare: 'Accetta la sfida', resume: (w) => `Riprendi: ${w}`, left: (n) => `Sali sul ring con il ${n}% di vita.`, prize: 'In palio', prizeWon: 'Vinto', belt: 'Titolo in palio', hard: 'livello', lv: ['Tosto', 'Duro', 'Durissimo', 'Leggenda'],
    semi: 'Semifinale', final: 'Finale', round: (i, of) => (of === 2 ? ['semifinale', 'finale'][i] : `avversario ${i + 1} di ${of}`), opens: 'Si apre', trip: 'In viaggio', adaCup: 'Due incontri nella stessa sera. Quello che perdi nel primo lo riporti solo a metà nel secondo: amministra.',
    /** name, what it means, what the badge in the ring says */
    rules: {
      blitz: ['Contro il tempo', 'Una sola ripresa di 90 secondi. Se non lo metti giù, hai perso.', 'KO o niente'], body: ['Solo al corpo', 'I tuoi colpi alla testa non contano. Il colpo firma sì.', 'Solo al corpo'], bare: ['Senza guardia', 'Nessuno dei due può parare: si schiva o si incassa.', 'Senza guardia'],
      clean: ['Intoccabile', (n) => `Al colpo numero ${n + 1} che prendi, hai perso. Quelli parati non contano.`, (n, max) => `Presi ${n}/${max}`], dark: ['A luci spente', 'Si vede pochissimo. Fidati dei guantoni che si accendono.', 'A luci spente'], chain: ['Tre di fila', 'Tre avversari, una ripresa da 75 secondi a testa. La vita persa torna solo in minima parte.', ''], sudden: ['Il primo che cade', 'Il primo atterramento, tuo o suo, decide tutto.', 'Il primo che cade'],
    },
    void: 'Non vale',
  },

  board: { title: 'Tabellone', locked: 'Prima batti gli altri', beaten: 'Battuto', now: 'Tocca a te', record: 'Record', from: 'Da', purse: 'Borsa', rounds: 'riprese', boss: 'Titolo di circuito', final: 'Titolo assoluto', south: 'Mancino', sig: 'Colpo firma', ada: 'Il consiglio di Ada', up: 'Sali sul ring', free: 'Incontro amichevole: borsa ridotta.' },
  vs: 'contro', presents: 'La palestra popolare Ultimo Gong presenta', round: (n) => `Ripresa ${n}`, last: 'Ultima ripresa', fight: 'Combatti!', skip: 'Tocca per saltare',

  hud: { grit: 'Grinta', ready: 'Due dita insieme', pause: 'Pausa', tapNow: 'Tocca quando si chiude!' },
  special: 'Dodicesimo Rintocco', specialQ: ['Di striscio', 'Pieno', 'Perfetto!'],
  call: { counter: 'D’incontro!', caught: 'Preso d’incontro', parry: 'Parata!', perfect: 'Schivata perfetta', dodged: { side: 'Schivata perfetta', pivot: 'Girato di fianco!', step: 'Fuori misura!' }, side: 'Di fianco!', guardP: 'Guardia rotta', guardF: 'Guardia sfondata!', stunF: 'Barcolla! Finiscilo', stunP: 'Tieni duro!', gasp: 'Senza fiato', wall: 'Si chiude. Fermati!', wallbreak: 'Ti travolge!', shove: 'Si scrolla di dosso', grit: 'Grinta al massimo', down: 'Al tappeto!', up: 'Si rialza', streak: (n) => `${n} di fila` },
  count: { you: 'Rialzati!', how: 'Alterna i pollici: sinistra, destra', numbers: ['', 'Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci'] },

  corner: { title: (n) => `Angolo · ripresa ${n} tra poco`, pick: 'Cosa ti serve?', ice: 'Ghiaccio', iceHint: 'Recuperi vita', water: 'Acqua', waterHint: 'Fiato pieno e recupero rapido', grit: 'Carica', gritHint: 'Quasi mezza Grinta',
    good: ['Bene. Continua così e non farti prendere la mano.', 'Lo senti? Il pubblico è dalla tua.', 'Sta respirando con la bocca. È stanco.'],
    even: ['È in equilibrio. Vince chi sbaglia di meno.', 'Meno pugni, più mira.', 'Aspetta la luce sul guantone, poi muoviti.'],
    bad: ['Respira. Guardami. Ora ricominciamo da capo.', 'Stai picchiando contro la guardia. Lavora al corpo.', 'Schiva una volta, una sola, e poi entra.'] },
  cards: 'Cartellini',

  result: { win: 'Vittoria', lose: 'Sconfitta', draw: 'Pari', KO: 'per KO', TKO: 'per KO tecnico', PUNTI: 'ai punti', TEMPO: 'tempo scaduto', COLPI: 'troppi colpi presi', at: (r, t) => `Ripresa ${r} · ${t}`, landed: 'Colpi a segno', dodged: 'Schivate', best: 'Serie più lunga', downs: 'Atterramenti', purse: 'Borsa', sessions: '2 sedute di allenamento', again: 'Rivincita', gym: 'In palestra', next: 'Continua', newCircuit: 'Si apre un nuovo circuito', one: '1 seduta di allenamento', newZone: (n) => `Si apre: ${n}`, on: (w) => `Avanti: ${w}`, retry: 'Riprova', map: 'Alla mappa', through: (w) => (w === 'finale' ? 'In finale!' : 'Uno di meno!'), cup: 'Torneo vinto', dare: 'Sfida vinta' },
  adaLose: ['Hai perso un incontro, non le gambe. Alleniamoci.', 'Adesso sai cosa tira. È già qualcosa.', 'Capita. A me è capitato tre volte, e sono qui.'],
  end: { title: 'Campione', text: ['Il gong suona dodici volte sopra Porto Cenere.', 'Ada non dice niente. Stacca la vecchia foto dal muro e ci appende la tua.', 'Domattina alle sette, in palestra. Si ricomincia dal jab.'], cont: 'Torna in palestra' },

  world: { title: 'Campione del mondo', text: ['Lo Stadio della Lanterna si spegne, un riflettore alla volta. Il gong lo suona Ada, dodici volte, con le mani nude.', 'Sette zone, sette cinture, e il pugile che nessuno ricordava adesso ha un nome accanto al suo: il tuo.', 'Domattina alle sette, in palestra. C’è una fila di ragazzi fuori dalla porta.'], cont: 'Torna in palestra' },

  combos: { title: 'Combinazioni', hint: 'L’ultimo colpo della serie fa molto più male.', done: 'Riuscita', todo: 'Da provare' },
  hand: { L: 'S', R: 'D' }, punch: { straight: 'Diretto', hook: 'Gancio', upper: 'Montante', body: 'Al corpo' }, side: { L: 'sinistro', R: 'destro' },

  options: { title: 'Opzioni', music: 'Musica', sfx: 'Effetti', level: 'Difficoltà', levels: ['Dura', 'Giusta', 'Morbida'], aid: 'Aiuti visivi', aids: ['Spenti', 'Lievi', 'Pieni'], shake: 'Scossoni', shakes: ['No', 'Lievi', 'Pieni'], flash: 'Lampi ridotti', calm: 'Movimento ridotto', blood: 'Sangue', haptics: 'Vibrazione', on: 'Sì', off: 'No', how: 'Come si gioca', sweep: 'Montante', sweeps: ['Corto', 'Medio', 'Lungo'], sweepHint: 'Quanto deve essere lungo lo scorrimento in su perché sia un montante e non un diretto. La lezione di Ada lo misura sul tuo pollice.', credits: 'Crediti', reset: 'Ricomincia da zero', resetAsk: 'Cancello carriera, borsa e allenamenti?', resetYes: 'Cancella tutto', resetNo: 'Tieni la carriera', quality: 'Grafica', qualities: ['Auto', 'Leggera', 'Alta'],
    pulse: (p) => `Fluidità nell’ultimo incontro: ${p.fps} immagini al secondo, quasi mai sotto ${p.low} (lo schermo ne mostra ${p.hz}). Dettaglio ${p.tier + 1} su 4, scena di ${p.w} × ${p.h} punti su ${p.ow} × ${p.oh}.`, noPulse: 'Dopo un incontro qui leggi quanto è fluido il gioco su questo dispositivo.' },
  camera: { title: 'Telecamera', views: ['Dietro', 'Spalla', 'In alto', 'Di lato'], names: ['Dietro le spalle', 'Sopra la spalla', 'Dall’alto', 'Di lato'], turn: 'Rotazione', zoom: 'Distanza', rise: 'Altezza', side: 'Quale spalla', sides: ['Auto', 'Sinistra', 'Destra'], live: 'Segue l’azione', reset: 'Ripristina', map: 'Il ring visto dall’alto: trascina la telecamera',
    hint: 'Durante l’incontro: trascina un dito nella parte alta dello schermo per girarla, due dita per avvicinarla, due tocchi per cambiare vista.' },
  pause: { title: 'Pausa', resume: 'Riprendi', leave: 'Getta la spugna', leaveHint: 'Conta come sconfitta' },
  how: {
    title: 'Come si gioca', short: 'Comandi', intro: 'Niente pulsanti: conta il gesto, non il punto in cui lo fai. Metà sinistra dello schermo: le gambe. Metà destra: i pugni e la difesa.',
    // [gesture, what the thumb does, what comes of it, which way it is drawn (LR: both)]; the first eight are the ones a fight needs
    rows: [['drag', 'Pollice sinistro: trascina, in ogni direzione', 'Passi'], ['tap', 'Un tocco rapido', 'Jab'], ['up', 'Scorri in avanti, corto', 'Diretto'], ['slant', 'Scorri in diagonale, a sinistra o a destra', 'Gancio', 'LR'], ['long', 'Scorri lungo, dal basso verso l’alto', 'Montante'],
      ['aside', 'Scorri a sinistra o a destra', 'Schivata', 'LR'], ['hold', 'Tieni premuto', 'Guardia'], ['down', 'Scorri in giù', 'Colpo al corpo'], ['sink', 'Tieni premuto e scendi', 'Guardia bassa'], ['round', 'Sinistro avanti, e schivi', 'Perno', 'R'], ['two', 'Grinta piena: due dita insieme', 'Colpo firma']],
    newTitle: 'Via i pulsanti', newText: 'Da adesso si gioca con i gesti, in qualunque punto dello schermo. Metà sinistra: le gambe. Metà destra: pugni e difesa.', newTry: 'Prova con Ada', newGo: 'Ho capito',
    more: ['Guantone arancio: schiva dal lato opposto, o para. Quando la luce sbianca il pugno è partito e non ti segue più: è il momento.', 'Schivato? Colpisci subito: non devi aspettare la fine del passo. Il tuo guantone che si accende d’oro è quello che fa più male.', 'Il jab è della mano davanti, il diretto dell’altra. Montante e colpo al corpo scelgono da soli la mano giusta: quella che continua la combinazione, o quella caricata dalla schivata. In diagonale verso il basso la scegli tu.', 'Il dito può restare sullo schermo: fermo è la guardia, e da lì un altro scatto è un altro colpo o un’altra schivata. Anche il pollice sinistro, lanciato di lato e staccato subito, schiva.',
      'Guantone blu: colpo al corpo. Guardia bassa, o un passo via.', 'Guantone rosso: sfonda la guardia. Schiva e basta.', 'Le finte non si accendono.', 'I ganci girano: ti prendono se schivi verso il guantone che arriva.', 'Guardia alzata all’ultimo istante: parata, e contrattacco più forte.', 'Di fianco la guardia copre poco: gira con il perno e colpisci.', 'Una schivata dietro l’altra costa fiato. Lontano, con le mani ferme, torna in fretta.',
      'Colpo firma: due dita insieme quando la linea della grinta è piena, poi un tocco quando il cerchio si chiude.', 'Pausa: tocca il tempo, in alto al centro.', 'Telecamera: trascina un dito nella parte alta dello schermo per girarla, due dita per avvicinarla, due tocchi per cambiare vista.', 'Se i diretti ti escono montanti, o il contrario: Opzioni, Montante.'],
    keys: ['Tastiera: WASD i passi, Q ed E le schivate, J e L diretti, U e O ganci, K e I montanti, M e punto al corpo, Spazio guardia, Maiusc guardia bassa, Z e X perno, F o Invio colpo firma, Esc pausa. Telecamera: frecce, C cambia vista, 0 la rimette a posto. Con il mouse: tasto destro e rotella.',
      'Gamepad: levetta sinistra i passi, levetta destra le schivate, X e Y diretti, A e B ganci; con LB tenuto al corpo, con RB montanti, LB e RB insieme il colpo firma. Grilletto destro guardia alta, sinistro guardia bassa. Croce: destra e sinistra perno, su e giù la distanza della telecamera. Levetta destra premuta cambia vista, Menu la pausa.'],
  },
  credits: ['Ideazione, codice, animazioni, musica e suoni: originali di questo gioco.', 'Corpi e volti ricavati dal modello base di MakeHuman (CC0).', 'Grafica 3D: three.js (licenza MIT).', 'Contorni delle terre del mappamondo: Natural Earth (pubblico dominio).', 'Caratteri: Anton, Bowlby One, Barlow Condensed (OFL), Ultra (Apache 2.0).', 'Personaggi, luoghi e fatti sono inventati.'],

  /** Ada's lesson. steps: what she says; then: once the first half is done; keys: what does it on a keyboard. */
  lesson: {
    title: 'Lezione di Ada', skip: 'Salta la lezione', ask: 'Ho tolto tutti i pulsanti: adesso conta solo il gesto. Vieni, lo proviamo in due minuti.', go: 'Prova', news: 'Comandi nuovi', tap: 'Tocca per continuare',
    steps: {
      hello: 'Io sono Ada. Il pollice sinistro sono le gambe, il destro le mani. Niente pulsanti: guarda il gesto e fallo tuo.', walk: 'Trascina il pollice sinistro e vai sulla luce.',
      jab: 'Pollice destro, un tocco rapido: jab.', cross: 'Scorri in avanti, corto: diretto.', hook: 'In diagonale verso sinistra: gancio sinistro.', hookR: 'Dall’altra parte: gancio destro.', upper: 'Dal basso verso l’alto, lungo: montante.', body: 'Scorri in giù: colpo al corpo.',
      guard: 'Ora tiro io. Tieni premuto: è la guardia.', right: 'Il guantone sbianca e parte. Scorri a destra: schivata!', left: 'Adesso un gancio, dall’altra parte. Scorri a sinistra!', counter: 'Questa è la boxe: schiva a destra…', low: 'Miro al corpo. Tieni premuto e scendi con il pollice.', pivot: 'Sinistro in avanti, destro di lato: mi giri intorno.',
      bye: 'Schivare e rispondere: adesso sei un pugile. Per fermarti tocca il tempo, in alto. Vai, fammi vedere.',
    },
    then: { counter: '…e rispondi subito!', pivot: 'Sei al mio fianco, sono scoperta. Colpisci!' },
    desk: {
      hello: 'Io sono Ada. Una mano per le gambe, una per i pugni. Tutto qui.', walk: 'Muoviti. Vai sulla luce.', jab: 'Jab, con la mano davanti.', cross: 'Adesso il diretto, con l’altra.', hook: 'Gancio sinistro.', hookR: 'Gancio destro.', upper: 'Montante.', body: 'Al corpo.', right: 'Il guantone sbianca e parte. Schiva a destra!', left: 'Adesso un gancio, dall’altra parte. Schiva a sinistra!',
      guard: 'Ora tiro io. Tieni la guardia.', low: 'Miro al corpo. Guardia bassa.', pivot: 'Girami intorno, sul piede davanti.',
    },
    keys: { walk: 'WASD', jab: 'J', cross: 'L', hook: 'U', hookR: 'O', upper: 'I', body: '.', guard: 'Spazio', right: 'E', left: 'Q', counter: 'E', counter2: 'L', low: 'Maiusc', pivot: 'X', pivot2: 'J' },
    why: { late: 'Tardi', early: 'Presto', slow: 'Più in fretta', high: 'Più in basso!', guard: 'Niente guardia: schiva', other: 'Ancora', side: 'Dall’altra parte', far: 'Più vicino', still: 'Solo un tocco', flick: 'Scorri in avanti', short: 'Più corto', long: 'Più lungo, dal basso', slant: 'Più in diagonale', upright: 'Più dritto', down: 'Dritto in giù' },
  },
  tips: { slip: 'Guantone acceso: scorri dal lato opposto', guard: 'Colpo al corpo: tieni premuto e scendi', pause: 'Per la pausa tocca il tempo, in alto', pierce: 'Rosso: la guardia non basta, schiva', tired: 'Sei stanco: fermati un attimo', covered: 'Guardia alta? Scorri in giù: al corpo', low: 'Guardia bassa? Colpisci alla testa', grit: 'Grinta piena: tocca con due dita insieme',
    counter: 'Schivato! Rispondi subito', walk: 'Trascina il pollice sinistro: ti muovi', far: 'Sei lontano: trascina in su il pollice sinistro', hook: 'Gancio: non schivare verso il guantone', ropes: 'Sei alle corde: sinistro in avanti, destro di lato, e giri' },
  /** The same advice for a keyboard, where it has other names. */
  tipKeys: { slip: 'Schiva dal lato opposto al guantone acceso', pause: 'Esc per la pausa', covered: 'Guardia alta? Colpisci al corpo', guard: 'Colpo al corpo: tieni Maiusc, guardia bassa', counter: 'Schivato! Rispondi subito', walk: 'WASD: ti muovi', far: 'Sei lontano: W per avvicinarti', ropes: 'Sei alle corde: Z o X, e giri', grit: 'Premi F' },
};

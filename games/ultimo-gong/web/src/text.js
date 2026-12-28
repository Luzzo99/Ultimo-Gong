// Every word the interface says, in one place. Opponent texts live in roster.js; the economy of the career, the ring and the pages of the career bring theirs from text-money.js, text-ring.js and text-career.js, joined at the end.
import { CAREER, MORE } from './text-career.js';
import { MONEY } from './text-money.js';
import { RING } from './text-ring.js';
/** 12.480 */
export const dots = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const OTHER = { sinistra: 'destra', destra: 'sinistra', sinistro: 'destro', destro: 'sinistro' };
/** Words about the glass for whoever has the two buttons, and the thumb that walks, the other way round. The sides are hands, and never change. */
export const sided = (t, flip) => (flip ? t.replace(/(in basso a|pollice) (sinistr[ao]|destr[ao])/gi, (_, a, b) => `${a} ${OTHER[b]}`) : t);
/** How a fight ended, inside a sentence: 'per KO alla 2ª ripresa'. */
const ended = (r) => (r.how === 'PUNTI' ? 'ai punti' : `${r.how === 'TKO' ? 'per KO tecnico' : 'per KO'} alla ${r.round}ª ripresa`);
export const T = {
  title: 'Oath of the Ring',
  tapStart: 'Tocca il gong', searching: 'Cerco la tua carriera…',
  loading: ['Fasciamo le mani…', 'Accendiamo le luci…', 'Il pubblico prende posto…', 'Ada cerca gli occhiali…'],
  noGl: 'Questo dispositivo non riesce a mostrare la grafica 3D (serve WebGL 2). Prova con un browser aggiornato.', noGlApp: 'Questo dispositivo non riesce a mostrare la grafica 3D (serve WebGL 2). Aggiorna il sistema e riprova.',
  crash: 'Qualcosa è andato storto. Tocca lo schermo per ripartire: i progressi sono salvati.',
  fetch: 'Questo pugile non è ancora arrivato sul tuo dispositivo. Controlla la rete e tocca lo schermo per riprovare: i progressi sono salvati.',

  home: {
    strip: {
      steps: ['Mettilo fra le tue app', 'Schermo intero, anche senza rete', 'Come'], ask: ['Mettilo fra le tue app', 'Schermo intero, anche senza rete', 'Installa'],
      news: ['Versione nuova', 'La tua carriera resta com’è', 'Aggiorna'], copy: ['Preparo il gioco', 'Tra poco andrà anche senza rete'], ready: ['Tutto pronto', 'Da adesso va anche senza rete'],
    },
    title: 'Mettilo fra le tue app', why: 'Avrà la sua icona, lo schermo intero, e andrà anche senza rete.',
    steps: ['In Safari tocca # Condividi. Se non c’è, tocca prima i tre puntini.', 'Scorri l’elenco e scegli «Aggiungi alla schermata Home».', 'Lascia acceso «Apri come app web» e tocca Aggiungi.', 'Da lì in poi apri il gioco dalla sua icona.'],
    note: 'Fallo prima di cominciare: l’app tiene una carriera tutta sua, e la conserva. Safari invece cancella i progressi di chi non gioca per una settimana.', shut: 'Ho capito',
    kept: 'Il gioco è tutto su questo dispositivo: va anche senza rete.', fresh: 'Arriva la versione nuova', version: (v) => `Versione ${v}`,
  },

  create: { title: 'Chi sale sul ring?', name: 'Nome', namePh: 'Il tuo nome', nick: 'Come ti chiama il pubblico', guard: 'Guardia', right: 'Destro', left: 'Mancino', rightHint: 'Diretto forte con la destra', leftHint: 'Diretto forte con la sinistra', go: 'Entra in palestra', random: 'Dado' },
  looks: { p_nino: 'Nino', p_malik: 'Malik', p_kenji: 'Kenji', p_rocco: 'Rocco' },
  maker: {
    open: 'Crea il tuo pugile', title: 'Il tuo pugile', tabs: { body: 'Corpo', head: 'Volto', hair: 'Capelli', beard: 'Barba', skin: 'Pelle' }, height: 'Altezza', reach: (cm) => `allungo ${cm}`,
    sliders: { weight: 'Peso', muscle: 'Muscolatura', frame: 'Corporatura', waist: 'Vita', neck: 'Collo', arms: 'Lunghezza braccia', legs: 'Lunghezza gambe', face: 'Larghezza testa', jaw: 'Mascella', chin: 'Mento', cheeks: 'Zigomi', nose: 'Larghezza naso', noselen: 'Lunghezza naso', hump: 'Gobba del naso', brow: 'Sopracciglia', mouth: 'Bocca', lips: 'Labbra', ears: 'Orecchie a sventola' },
    cut: 'Taglio', cuts: { bald: 'Calvo', buzz: 'Rasato', crop: 'Corto', fade: 'Sfumato', slick: 'Indietro', curly: 'Ricci', mohawk: 'Cresta', monk: 'Chierica' }, tint: 'Colore di capelli e barba',
    beard: 'Barba', beards: ['Nessuna', 'Ombra', 'Baffi', 'Pizzetto', 'Corta', 'Folta'], skin: 'Carnagione', eyes: 'Occhi', own: 'Com’era',
    fair: 'Altezza e peso cambiano la categoria e l’aspetto sul ring. Le statistiche restano quelle che ti sei allenato.',
    reset: 'Torna com’era', save: 'Salva', unsaved: 'Vuoi tenere le modifiche?', drop: 'Lascia perdere', stay: 'Continua a modificare', failed: 'Non riesco a caricare l’editor. Riprova con la connessione.',
  },
  names: { p_nino: 'Nino Ferraro', p_malik: 'Malik Diallo', p_kenji: 'Kenji Mori', p_rocco: 'Rocco Greco' },

  hub: { next: 'Prossimo incontro', rematch: 'Rivincita', train: 'Allenamento', locker: 'Spogliatoio', board: 'Tabellone', combos: 'Tecniche', roster: 'Pugili', free: 'Incontro libero', options: 'Impostazioni', champion: 'Campione in carica', sessions: (n) => (n === 1 ? '1 seduta' : `${n} sedute`), none: 'Nessuna seduta', purse: 'Borsa' },
  adaFound: 'Ho tenuto i guantoni al tuo posto. Si riprende da qui.',
  adaHub: [
    'Una mano per ogni pollice. Il resto è pazienza.',
    'Chi colpisce per primo fa rumore. Chi colpisce per ultimo torna a casa.',
    'Al corpo, ragazzo. La testa si muove, le costole no.',
    'Una schivata all’ultimo istante vale tre pugni.',
    'Senza fiato tiri lo stesso, ma non fai male a nessuno.',
    'Quel gong l’ho visto suonare per tutti. Fallo suonare per te.',
  ],
  adaBefore: 'Prima ti alleni, poi sali. Hai ancora sedute da spendere.',

  /** The ten stats of a boxer, from 1 to 100 (stats.js), the six ranks and how one grows. */
  stats: { power: 'Potenza', speed: 'Velocità', accuracy: 'Precisione', technique: 'Tecnica', defense: 'Difesa', evasion: 'Schivata', stamina: 'Resistenza', recovery: 'Recupero', balance: 'Equilibrio', chin: 'Incasso' },
  ranks: { rookie: 'Rookie', amateur: 'Amateur', pro: 'Pro', elite: 'Elite', legend: 'Legend', mythic: 'Mythic' },
  growth: {
    foe: 'Da avversario', mine: 'Nel tuo angolo', level: (n) => `Livello ${n}`, up: (n) => `Livello ${n}!`, limit: (n) => `può arrivare a ${n}`,
    xp: (a, b) => `${a} di ${b} esperienza per salire di livello`, gained: (n) => `+${n} esperienza`, strong: 'Punti di forza', weak: 'Da migliorare',
    combo: 'Combinazione firma', comboSay: 'Solo quando combatti con lui: l’ultimo colpo della serie fa molto più male.',
    how: 'Il fisico si costruisce in palestra. Ogni livello porta tre punti di mestiere: a precisione, tecnica, difesa, schivata o equilibrio, secondo quello che fai di più. L’esperienza la dà ogni allenamento, e molta di più ogni incontro.',
  },
  /** Who trains, and what it leaves. */
  pupil: {
    who: 'Si allena', change: 'Cambia', mine: 'Le sue qualità', all: 'Un po’ di tutto', more: 'Per variare', lone: 'Batti un avversario e potrai allenare anche lui.', wait: (n) => `${n} sta arrivando in palestra…`, late: (n) => `${n} non è ancora arrivato: riprova con la rete accesa.`,
    how: 'In palestra crescono tutte le sue qualità, fino a metà strada dal suo limite. Il resto lo impara solo sul ring.', roof: 'In grigio chiaro, fin dove arriva la palestra.',
    points: (n) => `${n} punti`, owed: 'I punti del livello li prende sul ring, al prossimo incontro.', thin: 'Ormai qui impara poco: gli serve un incontro.', idle: 'Senza lavoro non si impara niente.',
  },
  /** The notebook of the gym. */
  book: {
    title: 'Quaderno', last: (n) => (n === 1 ? 'L’ultimo allenamento' : `Gli ultimi ${n} allenamenti`), none: (n) => `${n} non ha ancora un allenamento scritto qui.`, pages: (n) => (n === 1 ? 'pagina' : 'pagine'), work: 'Precisione media', xp: 'Esperienza',
    empty: 'Il quaderno è ancora bianco.', emptySay: 'Ogni allenamento lascia una riga: il giorno, chi si è allenato, com’è andata e che cosa è cresciuto. Ne restano trenta.', still: 'Qualità ferme', go: 'Allenati',
    days: ['Oggi', 'Ieri'], old: 'Qualche tempo fa', months: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  },
  drills: {
    fast: { name: 'Sacco veloce', how: 'Luce verde: colpisci con un pollice e poi con l’altro, più in fretta che puoi. Luce rossa: fermati subito. Chi continua a picchiare sul rosso butta via la raffica.', keys: 'J o A la sinistra, L o D la destra.' },

    spar: { name: 'Sparring', how: 'Un minuto vero con un compagno di palestra, guantoni grossi e nessun KO. Contano i colpi puliti, le schivate, le deviazioni, e più di tutto le risposte dopo aver difeso.', keys: 'Gli stessi comandi di un incontro.' },

    run: { name: 'Corsa', how: 'Un tocco per ogni passo, un pollice per gamba. Tieni l’ago nella fascia: si sposta in salita, in discesa e negli scatti. Fuori ritmo il fiato cala: finito quello, finita la corsa.', keys: 'J o A la sinistra, L o D la destra.' },

    circuit: { name: 'Circuito completo', how: 'Una stazione dopo l’altra, senza riposo. Ognuna si comanda come il suo esercizio, e la fila di colpi riusciti continua da una all’altra. Chi sbaglia poco prende la spunta: stazione pulita, e punti in più.', keys: 'Gli stessi comandi di ogni esercizio.' },

    bag: { name: 'Sacco pesante', how: 'Colpisci quando il sacco torna verso di te. In alto leggi la serie: il lato è la mano, il disegno è il gesto. Finché resta pulita, ogni colpo pesa di più.', keys: 'J e L diretti, U e O ganci, K e I montanti, M e . al corpo.' },
    ball: { name: 'Pera veloce', how: 'Due pollici, metà schermo per mano: tocca il lato che si accende, a tempo. Se tieni il ritmo la pera accelera.', keys: 'J o A la sinistra, L o D la destra.' },
    dodge: { name: 'Schivate', how: 'Guantone arancio: tocca la schivata. Luce verde: tocca il lato di quella mano, è disegnato lì. Se non si accende niente è una finta: resta fermo.', keys: 'Q ed E schivano, J e L colpiscono.' },
    rope: { name: 'Corda', how: 'Tocca il lato che si accende, a ogni giro. «Doppio» vuol dire due pollici insieme. Chi inciampa perde fiato: finito quello, finita la prova.', keys: 'J o A la sinistra, L o D la destra, insieme per il doppio salto.' },
    mitts: { name: 'Colpitori', how: 'Ada apre un guanto con sopra un gesto: fallo dal lato disegnato, quando il cerchio si chiude. Se il suo guantone si accende d’arancio, prima tocca la schivata e poi rispondi.', keys: 'J e L diretti, U e O ganci, K e I montanti, M e . al corpo, Q ed E schivate.' },
    feet: { name: 'Gambe', how: 'Qui cammini tu: trascina il pollice sinistro e arriva sul cerchio prima che si stringa. Cerchio verde: entra, e tocca il lato della mano che si accende. Non restare fermo davanti ad Ada.', keys: 'W A S D per camminare, Z e X per girarle intorno, J e L colpiscono.' },
    block: { name: 'Difesa', how: 'Tieni premuta la parata, che ferma i colpi: alzata all’ultimo istante li devia. Al corpo, due tocchi e il secondo lo tieni. Finita la serie si apre un guanto verde: rispondi con quella mano.', keys: 'Spazio la guardia, Maiusc la guardia bassa, J e L rispondono, Q ed E schivano.' },
  },
  levels: ['Novizio', 'Dilettante', 'Professionista', 'Sfidante', 'Campione'], level: 'Livello',
  /** The three goals of a level: in full on the page, short while he works. */
  goals: {
    points: (n) => `${dots(n)} punti`, series: (n, k) => (k === 'bag' ? `${n} serie pulite` : `${n} combinazioni pulite`), heavy: (n, k, L) => `${n} colpi da ${L.heavy} kg in su`, hits: (n) => `${n} colpi a segno`, pace: (n) => `Ritmo di ${n} colpi al minuto`, perfect: (n) => `${n} schivate perfette`, react: (n) => `Reazione media entro ${n} millesimi`,
    streak: (n) => `${n} di fila`, breath: (n) => `Arriva in fondo con ${n}% di fiato`, doubles: (n) => `${n} doppi salti`, run: (n) => `${n} colpi perfetti di fila`, slips: (n) => `${n} schivate`, quick: (n) => `${n} cerchi al volo`, strikes: (n) => `${n} colpi sui cerchi verdi`, taken: (n) => (n ? `Non più di ${n} colpi presi` : 'Nessun colpo preso'), parries: (n) => `${n} deviazioni`, counters: (n) => `${n} contrattacchi`, stops: (n) => `${n} fermate pulite`, metres: (n) => `${n} metri`, stations: (n) => (n === 1 ? 'Una stazione pulita' : `${n} stazioni pulite`),
  },
  goal: { points: 'punti', series: 'serie', heavy: 'pesanti', hits: 'a segno', pace: 'al min', perfect: 'perfette', react: 'ms', streak: 'di fila', breath: 'fiato oltre', doubles: 'doppi', run: 'perfetti di fila', slips: 'schivate', quick: 'al volo', strikes: 'sui verdi', taken: 'presi', parries: 'deviazioni', counters: 'risposte', stops: 'fermate', metres: 'metri', stations: 'stazioni' },
  fast: { go: 'Colpisci!', again: 'Ancora!', stop: 'Fermo!', wait: 'Occhio…', ready: 'Pronto', with: { L: 'Prima la sinistra!', R: 'Prima la destra!' }, lost: 'Raffica persa', pace: (n) => `${n} al minuto` }, red: 'Era rosso', swap: 'Altra mano', short: 'Più in fretta',
  station: (i, of) => `Stazione ${i} di ${of}`,
  tour: { clean: 'Stazione pulita', change: 'Cambio!', ask: { bag: 'Colpisci quando il sacco torna', ball: 'Una mano alla volta, a ritmo', fast: 'Raffiche sul verde, fermo sul rosso', rope: 'Un tocco a ogni giro di corda', mitts: 'Colpisci il guanto che si apre' } },
  steps: { alt: 'Passo alternato', both: 'Piedi uniti', twice: 'Doppi salti', flat: 'In piano', up: 'Salita', down: 'Discesa', sprint: 'Scatto' }, both: 'Insieme', any: 'Dove vuoi',
  series: 'Serie pulita',
  road: { city: 'Porto Cenere', name: 'Lungomare, le sei', text: 'La corsa si fa sempre qui, a casa, prima che il paese si svegli.', clean: 'Tratto pulito', then: (w) => `Poi ${w.toLowerCase()}`, metres: (n) => `${n} m` },
  prize: (n, name) => `${name}: ti mancano ${n === 1 ? 'una stella' : `${n} stelle`}`, prizeDone: 'Hai tutti i premi della palestra', prizeWon: (name) => `Premio: ${name}`, opened: (n) => `Aperto il livello ${n}`, star: (n) => (n === 1 ? '1 stella' : `${n} stelle`), starPay: (n) => `Ogni stella nuova vale ${MONEY.pt(n)}`, passed: 'Il primo obiettivo apre il livello dopo', bestWork: (n) => `Precisione migliore ${n}%`, work: 'Precisione', points: 'punti', nextLevel: 'Livello dopo', reaction: (n) => `${n} ms`, kilos: (n) => `${n} kg`, dropped: 'Senza fiato',
  trainTitle: 'Una seduta fa crescere le qualità.', trainNone: 'Per oggi basta. Le sedute tornano dopo ogni incontro.', trainFree: 'Prova libera', trainFreeHint: 'Senza sedute le qualità non salgono, ma stelle, record e premi sì.',
  sparring: 'Oggi sul ring con te',
  drillEnd: ['Ci sei quasi.', 'Livello superato', 'Bene così!', 'Magnifico!'], go: 'Via', record: 'record', newRecord: 'Nuovo record', idleGoal: 'Servono più punti', again: 'Ancora', back: 'Indietro', next: 'Avanti', quit: 'Esci', close: 'Chiudi',
  perfect: 'Perfetto', good: 'Bene', late: 'Tardi', early: 'Presto', wrong: 'Altro colpo', miss: 'Perso', trip: 'Inciampato', rush: 'Rallenta', drag: 'Più svelto', uneven: 'Passo irregolare', still: 'Corri!', half: 'Insieme!', hit: 'Preso', quick: 'Al volo', calm: 'Finta vista', bait: 'Era una finta', hands: 'Schiva, non parare', far: 'Resta vicino', parry: 'Deviato', counter: 'Contrattacco', strike: 'A segno', slow: 'Rispondi!', high: 'Guardia alta', low: 'Guardia bassa',

  locker: { gloves: 'Guantoni', shorts: 'Calzoncini', boots: 'Stivaletti', socks: 'Calzettoni', wraps: 'Fasce', acc: 'Accessori', free: 'Gratuiti', earned: 'Dalla carriera', wins: (n) => (n === 1 ? '1 vittoria' : `${n} vittorie`), needWins: (n) => (n === 1 ? 'Ancora una vittoria' : `Ancora ${n} vittorie`), unlocked: (where, name) => `${where}: hai sbloccato «${name}»`, buy: 'Compra', wear: 'Indossa', worn: 'Addosso', owned: 'Tuo', guard: 'Guardia', poor: 'Le Monete non bastano', need: (n) => `ne servono ${n}`, noPerk: 'Solo estetica', one: { gloves: 'Guantoni', shorts: 'Calzoncini', boots: 'Stivaletti', socks: 'Calzettoni', wraps: 'Fasce', guard: 'Paradenti', band: 'Bracciale' }, dare: 'Sfida', from: (n, c) => `Si vince: ${n}, ${c}` },
  perks: { power: 'Potenza', speed: 'Velocità', grit: 'Grinta', guard: 'Guardia', hp: 'Vita', stamina: 'Fiato', chin: 'Mascella' },

  /** The map of the world tour. */
  map: {
    title: 'Giro del mondo', all: 'Mondo', tile: 'Giro del mondo', here: 'Sei qui', fresh: 'Appena aperta', news: 'Zona nuova', half: 'A metà', yours: 'Ti aspettano a casa',
    kind: { gym: 'Palestra', bout: 'Incontro', cup: 'Torneo', title: 'Campionato', dare: 'Sfida speciale', rival: 'Sfidante', defence: 'Difesa del titolo', legend: 'Leggenda' }, short: { defence: 'Difesa', legend: 'Leggenda' }, icons: { gym: 'train', bout: 'glove', cup: 'cup', title: 'belt', dare: 'dare', rival: 'glove', defence: 'belt', legend: 'gong' },
    rivals: 'Sfidanti', rivalsSay: 'Un pugile, una città. Nessuno ti obbliga: ma ognuno è una borsa, una seduta in palestra e un nome in più.', champs: 'I campioni di categoria', champ5: 'Campione di categoria', champsSay: 'Ognuno ha la sua cintura, e nessuno vuole dividerla con te.',
    intro: 'Sette titoli in sette zone. Poi si torna a casa, per quello che conta.', wonWorld: 'Sette titoli e il mondiale. Ma i campioni delle categorie dicono che una cintura sola non basta.', wonFive: 'Il mondiale e le cinque cinture. Da oggi sono gli altri a bussare alla tua porta.', wonAll: 'Da sconosciuto a leggenda. Non resta nessuno, ma le stagioni ricominciano sempre.',
    act: 'La leggenda', actSay: 'In cinque rivogliono la cintura, e tre Leggende ti aspettano a casa loro. Intanto i giornali cercano la tua storia, e ne trovano un’altra.', actNew: 'Novità', actAsk: 'Non è finita: in cinque rivogliono la cintura, e tre Leggende ti aspettano.', actGo: 'Vediamo chi sono',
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
  /** The main menu: its eight entries, what each says of itself today, and the words of the pages behind them. */
  menu: {
    career: 'Carriera', quick: 'Combattimento rapido', multi: 'Multiplayer', train: 'Allenamento', custom: 'Personalizzazione pugile', rank: 'Classifiche', shop: 'Negozio', options: 'Impostazioni', crawl: 'Dal ring',
    rounds: (n) => (n === 1 ? '1 ripresa' : `${n} riprese`), record: (r) => `${r.w}V ${r.l}S${r.d ? ` ${r.d}P` : ''} · ${r.ko} KO`,
    say: {
      next: (n) => `Prossimo: ${n}`, cup: (n) => n, half: (w) => `Riprendi: ${w}`, title: (c) => `Titolo in palio, ${c}`, rematch: 'Ogni rivincita è aperta',
      quick: (n) => `${n} avversari, subito sul ring`, train: (n) => (n === 1 ? '1 seduta pronta' : `${n} sedute pronte`), trainFree: (n) => `${n} esercizi, prova libera`, custom: 'Volto, guardia, attrezzatura',
      rank: (n) => `Sei ${n}º al mondo`, shop: (n) => (n === 1 ? '1 pezzo alla tua portata' : `${n} pezzi alla tua portata`), save: MONEY.money.shop.short, owned: 'Hai già tutto', options: 'Comandi, audio, grafica',
    },
    /** The line that runs under the main menu. */
    news: {
      debut: (n) => `Porto Cenere ha un pugile nuovo: ${n}`, record: (w, l, d, ko) => `${w === 1 ? '1 vittoria' : `${w} vittorie`}, ${l === 1 ? '1 sconfitta' : `${l} sconfitte`}${d ? `, ${d === 1 ? '1 pari' : `${d} pari`}` : ''}, ${ko} per KO`, beaten: (n) => `Battuto ${n}`, seasons: (n) => (n === 1 ? 'Una stagione vinta' : `${n} stagioni vinte`), waits: (n, p) => `${n} ti aspetta: ${p}`,
      /** What the papers wrote after each stop of the act of the legend. */
      act: { 'le-difesa1': 'Prima difesa riuscita: i giornali scoprono Porto Cenere', 'le-campana': 'Traverso: «Il vostro gong l’ho fuso io, per uno che partiva»', 'le-difesa2': 'Sul muro della palestra il segno di una cornice più vecchia', 'le-baleniere': 'Nuuk si ricorda di Ada: «Stava all’angolo di un altro»', 'le-difesa3': 'Il marinaio: «Un campione, a Porto Cenere, c’è già stato»', 'le-monsone': 'Da Calcutta la foto di un pugile che sorride. Dietro, il nostro mare', 'le-difesa4': 'Negli archivi spunta l’uomo del primo gong', 'le-difesa5': 'Cinque difese su cinque. Ada non risponde alle domande', 'le-ultimo': 'Due foto sullo stesso muro: Porto Cenere ha la sua leggenda' },
      rank: (n, who, gap) => `${n}º al mondo${who ? `, davanti c’è ${who} a ${gap === 1 ? 'un punto' : `${dots(gap)} punti`}` : ''}`, first: 'Numero uno del mondo', belts: (n) => (n === 1 ? 'Una cintura in bacheca' : `${n} cinture in bacheca`), prize: (n, g) => `${n === 1 ? 'Manca una stella' : `Mancano ${n} stelle`} al premio di Ada: ${g}`,
    },
    car: { book: (r, ko) => `${r}, ${ko} per KO`, sheet: (n) => `Tutto su ${n}`, go: 'Sul ring', rematch: 'Scegli la rivincita', resume: (w) => `Riprendi: ${w}`, trip: (c) => `Parti per ${c}`, titles: (n) => `Titoli: ${n} su 7`, noTitles: 'Sette titoli da vincere', board: (n, of) => `Battuti ${n} su ${of}`, boardDone: 'Battuti tutti e nove' },
    tape: { record: 'Record', worth: 'Valore', reach: 'Allungo', weight: 'Peso' },
    quickly: { foe: 'L’altro angolo', me: 'Il tuo angolo', sides: ['Carriera', 'Online'], apart: 'Non conta per la carriera e non dà premi.', moreOn: 'I pugili che prendi in Vetrina li ritrovi qui.', lot: 'A sorte', lotSay: 'Lo scopri sul ring', go: 'Combatti subito', against: (n, p) => `Contro ${n}: ${p}`, surprise: 'Avversario e ring a sorpresa', terms: 'Fuori carriera: niente borsa, niente record', more: 'Chi batti in carriera lo ritrovi qui: da sfidare, o da portare tu sul ring.' },
    /** A friend's boxer, led by the computer. r: { won, draw, how, round }, seen by who has written. */
    post: {
      friend: 'Il pugile del tuo amico', fight: 'Sul ring', led: (n) => `Sul ring ${n} lo guida il computer, con i numeri e le abitudini del tuo amico. Niente borsa e niente record.`, as: 'Così com’è', even: 'Alla pari', drop: 'Lascia perdere',
      side: { up: (a, b) => `È più forte di te: ${b} contro ${a}.`, even: () => 'Siete alla pari.', down: (a, b) => `Sei più forte tu: ${a} contro ${b}.` },
      title: 'Gioca con un amico', liveWay: ['Dal vivo', 'Due telefoni, un ring, nello stesso momento. Serve la rete.'], mailWay: ['Con un messaggio', 'Il tuo amico riceve il tuo pugile e lo affronta quando vuole: lo guida il computer.'],
      send: 'Manda il tuo pugile', copied: 'Copiato: incollalo in un messaggio',
      got: 'Ti è arrivato qualcosa?', ph: 'Incolla qui il messaggio', phLive: 'Incolla il messaggio o il codice', open: 'Apri', byHand: 'Copia questo testo e mandalo al tuo amico.',
      bad: { none: 'Qui dentro non c’è nessun pugile. Copia tutto il messaggio e riprova.', neither: 'Qui dentro non c’è un pugile, e nemmeno un codice di sei lettere. Copia tutto il messaggio e riprova.', broken: 'Al messaggio manca un pezzo. Copialo intero, o fattelo rimandare.', newer: 'Viene da una versione più nuova del gioco. Chiudilo e riaprilo con la rete accesa, poi riprova.', live: 'È il codice di una sfida dal vivo, ma adesso il ring dal vivo è spento. Fatti mandare il suo pugile con un messaggio.' },
      own: 'Questo sei tu: il messaggio va mandato a un amico. Intanto puoi affrontare il tuo doppio.', waits: (n) => (n ? `${n} ti ha sfidato` : 'Ti è arrivata una sfida'), busy: (n) => `${n ? `${n} ti ha sfidato` : 'Ti è arrivata una sfida'}: ti aspetta in Multiplayer`,
      answer: (n, r) => (r.draw ? `${n} dice che è finita pari con il tuo pugile.` : r.won ? `${n} dice di aver battuto il tuo pugile ${ended(r)}.` : `${n} ha perso contro il tuo pugile ${ended(r)}.`), yours: 'Adesso tocca a te: ecco il suo.', reply: 'Rispondi alla sfida', replySay: (n) => `Fai sapere a ${n} com’è andata, e manda il tuo pugile.`,
      invite: (n) => `${n} ti sfida su Oath of the Ring: affronta il suo pugile, guidato dal computer.`, back: (n, r) => `${r.draw ? `${n} e il tuo pugile hanno fatto pari` : r.won ? `${n} ha battuto il tuo pugile` : `Il tuo pugile ha battuto ${n}`} ${ended(r)}. Adesso affronta il suo, su Oath of the Ring.`,
      byLink: 'Se hai il gioco fra le tue app, copia il messaggio e incollalo in Multiplayer.', byCode: 'Copia questo codice e incollalo nel gioco, in Multiplayer:',
    },
    gym: { left: (n) => (n === 1 ? 'seduta' : 'sedute'), lesson: 'I gesti, uno per uno, con Ada', combos: 'Contrattacchi speciali, mosse finali, serie' },
    own: { shop: 'Altri pezzi in negozio' },
    shopping: { online: ['Vetrina online', 'Per il tuo pugile online: con Coins e gemme del profilo'], won: 'Si vince', stars: (n) => (n === 1 ? 'Manca una stella: allenati' : `Mancano ${n} stelle: allenati`) },
    table: {
      tabs: ['Mondo', 'Cinture', 'Record'], all: 'Tutti i pesi', points: (n) => `${n} punti`, goal: (b, n) => `In palio adesso: ${b}${n ? `. La tiene ${n}` : ''}`, closed: 'Per la prima si comincia battendo gli sfidanti di casa', allBelts: 'Tutte tue. Non resta nessuno.', ofWeight: 'Cintura di categoria', yours: 'Tua', open: 'Puoi sfidarlo', shut: 'La tiene lui',
      rec: { fights: 'Incontri', w: 'Vittorie', l: 'Sconfitte', d: 'Pareggi', ko: 'KO', kos: (n) => (n === 1 ? '1 vittoria per KO' : `${n} vittorie per KO`), beaten: 'Pugili battuti', belts: 'Cinture', tour: 'Giro del mondo', best: 'La vittoria più grande', gym: 'In palestra', never: 'Mai provato', combo: (n, k) => `La tua combinazione: ${n}. Combinazioni riuscite: ${dots(k)}.` },
    },
  },
  /** Everybody there is to meet, and the card of each. The ten stats and the lines about his head are made by profile.js. */
  roster: {
    tile: 'Pugili', title: 'Pugili', seen: (n, of) => `Incontrati ${n} su ${of}`, all: 'Tutti', champs: 'Campioni', unknown: 'Non l’hai ancora incontrato', beaten: 'Battuto', todo: 'Da battere', prev: 'Il pugile prima', next: 'Il pugile dopo',
    lock: 'Battilo in carriera: da allora potrai sfidarlo quando vuoi, e salire sul ring al posto suo.', dare: 'Sfidalo', play: 'Combatti con lui', late: 'Il suo modello non è ancora arrivato sul dispositivo: per ora c’è il manifesto.',
    height: 'Altezza', weight: 'Peso', reach: 'Allungo', class: 'Categoria', stance: 'Guardia', record: 'Record', worth: 'Valore', think: 'Come ragiona', sig: 'Colpo firma', cm: (n) => `${n} cm`, kg: (n) => `${String(n).replace('.', ',')} kg`, stances: ['Normale', 'Mancina'],
    classes: { piuma: 'Piuma', leggeri: 'Leggeri', welter: 'Welter', medi: 'Medi', supermedi: 'Supermedi', mediomassimi: 'Mediomassimi', cruiser: 'Massimi leggeri', massimi: 'Massimi' },
    styles: { stilista: 'Stilista', incontrista: 'Incontrista', picchiatore: 'Picchiatore', incalzatore: 'Incalzatore', demolitore: 'Demolitore', velocista: 'Velocista', illusionista: 'Illusionista', incassatore: 'Incassatore', completo: 'Completo' },
    styleSay: {
      stilista: 'Boxa da lontano, col diretto. Vuole che tu non arrivi mai.', incontrista: 'Aspetta il tuo colpo per rispondere col suo. Chi parte per primo, paga.', picchiatore: 'Pochi complimenti: viene avanti e tira forte.',
      incalzatore: 'Non ti lascia respirare: tanti colpi, sempre addosso.', demolitore: 'Lavora al corpo finché non ti manca il fiato.', velocista: 'Mani e gambe più svelte delle tue. Colpisce, e non c’è già più.',
      illusionista: 'Finte, angoli, colpi che non partono. Non credergli mai.', incassatore: 'Li prende tutti e resta in piedi. Ci vuole pazienza.', completo: 'Sa fare tutto, e sceglie cosa in base a te.',
    },
    mind: {
      start: { study: 'Nel primo mezzo minuto ti studia, e impara in fretta.', rush: 'Parte a razzo all’inizio di ogni ripresa.', slow: 'Parte piano e cresce ripresa dopo ripresa.', none: 'Comincia come finisce: sempre allo stesso passo.' },
      hurt: { rage: 'Ferito si scatena: più colpi, meno guardia.', shell: 'Ferito si chiude, e risponde di rimessa.', flee: 'Ferito scappa e gira al largo.', cold: 'Ferito non cambia niente: resta lucido.', none: 'Ferito tira avanti come può.' },
      lead: { coast: 'In vantaggio amministra.', press: 'In vantaggio vuole chiudere prima del gong.' }, trail: { gamble: 'Se verso la fine è sotto ai punti, si gioca tutto.' },
      reads: { side: 'Impara da che parte schivi.', guard: 'Guarda dove tieni i guantoni, e mira altrove.', series: 'Conta quanti colpi tiri di fila.', step: 'Se entri sempre dritto, ti aspetta col diretto.' },
      ropes: { yes: 'Se hai le spalle alle corde, ha una serie pronta.' }, kill: { yes: 'Se ti vede barcollare, viene a finire il lavoro.' },
    },
  },
  /** A fight outside the career, between any two who have been beaten in it. */
  free: {
    tile: 'Incontro libero', title: 'Incontro libero', say: 'Fuori carriera: niente borsa e niente record. Chi combatte per te fa però esperienza.', me: 'Il tuo angolo', foe: 'L’altro angolo', you: 'Tu',
    none: 'Batti un pugile in carriera e lo ritrovi qui: da sfidare quando vuoi, o da portare tu sul ring.', rounds: (n) => `${n} riprese`, go: 'Combatti', again: 'Rivincita', out: 'Esci', pick: 'Scegli chi sta nell’altro angolo',
  },
  net: {
    title: 'Dal vivo', about: 'Le sfide dal vivo', say: 'Due telefoni, un ring. Pugili alla pari: conta come combatti. Niente borsa e niente record.',
    invited: (c) => `Ti hanno invitato alla sfida ${c}. Scegli il pugile, scrivi il tuo nome ed entra.`, me: 'Il tuo pugile', name: 'Il tuo nome', namePh: 'Come ti chiami', code: 'Hai un codice?', codePh: 'ABCDEF', join: 'Entra', joinCode: (c) => `Entra nella sfida ${c}`, still: (c) => `Eri nella sfida ${c} e il tuo posto è ancora tenuto.`, rejoin: 'Torna alla sfida', create: 'Crea la sfida',
    connecting: 'Mi collego…', give: 'Questo è il codice della sfida. Mandalo al tuo amico:', share: 'Invia l’invito', invite: (c) => `Ti sfido su Oath of the Ring. Codice della sfida: ${c}. Se hai il gioco fra le tue app, incolla questo messaggio in Multiplayer.`, copied: 'Invito copiato', waiting: 'In attesa dell’altro pugile…', open: 'Puoi uscire dal gioco per mandarlo: la sfida resta aperta per dieci minuti.',
    howTitle: 'Come si combatte', howText: 'Ogni lato dello schermo è una mano: un tocco è il diretto, scorrere è un altro pugno. Due pulsanti: parata in basso a sinistra, schivata in basso a destra. Qui sotto li vedi tutti.',
    ready: (n) => `In attesa di ${n}…`, waitOther: (n) => `Aspetto ${n}…`, chose: (n) => `${n} ha scelto. Tocca a te.`,
    cut: 'Collegamento perso. Provo a rientrare…', cutIn: (s) => `Collegamento perso. Hai ${s} s per rientrare, o l’incontro è perso.`, waitFor: (n, s) => `${n} ha perso il collegamento. Aspettiamo ${s} s.`, waitLoad: (n, s) => `${n} sta rientrando. Aspettiamo ${s} s.`, thenWon: 'Poi hai vinto tu.',
    backIn: (s) => (s > 0 ? `Sei di nuovo sul ring. In questo incontro puoi mancare ancora ${s} s in tutto.` : 'Sei di nuovo sul ring. In questo incontro non puoi più mancare.'), way: 'Per uscire tocca il tempo, in alto.', left: (n) => `${n} ha lasciato la sfida.`,
    errors: { unreachable: 'Il server non risponde. Controlla la connessione e riprova.', none: 'Non c’è nessuna sfida con questo codice. Controlla le lettere o fattene mandare uno nuovo.', full: 'Quella sfida è già al completo.', version: 'Il gioco è cambiato: chiudilo e riaprilo, poi riprova. Nelle app serve l’ultima versione del negozio.', taken: 'Codice occupato: riprova.', late: 'È passato un quarto d’ora senza combattere: la sfida è chiusa. Creane un’altra quando vuoi.', busy: 'Da questa rete arrivano troppe richieste insieme. Aspetta un minuto e riprova.', many: 'Da questa rete ci sono già troppe sfide aperte. Riprova quando una si chiude, oppure gioca con un messaggio.', tries: 'Da questa rete sono arrivati troppi codici sbagliati. Riprova tra un’ora, oppure crea tu la sfida.', spent: 'Per oggi da questa rete si è combattuto dal vivo abbastanza. Riprova domani, oppure gioca con un messaggio.', moved: 'La sfida è aperta in un’altra finestra del gioco, su questo telefono.', bad: 'Il server ha rifiutato la richiesta.', lost: 'Il collegamento si è interrotto e la sfida è chiusa. In un incontro perde chi resta via più di dieci secondi, o più di venti in tutto.' },
    friendly: 'Incontro amichevole: niente entra nella carriera.', you: 'Tu', gone: 'Sei rimasto fuori dal ring per più di dieci secondi, o più di venti in tutto: l’incontro è perso.', missing: (n) => `${n} è rimasto fuori dal ring troppo a lungo.`, nobody: 'Vi siete scollegati tutti e due: l’incontro non conta e nessuno ha perso.', renewed: 'Il server si è riavviato durante l’incontro: non conta e nessuno ha perso. Potete ricominciare.', again: 'Rivincita', asked: 'Chiesta', accept: 'Accetta', wants: (n) => `${n} vuole la rivincita.`, leave: 'Esci', retry: 'Riprova',
    live: 'Il ring non si ferma', back: 'Torna sul ring', forfeit: 'Abbandona', forfeitAsk: 'Lasci la sfida? Conta come sconfitta.', leaveAsk: 'Lasci la sfida? L’incontro non è ancora cominciato.', forfeitYes: 'Lascio', stay: 'Resto',
    ping: (ms) => `rete ${ms} ms`,
    /** What leaves the phone in a live fight, and where it goes: server/room.js keeps it until the room is empty, and then nothing; of the network only how many challenges it has opened, for a day (server/porter.js). */
    sent: 'In una sfida dal vivo partono dal telefono il nome che scrivi (va bene un soprannome), il pugile con la sua attrezzatura e i comandi dell’incontro. Il tuo amico vede il nome e il pugile. Quando la sfida si chiude, il server li dimentica. Come ogni sito, il server vede anche l’indirizzo internet da cui ti colleghi: per un giorno conta quante sfide partono da lì, perché nessuno lo tenga occupato.',
    /** The first question to the server (remote.js), before any fight: early, when the game is opened; otherwise from the page of Multiplayer. */
    asks: (early) => `Quando ${early ? 'lo apri' : 'apri Multiplayer'}, il gioco chiede al server se le sfide dal vivo sono aperte. Non manda niente di tuo, ma anche allora il server vede l’indirizzo internet.`,
  },
  /** Advertising (ads.js): only where there is a network for it. */
  ads: {
    name: 'Senza pubblicità', remove: 'Togli la pubblicità', once: (t) => `${t}, una volta sola`, section: 'Pubblicità', sale: 'Per sempre, su questo profilo: niente annunci dopo gli incontri e niente striscia sotto le pagine. I video restano, solo per chi li vuole.', removed: 'Tolta per sempre su questo profilo. I video per avere Coins restano, per chi li vuole.',
    video: (n) => `Guarda un video: +${n} Coins`, videoSession: 'Guarda un video: +1 seduta', videoSay: (n) => `Facoltativo. Il premio arriva solo se lo guardi fino alla fine. ${n === 1 ? 'Oggi ne resta uno.' : `Oggi ne restano ${n}.`}`, thanks: (n) => `+${n} Coins`, thanksSession: 'Seduta tornata', skipped: 'Video chiuso prima della fine: niente premio.', later: 'Il premio del video arriva appena il server lo conferma.', gone: 'Il video non è partito. Riprova tra poco.',
    trial: { mark: 'PROVA: nessuna pubblicità vera', title: 'Qui andrà l’annuncio', between: 'Solo dopo un incontro, mai durante.', reward: 'Al posto del video.', wait: (n) => `Attendi ${n}`, close: 'Chiudi', skip: 'Chiudi senza premio' },
  },
  /** Consent, data and what the law asks to have in the game (privacy.js): only inside an app or where there is a server. */
  privacy: {
    title: 'Privacy e dati', age: { title: 'Quanti anni hai?', say: 'Lo chiediamo una volta sola. La risposta resta su questo dispositivo.', bands: { child: 'Meno di 14', teen: 'Da 14 a 17', adult: '18 o più' } },
    stats: { title: 'Statistiche di gioco', ask: 'Ci aiuti a migliorare il gioco?', say: (trade) => `Con le statistiche vediamo quali pagine si aprono, come finiscono incontri e allenamenti, quali video si guardano e come si usano ${trade ? 'Monete, Coins e gemme, e che cosa si compra' : 'Monete e gemme'}. Niente nomi, niente codici. Puoi cambiare idea in Impostazioni, Privacy e dati.`, yes: 'Sì, va bene', no: 'No, grazie', what: (trade) => `Quali pagine si aprono, come finiscono incontri e allenamenti, quali video si guardano e come si usano ${trade ? 'Monete, Coins e gemme, e che cosa si compra' : 'Monete e gemme'}. Niente nomi, niente codici.` },
    ads: 'Scelte sulla pubblicità', adsSay: 'Quello che hai risposto sugli annunci, da rivedere quando vuoi. Con un no gli annunci restano, ma non sono scelti per te.', adsLate: 'Le scelte non si sono aperte. Riprova con la rete accesa.',
    band: { child: 'Hai detto di avere meno di 14 anni: qui non ci sono pubblicità, statistiche né acquisti con soldi veri.', teen: 'Hai detto di avere da 14 a 17 anni.', adult: 'Hai detto di avere 18 anni o più.' },
    read: 'Da leggere', policy: 'Informativa sulla privacy', terms: 'Condizioni d’uso', dated: (d) => `Testo del ${d}`, buys: 'Acquisti', help: 'Assistenza',
    data: 'Profilo online', dataSay: 'Sedute, Coins, gemme e oggetti stanno sul server, sotto un codice senza nome. La carriera invece è solo su questo dispositivo.', customer: (c) => `Codice cliente: ${c}. Serve se scrivi all’assistenza, e da solo non apre niente.`, customerCopy: 'Copia il codice cliente', customerCopied: 'Codice cliente copiato', export: 'Copia dei miei dati', exported: 'Copia pronta', copied: 'Dati copiati',
    carry: 'Porta gli acquisti in carriera', carryFirst: 'Prima porta in carriera', carryNone: 'Non c’è niente da portare in carriera.', erase: 'Cancella il profilo online', eraseAsk: 'Cancelli il profilo online?', eraseSay: ({ wait = '', some = true, paid = true } = {}) => `Sparisce tutto quello che c’è sul server: sedute, Coins, gemme, pugili e oggetti. ${wait ? `Quello che hai comprato e non hai ancora portato in carriera si perde: ${wait}. ` : some ? 'Le gemme e le Monete che hai comprato e non hai ancora portato in carriera si perdono. ' : ''}${paid ? 'Pugili, completi e «Senza pubblicità» pagati con soldi veri si possono riportare su un profilo nuovo con «Ripristina gli acquisti». ' : ''}La carriera resta qui.`, eraseGo: 'Vai avanti', eraseNo: 'Tieni il profilo', eraseSure: 'Ultima conferma', eraseTick: 'Ho capito: non si può tornare indietro.', eraseYes: 'Cancella per sempre', erased: 'Profilo cancellato',
  },
  /** News from the server (remote.js), on the main page. */
  notice: { offer: 'Offerta nel negozio', off: (n) => `Il ${n}% in meno, finché dura.`, old: ['C’è una versione nuova', 'Aggiorna il gioco dal negozio: questa è troppo vecchia per le parti online.'], shut: 'Le parti online sono ferme per un po’. La carriera va avanti.', open: 'Leggi', go: 'Guarda' },
  /** The training sessions online (account.js): only where there is a server. */
  online: {
    title: 'Allenamento online', tile: 'Sette sedute, contate dal server', connecting: 'Mi collego…', counting: 'Il server conta i punti…', gem: (n) => (n === 1 ? '1 gemma' : `${dots(n)} gemme`), coin: (n) => (n === 1 ? '1 Coin' : `${dots(n)} Coins`), money: (c) => `${dots(Math.floor(c / 100))},${String(c % 100).padStart(2, '0')}\u00a0€`, him: 'Il pugile', noBody: 'Il suo modello non è arrivato: riprova con la rete accesa.', left: (n, of) => (n === 1 ? `Ti resta 1 seduta su ${of}.` : `Ti restano ${n} sedute su ${of}.`), noneLeft: (t) => `Sedute finite: la prossima torna tra ${t}.`,
    next: (t) => `Prossima tra ${t}`, all: (t) => `Tutte tra ${t}`, full: 'Sedute al completo', faster: (k, t) => `Recupero ${k === 2 ? 'doppio' : `×${k}`} ancora per ${t}`, span: (m, s) => `${m} min${s ? ` ${s} s` : ''}`, free: (t) => `Senza gemme basta aspettare: ne torna una ogni ${t}.`,
    pick: 'Scegli l’esercizio', boxer: 'Il tuo pugile online', apart: 'Cresce solo con queste sedute. La carriera non cambia.', moves: 'Le tue gemme', after: (n) => `Restano ${dots(n)}`, did: { welcome: 'Benvenuto', grant: 'Ricevuti', session: 'Seduta recuperata', fast: 'Recupero veloce', train: 'Allenamento', goal: 'Obiettivo', video: 'Video guardato', buy: 'Preso in Vetrina', pack: 'Pacchetto', paid: 'Pagamento', refund: 'Rimborso', unrefund: 'Rimborso annullato', swap: 'Avevi già tutto: in gemme', carry: 'Portate in carriera' },
    half: (k, n) => `Hai un allenamento a metà: ${k}, livello ${n}. La seduta è già contata.`, resume: 'Ricomincialo',
    deals: {
      session: { name: 'Recupera una seduta', say: () => 'Subito, senza aspettare', title: 'Recupera una seduta', what: (q, of) => `Torna subito: ne avrai ${q.left} su ${of}.`, done: 'Seduta recuperata' },
      fast: { name: 'Recupero veloce', say: (q) => `Il ${q.speed === 2 ? 'doppio' : `${q.speed} volte`} più in fretta per ${q.minutes} minuti`, title: 'Recupero veloce', what: (q, of, t, fast) => (q.full[1] < q.full[0] ? `Per ${q.minutes} minuti le sedute tornano ${q.speed === 2 ? 'due' : q.speed} volte più in fretta. ${q.next[1] < q.next[0] ? `La prossima tra ${t(q.next[1])} invece di ${t(q.next[0])}, tutte` : 'Tutte'} tra ${t(q.full[1])} invece di ${t(q.full[0])}.` : `Il recupero è già veloce ancora per ${t(fast)}: questi ${q.minutes} minuti si aggiungono dopo. Le sedute che aspetti adesso non tornano prima.`), done: 'Il recupero è più veloce' },
    },
    price: 'Costa', have: 'Ne hai', then: 'Te ne restano', today: (n) => (n === 1 ? 'Oggi puoi farlo ancora una volta.' : `Oggi puoi farlo ancora ${n} volte.`), pay: (n) => `Usa ${n} ${n === 1 ? 'gemma' : 'gemme'}`, notNow: 'Non ora', payLost: 'Il server non ha risposto. Riprova: se le gemme erano già state usate, non le paghi due volte.',
    quitAsk: 'Lasci l’allenamento?', quitSay: 'La seduta torna indietro solo se hai appena cominciato.', quitYes: 'Lascio', quitNo: 'Resto', kept: 'Seduta restituita: avevi appena cominciato', lost: 'Allenamento lasciato: la seduta è stata usata', other: 'Il conto è quello del server: sul telefono era un po’ diverso.', renew: 'Crea un profilo nuovo',
    errors: {
      unreachable: 'Il server non risponde. Controlla la connessione e riprova.', server: 'Il server ha avuto un problema. Riprova tra poco.', bad: 'Il server ha rifiutato la richiesta.', busy: 'Troppe richieste in poco tempo. Aspetta un minuto e riprova.', auth: 'Il server non riconosce più questo profilo. Se hai il codice puoi rientrare; se no ne crei uno nuovo, che comincia da zero.', version: 'Il gioco è cambiato: chiudilo e riaprilo, poi riprova. Nelle app serve l’ultima versione del negozio.',
      none: 'Sedute finite: aspetta la prossima', level: 'Questo livello è ancora chiuso.', kind: 'Questo esercizio non c’è ancora sul server.', full: 'Hai già tutte le sedute', video: 'Quel video non vale più.', early: 'Il video non è ancora finito.', limit: 'Per oggi basta: riprova domani', ahead: 'Il recupero è già veloce per ore', gems: 'Non hai abbastanza gemme: si guadagnano con gli obiettivi.', coins: 'Non hai abbastanza Coins: si guadagnano allenandoti.', what: 'Questa cosa non si vende più.', with: 'Così non si può prendere.', owned: 'È già tua.', own: 'Questa cosa non è tua.', held: 'È sospesa: torna quando il saldo non è più sotto zero.', slot: 'Qui non si può mettere.', key: 'Questa richiesta è già servita per altro. Chiudi e ricomincia.',
      pay: 'Qui non si può pagare.', part: 'Ne hai già una parte: con i soldi si compra solo intero.', consent: 'Prima devi segnare la casella.', cap: 'Per questo mese hai già speso il massimo: è un limite che protegge chi gioca.', receipt: 'Questa ricevuta non è valida.', other: 'Questa ricevuta è di un altro profilo.', moves: 'Questi acquisti sono già passati da un profilo all’altro tre volte in un anno: per ora restano dove sono.', stop: 'Questa parte è ferma per un po’. Riprova più tardi.', debt: 'Un rimborso ha portato i Coins sotto zero: altre Monete si comprano quando il saldo torna a zero. I Coins si recuperano allenandosi online, un po’ alla volta.', much: 'Non c’è tutto quello che volevi portare: guarda di nuovo.', many: 'Questo profilo ha già portato in carriera tutto quello che poteva. Scrivi all’assistenza.', price: 'Il prezzo è cambiato: guarda quello nuovo prima di confermare.',
      ticket: 'Questo allenamento non è più aperto: il risultato non è stato contato.', expired: 'È passato troppo tempo da quando hai cominciato: il risultato non è stato contato.', soon: 'Il risultato è arrivato troppo presto. Aspetta qualche secondo e riprova.', tape: 'Il server non è riuscito a rifare l’allenamento: il risultato non è stato contato.',
    },
    /** The two currencies: how they are earned and where they have gone. */
    wallet: {
      title: 'Obiettivi', say: (n, of) => (of ? `Raggiunti ${n} su ${of}` : 'Ogni giorno e ogni settimana'), shopSay: 'Pugili, kit, stile', moves: 'Movimenti', other: 'Movimento', goal: 'Obiettivo',
      goals: { day3: ['Tre allenamenti', 'Oggi'], stars: ['Sei stelle', 'Oggi'], week20: ['Venti allenamenti', 'Questa settimana'], kinds: ['Cinque esercizi diversi', 'Questa settimana'] }, every: { day: 'Oggi', week: 'Questa settimana', event: 'Evento' },
      again: { day: (t) => `Ricomincia tra ${t}`, week: (t) => `Ricomincia tra ${t}`, event: (t) => `Finisce tra ${t}` }, done: 'Fatto', far: (n, of) => `${n} su ${of}`,
      earn: 'Come si guadagna', coins: ['Coins', 'Arrivano con ogni allenamento online: di più se lavori bene, prendi stelle e sali di livello. Non si comprano con i soldi.'], gems: ['Gemme', 'Arrivano con gli obiettivi. Fanno tornare le sedute e comprano le stesse cose dei Coins.'],
      pace: (n, rate) => (rate >= 1 ? (n === 1 ? 'Oggi un altro allenamento vale per intero, poi rende di meno.' : `Oggi altri ${n} allenamenti valgono per intero, poi rendono di meno.`) : rate > 0 ? 'Oggi hai già lavorato tanto: gli allenamenti rendono di meno. Domani tornano a valere per intero.' : 'Per oggi gli allenamenti non danno più Coins. Domani si ricomincia.'),
      least: 'Contano gli allenamenti con una precisione media di almeno il 20%.', never: 'Qui compare tutto quello che entra e che esce.', debt: 'Un rimborso ha portato il saldo sotto zero. Se con quella valuta comprata avevi preso qualcosa, adesso è sospeso: torna da solo quando il saldo risale.', train: 'Vai ad allenarti',
      days: (d, h) => `${d === 1 ? '1 giorno' : `${d} giorni`}${h ? ` e ${h === 1 ? '1 ora' : `${h} ore`}` : ''}`, hours: (h, m) => (h ? `${h === 1 ? '1 ora' : `${h} ore`}${m ? ` e ${m} min` : ''}` : `${Math.max(1, m)} min`),
    },
    /** The online shop. w: a ware, see wares.js. */
    market: {
      title: 'Vetrina', name: (w) => w.name || T.finishers[w.ref]?.name || T.moves[w.ref]?.name || w.id, all: 'Tutto', opening: 'Apro la Vetrina…', stale: 'I prezzi non sono arrivati.', nothing: 'Qui per ora non c’è niente.',
      shelves: { fighters: ['Pugili', 'Da avere in squadra'], upgrades: ['Potenziamenti', 'Kit e sedute'], gear: ['Equipaggiamento', 'Guantoni e completi'], custom: ['Stile', 'Capelli e tatuaggi'], moves: ['Tecniche', 'Finali e combinazioni'], arenas: ['Arene', 'Il ring lo scegli tu'] },
      kinds: { fighter: 'Pugile', pack: 'Tre pugili', kit: 'Kit di potenziamento', outfit: 'Completo', gloves: 'Guantoni', shorts: 'Calzoncini', boots: 'Stivaletti', socks: 'Calzettoni', wraps: 'Fasce', guard: 'Paradenti', band: 'Bracciale', hair: 'Capelli', beard: 'Barba', ink: 'Tatuaggio', style: 'Ricamo', finisher: 'Mossa finale', move: 'Mossa speciale', recipes: 'Combinazioni', arena: 'Arena' },
      groups: { fighter: 'Pugili', pack: 'In tre', kit: 'Kit', outfit: 'Completi', gloves: 'Guantoni', shorts: 'Calzoncini', boots: 'Stivaletti', socks: 'Calzettoni', wraps: 'Fasce', guard: 'Paradenti', band: 'Bracciali', hair: 'Capelli', beard: 'Barba', ink: 'Tatuaggi', style: 'Ricami', finisher: 'Mosse finali', move: 'Mosse speciali', recipes: 'Combinazioni', arena: 'Arene' },
      /** Where a thing is good for something: the only words about it, on the card and before saying yes. ring, gym: see WHERE. */
      where: { title: 'Dove vale', ring: 'Combattimento rapido, con il pugile online', gym: 'Allenamento online', career: 'Carriera e incontri liberi', multi: 'Contro altre persone', yes: 'Sì', no: 'No', say: (ring, gym, career) => `Vale ${[ring && 'nel combattimento rapido con il pugile online', gym && 'nell’allenamento online', career && 'in carriera'].filter(Boolean).join(' e ')}. ${career ? 'Contro altre persone non vale.' : 'In carriera e in Multiplayer non cambia niente.'}` },
      worth: (n, max) => `Vale ${n}, può arrivare a ${max}`, now: 'Oggi', top: 'Può arrivare a', level: (n) => `Livello ${n}`, roof: 'In grigio chiaro, fin dove può arrivare allenandosi.', class: 'Categoria', stance: 'Guardia', style: 'Stile',
      yours: 'Ce l’hai', on: 'Addosso', used: 'In uso', held: 'In sospeso', wait: 'Un attimo…', offer: 'In offerta', later: 'Il suo modello sta arrivando: intanto c’è il manifesto.', of: (n, all) => `${n} su ${all} già tuoi`, inside: 'Dentro ci sono', partOf: (n) => `Fa parte del completo ${n}.`,
      kit: { say: (l) => `${l} del 20% più alte, mai oltre 100.`, all: 'Tutte e dieci le qualità del 20% più alte, mai oltre 100.', who: 'Su chi', before: 'Prima', after: 'Dopo', full: 'già al massimo', none: 'Le qualità di questo kit sono già al massimo: su di lui non cambierebbe niente.', one: 'Un kit sta su un pugile alla volta, e lo puoi spostare quando vuoi.', worth: (a, b) => (a === b ? `Il valore resta ${a}` : `Il valore passa da ${a} a ${b}`) },
      school: 'In carriera questa tecnica si impara gratis. Qui serve solo per usarla con il pugile online.', master: (n, c) => `Colpisce più forte delle altre che servono nella stessa occasione, costa più grinta e ti lascia scoperto più a lungo: è un rischio più grande, non una vittoria più facile. La insegna anche la carriera, a chi vince «${n}», ${c}: chi la compra fa solo prima.`, last: 'Vale quanto le altre mosse finali: cambia come va a finire.', lastFrom: (n, c) => `Vale quanto le altre mosse finali: cambia come va a finire. La insegna anche la carriera, a chi vince «${n}», ${c}: chi la compra fa solo prima.`, known: 'In carriera la sai già. Qui la prenderesti solo per il pugile online.', recipes: 'Valgono come le altre combinazioni: chi le chiude colpisce più forte.', watch: 'Guarda', cut: 'Il tuo taglio, un altro colore.', arena: 'Quando combatti con il pugile online, l’incontro si fa qui.',
      toil: (n) => (n === 1 ? 'Circa un allenamento ben fatto' : `Circa ${dots(n)} allenamenti ben fatti`), lack: (t) => `Ti mancano ${t}`, enough: 'I tuoi Coins bastano.', noToil: 'Si mettono da parte allenandoti.',
      until: (d) => `Offerta fino al ${d}`, was: 'invece di', rest: 'Il prezzo è quello di quanto ti manca.', gone: 'Non si vende più.',
      ask: (n) => `Prendi ${n}?`, price: 'Costa', have: 'Hai', then: 'Ti resta', pay: (t) => `Usa ${t}`, notNow: 'Non ora', shut: 'Chiudi', lost: 'Il server non ha risposto. Riprova: se era già andata a buon fine, non paghi due volte.', short: 'Non ti basta ancora', how: 'Come si guadagna', changed: 'Il prezzo è cambiato: guarda quello nuovo.',
      got: (n) => `Hai preso ${n}`, gotSay: { fighter: 'Ha un posto nella tua squadra online, con la sua crescita.', pack: 'Li trovi tra chi si allena e nel combattimento rapido.', kit: 'Mettilo su un pugile per usarlo.', wear: 'Indossalo quando vuoi: il tuo pugile online lo porta anche in palestra.', move: 'Il tuo pugile online la sa già fare.', both: 'Adesso la sai, online e in carriera. Scegli se usare questa. In carriera puoi cambiare idea in Allenamento, Mosse speciali.', recipes: 'I tuoi pugili online le sanno già.', finisher: 'Scegli se chiudere con questa.', arena: 'Scegli se combattere qui.' },
      act: { train: 'Allenalo', ring: 'Sali sul ring con lui', ringMe: 'Prova sul ring', wear: 'Indossa', off: 'Togli', use: 'Usa questa', unuse: 'Torna all’Ultimo Gong', before: 'Torna a quella di prima', here: 'Combatti qui', away: 'Torna al ring di casa', kit: (n) => `Mettilo a ${n}`, unkit: (n) => `Toglilo a ${n}`, bag: 'Le tue cose', trains: 'Si allena lui', see: 'Vedi la scheda' },
      did: { wear: 'Fatto', off: 'Tolto', pupil: (n) => `Adesso si allena ${n}` },
      keep: 'Salva il codice del profilo', keepSay: 'Quello che hai sta in questo profilo. Con il suo codice lo ritrovi anche su un altro telefono.',
      bag: { title: 'Le tue cose', say: (n) => (n === 1 ? '1 cosa' : `${dots(n)} cose`), start: 'Dal primo giorno', gym: 'Si allena lui', with: (k) => `Con ${k}`, on: (n) => `Su ${n}`, free: 'Su nessuno', empty: 'Oltre ai pugili di partenza qui non c’è ancora niente.', held: 'Le cose sospese si vedono ma non si usano: tornano da sole quando il saldo non è più sotto zero.', mine: 'Il tuo pugile' },
      bank: {
        title: 'Gemme e Monete', say: 'Pacchetti, ordini, ripristino', gems: 'Gemme', monete: ['Monete per la carriera', 'Si spendono solo in carriera: qui nel profilo online non si usano.'], monet: (n) => `${dots(n)} Monete per la carriera`, orders: 'I tuoi ordini', none: 'Non hai ancora fatto ordini.', restore: 'Ripristina gli acquisti', restored: (n) => (n === 0 ? 'È già tutto al suo posto.' : n === 1 ? 'Un acquisto è tornato al suo posto.' : `${n} acquisti sono tornati al loro posto.`), part: (n) => `${n === 0 ? '' : n === 1 ? 'Un acquisto è tornato al suo posto. ' : `${n} acquisti sono tornati al loro posto. `}Uno dei negozi non ha risposto: riprova più tardi.`, pay: (t) => `Paga ${t}`,
        ask: (n) => `Compri ${n}?`, real: 'Sono soldi veri.', trial: 'PAGAMENTO DI PROVA: nessun soldo vero', ok: 'Voglio usarlo subito, e so che così perdo i 14 giorni per ripensarci.', okCur: 'Voglio usarle subito. Quelle che non uso e non porto in carriera si possono restituire entro 14 giorni.', okMon: 'Voglio averle subito. Finché non le porto in carriera si possono restituire entro 14 giorni.', first: 'Per andare avanti segna la casella.',
        states: { open: 'In attesa del pagamento', paid: 'Pagato', refunded: 'Rimborsato', old: 'Lasciato' }, left: (t) => `ne restano ${t}`, toGo: (t) => `${t} da portare in carriera`, gone: 'portate in carriera', late: 'Il pagamento arriverà più tardi: appena arriva, quello che hai comprato è tuo.', refused: 'Pagamento rifiutato: non hai speso niente.', refund: 'Rimborsa', undone: 'Rimborso fatto', trialSay: 'Scegli come va a finire questo pagamento.', how: { pay: 'Va a buon fine', late: 'Arriva più tardi', refuse: 'Viene rifiutato' }, waits: 'C’è un pagamento in attesa', check: 'Controlla adesso',
        about: (t) => `circa ${t}`, store: 'Il pagamento si fa nella finestra del negozio.', opening: 'Apro il negozio…', cancelled: 'Acquisto annullato: non hai speso niente.', shutStore: 'Il negozio non risponde. Riprova tra poco: se avevi già pagato, l’acquisto arriva da solo.', twice: 'C’è già un acquisto in corso.', offline: 'Senza rete non si può comprare.', kept: 'Pagato. Il server non ha ancora risposto: quello che hai comprato arriva appena si ricollega.', wrong: 'Pagato, ma il server per ora non accetta la ricevuta. Ci riproviamo ogni volta che apri il gioco.', whose: 'Pagato, ma questo acquisto risulta di un altro profilo: lo trovi su quello.', empty: 'I prezzi del negozio non sono arrivati: riprova più tardi.',
      },
      code: {
        title: 'Profilo', say: 'Il codice per ritrovare tutto', head: 'Codice del profilo', what: 'Chi ha questo codice entra nel tuo profilo online. Tienilo da parte e non darlo a nessuno.', show: 'Fallo vedere', hide: 'Nascondi', copy: 'Copia', copied: 'Codice copiato: conservalo in un posto sicuro', noCopy: 'Tieni premuto sul codice per copiarlo.',
        have: 'Ho già un profilo', ph: 'Incolla qui il codice', enter: 'Entra', bad: 'Questo codice non è intero. Copialo di nuovo e riprova.', wrong: 'Il server non conosce questo codice.', entered: 'Sei nel tuo profilo', swap: 'Entrando lasci il profilo di adesso: prima tieni da parte il suo codice.',
        fresh: 'Crea un profilo nuovo', freshAsk: 'Ricominci da zero?', freshSay: 'Il profilo di adesso ha cose tue. Senza il suo codice non lo ritrovi più.', freshYes: 'Ricomincia da zero', freshNo: 'Resto qui', kept: 'La carriera non cambia.',
      },
    },
  },
  vs: 'VS', presents: 'La palestra popolare Oath of the Ring presenta', round: (n) => `Ripresa ${n}`, last: 'Ultima ripresa', fight: 'Combatti!', skip: 'Tocca per saltare',

  // The special moves (specials.js). when: what opens the way to it; what: what it does; did: what is written when it lands
  moves: {
    risacca: { name: 'Risacca', when: 'Dopo una schivata di lato', what: 'Il gancio largo della mano caricata, con tutto il busto dietro. Stordisce.', did: 'Lo ha scosso' },
    stoccata: { name: 'Stoccata', when: 'Dopo un arretramento', what: 'Un diretto lungo che rientra da fuori tiro e lo manda lontano.', did: 'Respinto' },
    mannaia: { name: 'Mannaia', when: 'Dopo un pugno deviato', what: 'Scende dall’alto, sopra i guantoni. Gli consuma la guardia e per un secondo resta scoperto.', did: 'Scoperto: colpisci!' },
    cardine: { name: 'Cardine', when: 'Dopo il perno', what: 'Il gancio al corpo dal fianco, sotto il gomito. Gli toglie il fiato.', did: 'Senza fiato' },
    grandine: { name: 'Grandine', when: 'Dopo una combinazione chiusa da un diretto o da un gancio', what: 'Quattro colpi dall’alto, uno sull’altro. L’ultimo, largo, gli annebbia la vista.', did: 'Travolto' },
    argano: { name: 'Argano', when: 'Dopo una combinazione chiusa da un montante o al corpo', what: 'Il gancio al fegato che lo piega, il montante che lo tira su. Resta scoperto.', did: 'Scoperto: colpisci!' },
    forbice: { name: 'Forbice', when: 'Dopo una schivata di lato', what: 'Il diretto della mano caricata, corto, che taglia in mezzo ai guantoni mentre rientri. È rapido, gli scuote la testa e per un attimo lo lascia scoperto.', did: 'Scoperto: colpisci!' },
    rimbalzo: { name: 'Rimbalzo', when: 'Dopo un arretramento', what: 'Torni avanti come da una corda tesa, con il gancio della mano che sta davanti. Stordisce.', did: 'Lo ha scosso' },
    chiavistello: { name: 'Chiavistello', when: 'Dopo un pugno deviato', what: 'Il montante che entra dove il suo braccio ha lasciato il vuoto. Stordisce.', did: 'Lo ha scosso' },
    banderuola: { name: 'Banderuola', when: 'Dopo il perno', what: 'Tu giri, e il gancio gira con te. Lo sposta di lato e gli annebbia la vista.', did: 'Spostato' },
    chiodi: { name: 'Chiodi', when: 'Dopo una combinazione chiusa da un diretto o da un gancio', what: 'Tre diretti, uno più a fondo dell’altro. Gli consumano la guardia e lo lasciano scoperto.', did: 'Scoperto: colpisci!' },
    zavorra: { name: 'Zavorra', when: 'Dopo una combinazione chiusa da un montante o al corpo', what: 'Due colpi alle costole che gli tolgono il fiato, poi il gancio sopra i gomiti.', did: 'Senza fiato' },
    maroso: { name: 'Maroso', when: 'Dopo una schivata di lato', what: 'La Risacca con il mare grosso: colpisce più forte e stordisce di più. Però costa più grinta, e resti scoperto più a lungo.', did: 'Travolto' },
    baionetta: { name: 'Baionetta', when: 'Dopo un arretramento', what: 'Un diretto da ancora più lontano della Stoccata, e più forte. Però costa più grinta, e resti scoperto più a lungo.', did: 'Respinto e scoperto' },
    maglio: { name: 'Maglio', when: 'Dopo un pugno deviato', what: 'Cade sopra i guantoni più pesante della Mannaia, e gli consuma più guardia. Però costa più grinta, e resti scoperto più a lungo.', did: 'Guardia a pezzi' },
    portone: { name: 'Portone', when: 'Dopo il perno', what: 'Il gancio al corpo con tutto il busto: più forte del Cardine, gli toglie più fiato. Però costa più grinta, e resti scoperto più a lungo.', did: 'Senza fiato' },
    girandola: { name: 'Girandola', when: 'Dopo una combinazione chiusa da un diretto o da un gancio', what: 'Quattro colpi, da una parte e dall’altra, e l’ultimo porta con sé gli altri tre. Più forte di Grandine. Però costa più grinta, e resti scoperto più a lungo.', did: 'Travolto' },
  },
  finishers: {
    gong: { name: 'Ultimo Gong', what: 'Al corpo, il montante che gli alza il mento, e il gancio del martello.' },
    mareggiata: { name: 'Mareggiata', what: 'Quattro colpi, uno per onda, e il montante che lo solleva.' },
    sipario: { name: 'Sipario', what: 'Una mano lunga che lo tiene fermo, poi il diretto che chiude.' },
    carillon: { name: 'Carillon', what: 'Tre note leggere, la molla che si carica, e il montante che chiude la musica.' },
    saracinesca: { name: 'Saracinesca', what: 'Due ganci larghi che lo aprono, poi il pugno che scende dall’alto e chiude bottega.' },
    altalena: { name: 'Altalena', what: 'Un gancio di qua, uno di là, e il montante che torna su dal fondo.' },
    ancora: { name: 'Fondale', what: 'Due al corpo che lo piegano, uno che gli alza il mento, e il gancio che lo manda a fondo.' },
    faro: { name: 'Faro', what: 'Due jab, un diretto, un gancio. Poi un diretto solo, lungo come un fascio di luce.' },
    uragano: { name: 'Uragano', what: 'Un gancio per parte, il montante, e un altro che lo strappa da terra.' },
  },
  tech: {
    title: 'Tecniche', how: 'Quando una mossa è possibile compare il suo pulsante, sopra la schivata: toccalo prima che l’anello si svuoti.', bare: 'Quando una mossa è possibile leggi il suo nome: giù e su con un pollice, senza staccare, e parte.',
    counters: 'Contrattacchi speciali', countersSay: (g, m) => `Subito dopo una difesa riuscita, mentre il tuo guantone è d’oro. Costano ${g} di grinta su 100, ${m} quelle da maestro, e fiato. Possono andare a vuoto come ogni altro pugno.`,
    pick: 'Se ne sai più di una per la stessa occasione, scegli quale usare. L’altra resta di riserva, per quando la prima non si può fare.', masters: 'Da maestro', master: (n) => `Da maestro, costa ${n} di grinta`, buy: 'Oppure si compra in Vetrina',
    series: 'Sequenze', seriesSay: (n, g, m) => `Quando va a segno una combinazione di ${n} pugni o più, hai poco più di un secondo per continuare. Costano ${g} di grinta, ${m} quella da maestro. Se un colpo va a vuoto, o ti colpisce lui, la sequenza si ferma; una tua schivata la interrompe.`,
    combos: 'Combinazioni', combosSay: 'Sei le conoscono tutti. Le altre le scrivi tu: l’ultimo colpo pesa di più.', mine: 'Le tue', place: (n) => `Posto ${n}`, empty: 'Posto libero: componi la tua', edit: 'Modifica', places: (n) => `Si apre dopo ${n} vittorie in casa`, worth: (k) => `Ultimo colpo +${Math.round((k - 1) * 100)}%`,
    compose: { title: 'La tua combinazione', how: 'Tocca i pugni nell’ordine in cui li tiri: tre o quattro.', undo: 'Togli l’ultimo', save: 'Salva', drop: 'Elimina', name: 'Cambia nome', saved: 'Combinazione salvata', fault: { short: 'Servono almeno tre pugni', same: 'Usa almeno due pugni diversi', known: 'Questa esiste già', twice: 'L’hai già scritta', locked: 'Questo posto è ancora chiuso' } },
    punches: { 'straight L': 'Diretto sinistro', 'straight R': 'Diretto destro', 'hook L': 'Gancio sinistro', 'hook R': 'Gancio destro', 'upper L': 'Montante sinistro', 'upper R': 'Montante destro', 'body L': 'Pugno basso sinistro', 'body R': 'Pugno basso destro' },
    finals: 'Mosse finali', finalsSay: (hp, g) => `Quando barcolla con meno del ${hp}% di vita, sei vicino e hai almeno ${g} di grinta. Non parte mai da sola: se non tocchi, l’incontro continua. Nel primo mezzo secondo puoi rinunciare, con la schivata o alzando la guardia, e lui può ancora riprendersi. Un tocco quando il cerchio si chiude, e rialzarsi gli sarà più difficile. Valgono tutte lo stesso: cambia come va a finire.`,
    beat: (n) => `Si impara battendo ${n}`, win: (n) => `Si impara vincendo: ${n}`, chosen: 'Scelta', choose: 'Scegli',
    news: { title: 'Mosse nuove', say: 'Gli incontri che hai già vinto ti hanno insegnato anche queste. Alcune servono nella stessa occasione di quelle che usi già: quale usare lo decidi tu, in Allenamento, Mosse speciali.', final: 'Mossa finale, una alla volta', go: 'Scelgo adesso', ok: 'Ho capito' },
  },
  fizzle: { refused: 'Rinunci', up: 'Si è ripreso!', far: 'Troppo lontano', bell: 'Lo salva il gong' }, nospecial: { grit: 'Serve più grinta', when: 'Prima difendi, o chiudi una serie', finish: 'Non è ancora finito' },
  hud: { finish: 'Giù e su per finirlo', finishKey: 'Puoi finirlo', grit: 'Grinta', ready: 'Grinta piena', sign: 'Colpo firma', pause: 'Pausa', tapNow: 'Tocca quando si chiude!' },
  special: 'Dodicesimo Rintocco', specialQ: ['Di striscio', 'Pieno', 'Perfetto!'],
  call: { counter: 'D’incontro!', caught: 'Preso d’incontro', parry: 'Deviato!', loaded: 'Caricato!', perfect: 'Schivata perfetta', dodged: { side: 'Schivata perfetta', pivot: 'Girato di fianco!', step: 'Fuori misura!', back: 'Fuori tiro!' }, side: 'Di fianco!', guardP: 'Guardia rotta', guardF: 'Guardia sfondata!', stunF: 'Barcolla! Finiscilo', stunP: 'Tieni duro!', gasp: 'Senza fiato', wall: 'Si chiude. Fermati!', wallbreak: 'Ti travolge!', shove: 'Si scrolla di dosso', grit: 'Grinta al massimo', down: 'Al tappeto!', up: 'Si rialza', streak: (n) => `${n} di fila` },
  count: { you: 'Rialzati!', how: 'Alterna i pollici: sinistra, destra', numbers: ['', 'Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci'] },

  corner: { title: (n) => `Angolo · ripresa ${n} tra poco`, pick: 'Cosa ti serve?', ice: 'Ghiaccio', iceHint: 'Recuperi vita', water: 'Acqua', waterHint: 'Fiato pieno e recupero rapido', grit: 'Carica', gritHint: 'Quasi mezza Grinta',
    good: ['Bene. Continua così e non farti prendere la mano.', 'Lo senti? Il pubblico è dalla tua.', 'Sta respirando con la bocca. È stanco.'],
    even: ['È in equilibrio. Vince chi sbaglia di meno.', 'Meno pugni, più mira.', 'Aspetta la luce sul guantone, poi muoviti.'],
    bad: ['Respira. Guardami. Ora ricominciamo da capo.', 'Stai picchiando contro la guardia. Lavora al corpo.', 'Schiva una volta, una sola, e poi entra.'] },
  // What the opponent has in mind, under his name while it happens (a few words: the bar is narrow), and what Ada makes of it at the corner.
  mind: {
    state: { study: 'Ti studia', rush: 'Parte a razzo', slow: 'Parte piano', grown: 'Ora è caldo', coast: 'Amministra il vantaggio', press: 'Vuole chiudere', gamble: 'Si gioca tutto', rage: 'Ferito: si scatena', shell: 'Ferito: si chiude', flee: 'Ferito: scappa', cold: 'Ferito, ma lucido' },
    read: { side: 'Sa da che parte schivi', hi: 'Mira sotto la guardia', lo: 'Mira sopra la guardia', series: 'Conta i tuoi colpi', step: 'Ti aspetta al varco' },
    lost: 'L’hai confuso', tired: 'Ti vede stanco',
    ada: { side: 'Schivi sempre dalla stessa parte, e lui l’ha capito. Cambia lato.', hi: 'Ti lavora sotto i guantoni. Quando mira al corpo, guardia bassa.', lo: 'Tieni le mani troppo giù, e ti cerca la testa. Su quella guardia.', series: 'Sa quanti colpi tiri prima di fermarti. Una serie corta, una lunga: cambia.', step: 'Entri sempre dritto, e lui ti aspetta col diretto. Vieni di lato, o fingi.' },
  },
  cards: 'Cartellini',

  result: { win: 'Vittoria', lose: 'Sconfitta', draw: 'Pari', KO: 'per KO', TKO: 'per KO tecnico', PUNTI: 'ai punti', TEMPO: 'tempo scaduto', COLPI: 'troppi colpi presi', NULLO: 'incontro annullato', none: 'Senza vincitore', ABBANDONO: 'per abbandono', at: (r, t) => `Ripresa ${r} · ${t}`, landed: 'Colpi a segno', dodged: 'Schivate', best: 'Serie più lunga', downs: 'Atterramenti', purse: 'Borsa', sessions: '2 sedute di allenamento', again: 'Rivincita', next: 'Continua', newCircuit: 'Si apre un nuovo circuito', one: '1 seduta di allenamento', newZone: (n) => `Si apre: ${n}`, on: (w) => `Avanti: ${w}`, retry: 'Riprova', map: 'Alla mappa', through: (w) => (w === 'finale' ? 'In finale!' : 'Uno di meno!'), cup: 'Torneo vinto', dare: 'Sfida vinta', defence: 'Titolo difeso', legend: 'Leggenda battuta', learned: (n) => `Nuova mossa: ${n}`, choose: 'Scegli quale usare in Allenamento, Mosse speciali.' },
  adaLose: ['Hai perso un incontro, non le gambe. Alleniamoci.', 'Adesso sai cosa tira. È già qualcosa.', 'Capita. A me è capitato tre volte, e sono qui.'],
  end: { title: 'Campione', text: ['Il gong suona dodici volte sopra Porto Cenere.', 'Ada non dice niente. Stacca la vecchia foto dal muro e ci appende la tua.', 'Domattina alle sette, in palestra. Si ricomincia dal jab.'], cont: 'Torna in palestra' },

  world: { title: 'Campione del mondo', text: ['Lo Stadio della Lanterna si spegne, un riflettore alla volta. Il gong lo suona Ada, dodici volte, con le mani nude.', 'Sette zone, sette cinture, e il pugile che nessuno ricordava adesso ha un nome accanto al suo: il tuo.', 'Domattina alle sette, in palestra. C’è una fila di ragazzi fuori dalla porta.'], cont: 'Torna in palestra' },

  /** The end of the act of the legend, and of the road. */
  legend: { title: 'Leggenda', text: ['Nel vecchio Arsenale le luci restano accese. Nessuno ha voglia di andare a casa.', 'Telmo ti ha fatto il ritratto. Ada lo appende accanto al suo e lo raddrizza due volte. «Adesso siete in due», dice, e spegne la luce.', 'Domattina alle sette c’è un ragazzo che non conosce nessuno. Vuole sapere come si comincia.'], cont: 'Torna in palestra' },

  /** The book of the career. chapters: what it is called, what is said of him in it, and how one gets there. */
  life: {
    title: 'Il tuo libro', tabs: ['Numeri', 'Incontri', 'Capitoli'], at: (i, of) => `Capitolo ${i} di ${of}`, begins: (n) => `Nuovo capitolo: ${n}`, now: 'Sei qui',
    chapters: {
      ignoto: ['Sconosciuto', 'A Porto Cenere ti chiamano «quello nuovo». Quando ti chiamano.', ''], esordiente: ['Esordiente', 'Hai vinto una volta. Il barista adesso sa come ti chiami.', 'Vinci il primo incontro'], promessa: ['Promessa', 'Il porto è tuo. Qualcuno comincia a scommettere su di te.', 'Vinci il circuito di Porto Vecchio'],
      campione: ['Campione', 'Hai una cintura. Adesso sono gli altri che vengono a vedere te.', 'Vinci un titolo, a casa o all’estero'], pluri: ['Pluricampione', 'Quattro cinture, quattro valigie. All’aeroporto ti salutano per nome.', 'Vinci quattro titoli su sette'], pretendente: ['Pretendente', 'Sette titoli su sette. Manca solo quello che conta.', 'Vinci tutti e sette i titoli'],
      mondo: ['Campione del mondo', 'Il mondo intero ha dovuto cercare Porto Cenere sulla carta.', 'Vinci il titolo mondiale'], campioni: ['Campione dei campioni', 'Nessun peso ti ha fermato. Adesso bussano loro.', 'Vinci le cinque cinture di categoria'], leggenda: ['Leggenda', 'Due foto sullo stesso muro. Una è la tua.', 'Difendi il titolo, fino all’ultimo gong'],
    },
    cells: { fights: 'Incontri', w: 'Vittorie', l: 'Sconfitte', d: 'Pareggi', ko: 'KO dati', koed: 'KO subiti', share: 'Vinti per KO', rounds: 'Riprese', run: 'Di fila adesso', streak: 'Di fila, record', belts: 'Cinture', defences: 'Difese', place: 'Posto adesso', placeBest: 'Posto migliore', seasons: 'Stagioni vinte', tour: 'Giro del mondo' },
    best: 'La vittoria più grande', fast: 'Il KO più veloce', late: (n) => `Questo libro è cominciato con l’incontro ${dots(n)}. KO subiti, vittorie di fila, riprese e KO più veloce si contano da lì: di prima non c’è scritto niente.`,
    ten: 'Gli ultimi dieci', empty: 'Pagina bianca. Si comincia dal prossimo incontro.', res: { 1: 'Vinto', 0: 'Pari', '-1': 'Perso' }, line: (how, r, t) => `${how}, ${r}ª ripresa${t ? `, ${t}` : ''}`, left: 'per abbandono',
    badges: 'Stagioni vinte', gold: 'Bordo d’oro: una stagione senza sconfitte.', goldNo: 'Chi vince una stagione senza sconfitte ha il distintivo con il bordo d’oro.',
    badge: (n, f, lost) => `Stagione ${n}, in finale contro ${f}. ${lost ? (lost === 1 ? '1 sconfitta' : `${lost} sconfitte`) : 'Senza sconfitte'}`,
  },
  /** The seasons after the world title. */
  season: {
    title: 'Stagioni', name: (n) => `Stagione ${n}`, tile: { none: 'Sei incontri e una finale', on: (n, i, of) => `La numero ${n}, incontro ${i} di ${of}` }, fight: (i, of) => (i === of ? 'Finale' : `Incontro ${i} di ${of}`), final: 'Finale',
    say: 'Sei pugili che hai già battuto, tirati a sorte, e in finale uno che ha portato una cintura, o una Leggenda. Tornano forti quanto te. Uno dei sei incontri ha una regola speciale. Nessuna fretta: la stagione aspetta, e chi perde riprova.',
    one: 'Stagione', start: 'Comincia', go: 'Sul ring', won: (n) => `Stagione ${n} vinta`, clean: 'Senza sconfitte', lost: (n) => (n === 1 ? 'Una sconfitta finora' : `${n} sconfitte finora`), badge: 'Distintivo nel tuo libro', wonAll: (n) => (n === 1 ? 'Una vinta finora' : `${n} vinte finora`), pay: (n, last) => `${n} a incontro, ${last} la finale`,
  },

  combos: { title: 'Combinazioni', hint: 'L’ultimo colpo della serie fa molto più male.', done: 'Riuscita', todo: 'Da provare' },
  hand: { L: 'S', R: 'D' }, punch: { straight: 'Diretto', hook: 'Gancio', upper: 'Montante', body: 'Pugno basso' }, side: { L: 'sinistro', R: 'destro' },

  options: { title: 'Impostazioni', controls: 'Controlli', fps: 'Contatore di fluidità', rate: 'Immagini al secondo', rates: ['Automatico', '30', '60', 'Massime'], rateHint: 'Automatico: 60, e di più solo quando l’immagine è già al massimo; se il dispositivo non le tiene, meno immagini ma tutte uguali, finché non ce la fa di nuovo. 30: la metà, sempre; ti muovi con meno precisione, ma la batteria dura di più e il telefono resta più fresco. 60: sempre 60, anche quando inciampano. Massime: tutte quelle che lo schermo mostra (fino a 120), anche con un’immagine più leggera; il telefono scalda e consuma di più.', qualityHint: 'Auto: l’immagine si alleggerisce solo se questo la fa arrivare in tempo, mai sotto la qualità Leggera, e torna piena appena può. Alta: sempre al massimo.', music: 'Musica', sfx: 'Effetti', level: 'Difficoltà', levels: ['Dura', 'Giusta', 'Morbida'], aid: 'Aiuti visivi', aids: ['Spenti', 'Lievi', 'Pieni'], shake: 'Scossoni', shakes: ['No', 'Lievi', 'Pieni'], flash: 'Lampi ridotti', calm: 'Movimento ridotto', blood: 'Sangue', haptics: 'Vibrazione', on: 'Sì', off: 'No', how: 'Come si gioca', credits: 'Crediti e licenze', reset: 'Ricomincia da zero', resetAsk: 'Cancello carriera, borsa e allenamenti?', resetYes: 'Cancella tutto', resetNo: 'Tieni la carriera', quality: 'Grafica', qualities: ['Auto', 'Leggera', 'Alta'],
    pulse: (p) => `Fluidità nell’ultimo incontro: ${p.fps} immagini al secondo, quasi mai sotto ${p.low} (lo schermo ne mostra ${p.hz}). Dettaglio ${p.tier + 1} su 4, scena di ${p.w} × ${p.h} punti su ${p.ow} × ${p.oh}.`, noPulse: 'Dopo un incontro qui leggi quanto è fluido il gioco su questo dispositivo.' },
  /** What the device does with the game, in words to read and to copy. p: stage.pulse, or null before the first fight; e: what main.env() says of the device. */
  diag: {
    title: 'Prova di fluidità', copy: 'Copia il rapporto', copied: 'Rapporto copiato', noCopy: 'Testo selezionato: copialo dal menu', faults: (n) => (n === 1 ? 'L’ultimo errore del gioco' : `Gli ultimi ${n} errori del gioco`), fault: (when, what, where, n) => `${when}: ${what} (${where})${n > 1 ? `, ${dots(n)} volte` : ''}`, fpsHint: 'In un angolo, durante il gioco: immagini al secondo, la più lenta dell’ultimo mezzo secondo, e quanta parte dell’immagine piena viene disegnata.',
    text: (p, e) => {
      const ms = (v) => `${v.toFixed(1).replace('.', ',')} ms`, where = { app: 'app', home: 'dalla schermata Home', browser: 'nel browser' }[e.where], out = [];
      out.push(`OATH OF THE RING · fluidità · versione ${e.version}`);
      out.push(`Dispositivo: ${[e.device, e.os].filter(Boolean).join(' ') || 'non dichiarato'}, ${where}. Schermo ${e.screen[0]} × ${e.screen[1]}, densità ${String(e.dpr).replace('.', ',')}.`);
      if (e.gpu) out.push(`Grafica: ${e.gpu}.`);
      out.push(`Comandi: ${T.controls.modes[e.ctrl]}${e.pad ? `, ${e.pad} collegato` : ''}. Grafica: ${T.options.qualities[e.quality]}. Immagini al secondo: ${T.options.rates[e.rate]}.`);
      if (!p) { out.push(`Lo schermo mostra ${e.hz} immagini al secondo; il gioco ne chiede ${e.aim}.`); out.push('Nessun incontro misurato finora: disputa almeno un round e torna qui.'); }
      else {
        const pc = (x) => `${(x * 100).toFixed(x < 0.0995 ? 1 : 0).replace('.', ',')}%`, times = (n) => (n === 1 ? 'una volta' : `${n} volte`), P = p.pace, B = p.by, act = [];
        out.push(`Ultimo incontro: ${dots(p.n)} immagini misurate.`);
        out.push(`Immagini al secondo: ${p.fps} in media, ${p.low} nei momenti peggiori (1 su 50). Lo schermo ne mostra ${p.hz}, il gioco ne chiede ${p.aim}.`);
        if (B.free) act.push(`${B.free.fps} senza dita sullo schermo`); if (B.held) act.push(`${B.held.fps} con un dito sullo schermo`);
        if (act.length || B.scene) out.push([act.length ? `In azione: ${act.join(', ')}.` : '', B.scene ? `Nelle scene (angolo, conteggio, replay): ${B.scene.fps}.` : ''].filter(Boolean).join(' '));
        out.push(`Tempo di un’immagine: ${ms(p.mid)} di solito, ${ms(p.p95)} al 95%, ${ms(p.p99)} al 99%, ${ms(p.worst)} la più lenta.`);
        out.push(`In ritardo: ${(p.late * 100).toFixed(1).replace('.', ',')}% delle immagini. Scatti oltre 50 ms: ${p.jolts}. Puntuali ${pc(p.beats[0])}; un aggiornamento dello schermo dopo ${pc(p.beats[1])}; due o più dopo ${pc(p.beats[2])}.`);
        out.push(`Lavoro del gioco per ogni immagine (calcoli e ordini di disegno, senza il tempo della scheda grafica): ${ms(p.work.mid)} di solito, ${ms(p.work.p95)} al 95%${p.work.late >= 0 ? `, ${ms(p.work.late)} in quelle in ritardo` : ''}, su ${ms(p.gap)} disponibili.`);
        out.push(`Lavoro del browser dopo ogni immagine (interfaccia sopra la scena, consegna alla scheda grafica): ${ms(p.page.mid)} di solito, ${ms(p.page.p95)} al 95%${p.page.late >= 0 ? `, ${ms(p.page.late)} in quelle in ritardo` : ''}.`);
        if (B.held) out.push(`Con un dito sullo schermo: ${B.held.events.toFixed(1).replace('.', ',')} segnali di tocco per immagine, ${ms(B.held.input)} per leggerli.`);
        out.push(`Dettaglio ${p.tier + 1} su 4${p.auto ? ', regolato da solo' : ', scelto a mano'}; scala ${Math.round(p.scale * 100)}%: scena di ${p.w} × ${p.h} punti su ${p.ow} × ${p.oh}.`);
        if (p.auto) out.push(!P.tried ? 'Regolatore: in questo incontro l’immagine non è mai stata alleggerita.'
          : `Regolatore: immagine alleggerita per prova ${times(P.tried)}; ${P.undone ? `${times(P.undone)} non è servito ed è tornata piena` : 'ogni volta è servito'}. ${P.trial ? 'Una prova è in corso' : { helped: 'L’ultima prova dice che il ritardo dipendeva dall’immagine', useless: 'L’ultima prova dice che il ritardo non dipende dall’immagine', passing: 'L’ultima volta il ritardo è passato da solo e l’immagine è tornata piena' }[P.verdict] || 'Nessun esito ancora'}. Immagine più leggera di quella piena per il ${pc(P.light)} del tempo.`);
        if (P.evens || P.even) out.push(`Passo regolare: ${P.even ? `ora ${p.aim} immagini al secondo, tutte uguali` : 'ora di nuovo 60'}; scelto ${times(Math.max(1, P.evens))} in questo incontro perché il dispositivo non teneva le 60.`);
      }
      const bad = e.faults || [], when = (t) => { const d = new Date(t), z = (n) => String(n).padStart(2, '0'); return `${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}, ${z(d.getHours())}:${z(d.getMinutes())}`; };
      if (bad.length) out.push(`${T.diag.faults(bad.length)}:`, ...bad.map((x) => T.diag.fault(when(x.at), x.what, x.where, x.n)));
      const hz = p ? p.hz : e.hz, tips = [];
      if (hz <= 32) tips.push('Lo schermo mostra 30 immagini al secondo: '.concat(e.device === 'Android' ? 'di solito è il risparmio energetico della batteria' : 'su iPhone di solito è il Risparmio energetico (Impostazioni › Batteria)', '. Spegnilo e riprova.'));
      else if (e.ios && hz >= 55 && hz <= 65) tips.push(e.where === 'browser' ? 'Sugli iPhone con schermo a 120 Hz (13 Pro e successivi) Safari mostra le pagine a 60 immagini al secondo. Per averle tutte: Impostazioni › App › Safari › Avanzate › Feature Flags, spegni «Prefer Page Rendering Updates near 60fps»; poi qui scegli Immagini al secondo: Massime.' : 'Sugli iPhone con schermo a 120 Hz il sistema mostra le pagine web a 60 immagini al secondo. In Safari il limite si può togliere (Impostazioni › App › Safari › Avanzate › Feature Flags › «Prefer Page Rendering Updates near 60fps»); aperto dalla schermata Home o dall’app può restare a 60.');
      if (p && hz > 32) {
        const P = p.pace, B = p.by, slow = p.fps < p.aim * 0.9, own = p.work.mid > p.gap * 0.6;
        if (P.even) tips.push(`Il dispositivo non teneva 60 immagini al secondo e il gioco è passato a ${p.aim}, tutte uguali: si muove meglio di un passo che inciampa, e a ogni pausa dell’azione riprova con 60. Se le vuoi sempre, anche quando inciampano: Immagini al secondo: 60.`);
        if (own) tips.push('Il gioco passa più di metà del tempo di ogni immagine nei suoi calcoli e negli ordini di disegno: il limite è il processore, oppure la scheda grafica che lo fa aspettare mentre li riceve. Chiudi le altre app; un telefono caldo, in carica o che registra lo schermo rallenta da solo.');
        else if (p.auto && P.verdict === 'useless') tips.push('Un’immagine più leggera non ha tolto il ritardo, perciò è tornata piena: a rallentare non è la quantità di punti disegnati. Chiudi le altre app, ferma la registrazione dello schermo se è accesa e, se il telefono è caldo o in carica, lascialo raffreddare.');
        else if (slow) tips.push(p.auto ? 'Il dispositivo non tiene il passo nemmeno con l’immagine più leggera: chiudi le altre app e, se è caldo o in carica, lascialo raffreddare.' : 'La qualità è scelta a mano e il dispositivo non tiene il passo: scegli Grafica: Auto, che alleggerisce l’immagine solo quando serve davvero.');
        else if (p.late > 0.05 || p.jolts > 3) tips.push('Ci sono scatti: chiudi le altre app; un telefono caldo o in carica rallenta da solo, lascialo raffreddare.');
        else if (!P.even) tips.push('Tutto regolare: il gioco tiene il passo dello schermo.');
        if (B.free && B.held && B.held.fps < B.free.fps * 0.85) tips.push('Con un dito sullo schermo le immagini arrivano più lente che senza: è un dato utile, segnalalo insieme a questo rapporto.');
        if (!own && p.page.mid > p.gap * 0.4) tips.push('Dopo il lavoro del gioco il browser impiega ancora molto per ogni immagine (interfaccia sopra la scena, consegna alla scheda grafica): è un dato utile, segnalalo insieme a questo rapporto.');
        if (!P.evens && !P.even && B.scene && (B.free || B.held) && B.scene.fps > (B.free || B.held).fps * 1.15) tips.push('Nelle scene le immagini arrivano più veloci che in azione: è un dato utile, segnalalo insieme a questo rapporto.');
      }
      return [...out, ...tips.map((t) => `→ ${t}`)].join('\n');
    },
  },
  /** The page of the controls. Signs: what the thumbs draw; acts: what a button of a controller may be asked to do. */
  controls: {
    title: 'Controlli', modes: ['Touch invisibile', 'Touch su misura', 'Controller', 'Ibrida'],
    about: ['Il lato sinistro dello schermo è la mano sinistra, il lato destro la destra. Due pulsanti: parata in basso a sinistra, schivata in basso a destra; un terzo compare quando una mossa speciale è possibile. Per camminare, il pollice sinistro sta fermo un attimo e poi trascina. Se colleghi un controller, lo usi appena premi un suo pulsante; tocchi lo schermo e torni ai gesti, senza fermare l’incontro.',
      'Come il Touch invisibile, ma zone, sensibilità e funzione di ogni gesto le decidi tu.',
      'Si gioca con il controller: finché è collegato, durante l’incontro lo schermo non risponde ai tocchi. Senza controller tornano i gesti.',
      'Schermo e controller insieme: per esempio le gambe sulla levetta e i pugni con i pollici sullo schermo.'],
    padTitle: 'Controller', none: 'Nessun controller collegato. Accendilo, collegalo dal Bluetooth del dispositivo e premi un suo pulsante.', found: (n) => `${n} collegato.`, odd: 'Non dichiara la disposizione standard dei pulsanti: controllali qui sotto.', noApi: 'Questo browser non lascia usare i controller alle pagine.',
    sticks: 'Levetta sinistra: le gambe. Levetta destra: la telecamera.',
    touchTitle: 'Schermo', onlyCustom: 'Zone dello schermo e funzione di ogni gesto si cambiano in Touch su misura e in Ibrida.', swapNote: 'Parata e schivata si scambiano di posto, e cammini con il pollice destro. Le mani restano dove sono.', fixed: 'Restano fissi: i due pulsanti, il pollice che sta fermo un attimo e poi trascina, per camminare, e giù e su senza staccare, che è la mossa speciale quando il suo pulsante è spento.', knob: 'Grandezza dei pulsanti', deed: 'Mosse speciali', deeds: ['Solo gesto', 'Pulsante'], shade: 'Quanto si vedono',
    test: 'Premi un pulsante del controller: qui leggi quale ha sentito.', seen: (b, a) => `Ho sentito ${b}${a ? `: ${a}` : ': nessuna funzione'}`,
    move: 'Sensibilità del movimento', flick: 'Sensibilità dei gesti', hold: 'Quanto sta fermo il pollice prima di camminare', auto: 'Passi automatici', autoNote: 'In combattimento i piedi vanno da soli e ti tengono alla distanza giusta. Non parano e non schivano: quello tocca a te. Se cammini con il pollice, comandi tu.', hands: ['Mano sinistra', 'Mano destra'], side: 'Cammini con il pollice', sides: ['Sinistro', 'Destro'], split: 'Larghezza del lato sinistro', strip: 'Fascia della telecamera, in alto',
    signs: 'Che cosa fa ogni gesto', buttons: 'Che cosa fa ogni pulsante', signsHint: 'Scegli che cosa fa ogni gesto, sui due lati dello schermo. La schivata ha il suo pulsante, e parte solo da lì.', buttonsHint: 'Tocca una funzione e premi sul controller il pulsante che vuoi darle. Toccala ancora per lasciarla senza pulsante. Un pulsante fa una cosa sola.', needPad: 'Collega un controller per cambiare i pulsanti.',
    stick: 'Sensibilità della levetta', dead: 'Zona morta della levetta', trig: 'Corsa dei grilletti', cam: 'Velocità della telecamera', camY: 'Levetta destra, su e giù', camYs: ['Distanza', 'Altezza'],
    reset: 'Ripristina i controlli predefiniti', resetDone: 'Controlli ripristinati', press: 'Premi un pulsante…', free: 'Libero', pct: (v) => `${Math.round(v * 100)}%`, ms: (v) => `${Math.round(v)} ms`,
    signNames: { tapL: 'Lato sinistro, un tocco', tapR: 'Lato destro, un tocco', inL: 'Lato sinistro, verso il centro', inR: 'Lato destro, verso il centro', upL: 'Lato sinistro, in su', upR: 'Lato destro, in su', downL: 'Lato sinistro, in giù', downR: 'Lato destro, in giù', outL: 'Lato sinistro, verso il bordo', outR: 'Lato destro, verso il bordo', stillR: 'Pollice destro fermo' },
    does: { straightL: 'Diretto sinistro', straightR: 'Diretto destro', hookL: 'Gancio sinistro', hookR: 'Gancio destro', upperL: 'Montante sinistro', upperR: 'Montante destro', bodyL: 'Pugno basso sinistro', bodyR: 'Pugno basso destro', special: 'Mossa speciale possibile', guard: 'Parata', none: 'Niente' },
    acts: { jab: 'Jab', cross: 'Diretto', hookL: 'Gancio sinistro', hookR: 'Gancio destro', upperMod: 'Tenuto: i pugni diventano montanti', bodyMod: 'Tenuto: guardia bassa e pugni al corpo', guard: 'Guardia: para, e carica il pugno', dash: 'Schivata verso la levetta; ferma, arretramento', dodgeL: 'Schivata a sinistra', dodgeR: 'Schivata a destra', back: 'Arretramento rapido', special: 'Mosse speciali e finali', finish: 'Solo la mossa finale',
      upperL: 'Montante sinistro', upperR: 'Montante destro', bodyL: 'Al corpo, sinistro', bodyR: 'Al corpo, destro', low: 'Guardia bassa', pivotL: 'Perno a sinistra', pivotR: 'Perno a destra', view: 'Cambia vista', camReset: 'Telecamera a posto', pause: 'Pausa' },
  },
  pads: { names: { ps5: 'DualSense (PS5)', ps4: 'DualShock 4 (PS4)', xbox: 'Controller Xbox', switch: 'Controller Switch', pad: 'Controller' }, on: (n) => `${n} collegato`, off: (n) => `${n} scollegato`, pad: 'Comandi dal controller', touch: 'Comandi a tocco',
    left: 'Levetta sinistra', fwd: 'Levetta in avanti',
    /** The advice of the corner with the names of his buttons. L(action, …): what is written on the first of them that has a button. */
    tips: { pause: (L) => `${L('pause')} per la pausa`, walk: () => 'Levetta sinistra: ti muovi', far: () => 'Sei lontano: levetta in avanti', ropes: (L) => `Sei alle corde: levetta in avanti e ${L('dash', 'pivotR', 'pivotL')}`, grit: (L) => `Grinta piena: premi ${L('special')}`, move: (L) => `Schivato, e hai grinta: ${L('special')}`, guard: (L) => `Colpo al corpo: tieni ${L('low', 'bodyMod')}`, back: (L) => `Troppo vicino? ${L('back', 'dash')}: un passo indietro`,
      slip: () => 'Schiva dal lato opposto al guantone acceso', covered: (L) => `Guardia alta? Tieni ${L('bodyMod', 'bodyL', 'bodyR')} e colpisci: al corpo`, load: () => 'Cerchio chiuso: il prossimo pugno pesa di più', counter: () => 'Schivato! Rispondi subito' },
    drills: {
      fast: () => 'Un pulsante della metà sinistra del controller per la sinistra, uno della destra per la destra.', run: () => 'Un pulsante della metà sinistra del controller per la gamba sinistra, uno della destra per la destra.',
      spar: () => 'Gli stessi pulsanti di un incontro.', circuit: () => 'Gli stessi pulsanti di ogni esercizio.',
      bag: (L) => `${L('jab')} e ${L('cross')} diretti, ${L('hookL')} e ${L('hookR')} ganci; con ${L('upperMod')} tenuto montanti, con ${L('bodyMod')} tenuto al corpo.`, ball: () => 'Un pulsante della metà sinistra del controller per la sinistra, uno della destra per la destra.',
      dodge: (L) => `${L('dodgeL')} e ${L('dodgeR')} schivano, ${L('jab')} e ${L('cross')} colpiscono.`, rope: () => 'Un pulsante della metà sinistra del controller per la sinistra, uno della destra per la destra, insieme per il doppio salto.',
      mitts: (L) => `${L('jab')} e ${L('cross')} diretti, ${L('hookL')} e ${L('hookR')} ganci; con ${L('upperMod')} tenuto montanti, con ${L('bodyMod')} tenuto al corpo. ${L('dodgeL')} e ${L('dodgeR')} schivano.`,
      feet: (L) => `Levetta sinistra per camminare; in avanti, con ${L('dash', 'pivotR')}, le giri intorno. ${L('jab')} e ${L('cross')} colpiscono.`, block: (L) => `${L('guard')} la guardia, ${L('low', 'bodyMod')} la guardia bassa, ${L('jab')} e ${L('cross')} rispondono, ${L('dodgeL')} e ${L('dodgeR')} schivano.`,
    } },
  camera: { title: 'Telecamera', views: ['Dietro', 'Spalla', 'In alto', 'Di lato'], names: ['Dietro le spalle', 'Sopra la spalla', 'Dall’alto', 'Di lato'], turn: 'Rotazione', zoom: 'Distanza', rise: 'Altezza', side: 'Quale spalla', sides: ['Auto', 'Sinistra', 'Destra'], live: 'Segue l’azione', reset: 'Ripristina', map: 'Il ring visto dall’alto: trascina la telecamera',
    hint: 'Durante l’incontro: trascina un dito nella parte alta dello schermo per girarla, due dita per avvicinarla, due tocchi per cambiare vista.' },
  pause: { title: 'Pausa', resume: 'Riprendi', leave: 'Getta la spugna', leaveHint: 'Conta come sconfitta' },
  how: {
    title: 'Come si gioca', short: 'Comandi', intro: 'Ogni lato dello schermo è una mano: il pollice sinistro tira con la sinistra, il destro con la destra. In basso ci sono due pulsanti, per difenderti.',
    // [title, [gesture, what the thumb does, what comes of it, which hand]…, how many of these a fight needs]
    attack: ['Attacco', [['tapH', 'Tocca il lato sinistro', 'Diretto sinistro', 'L'], ['tapH', 'Tocca il lato destro', 'Diretto destro', 'R'], ['inH', 'Lato sinistro, scorri verso destra', 'Gancio sinistro', 'L'], ['inH', 'Lato destro, scorri verso sinistra', 'Gancio destro', 'R'],
      ['upH', 'Lato sinistro, scorri in su', 'Montante sinistro', 'L'], ['upH', 'Lato destro, scorri in su', 'Montante destro', 'R'], ['downH', 'Lato sinistro, scorri in giù', 'Pugno basso sinistro', 'L'], ['downH', 'Lato destro, scorri in giù', 'Pugno basso destro', 'R']], 8],
    defence: ['Difesa', [['guardB', 'Pulsante in basso a sinistra: tienilo premuto', 'Parata'], ['dodgeB', 'Pulsante in basso a destra: un tocco', 'Schivata'], ['lowB', 'Due tocchi sulla parata, il secondo tenuto', 'Guardia bassa']], 2],
    legs: ['Gambe', [['walkH', 'Pollice sinistro fermo un attimo, poi trascina', 'Cammini tu', 'L'], ['backB', 'Trascina indietro, e tocca la schivata', 'Passo indietro'], ['turnB', 'Trascina in avanti, e tocca la schivata', 'Gli giri intorno']], 1],
    alone: 'In combattimento i piedi vanno da soli e ti tengono alla distanza giusta. Quando vuoi, comandi tu.',
    more1: ['Quando serve di più', [['deedB', 'Il pulsante che compare sopra la schivata: toccalo finché c’è', 'Mosse speciali e finali'], ['charge', 'Tieni la parata finché il cerchio si chiude, poi colpisci', 'Pugno caricato']], 1],
    vee: ['vee', 'Quando leggi il suo nome: giù e su con un pollice, senza staccare', 'Mosse speciali e finali'], // in the place of the button, for whoever has put it out
    newTitle: 'Comandi nuovi', newText: 'Adesso ogni lato dello schermo è una mano. Parata e schivata restano i due pulsanti in basso.', newTry: 'Prova con Ada', newGo: 'Ho capito',
    more: ['Guantone arancio: schiva dal lato opposto, o para. Quando la luce sbianca il pugno è partito e non ti segue più: è il momento.', 'La schivata parte solo dal suo pulsante, ed è il combattimento a dire quale: se cammini di lato, passo da quella parte; indietro, arretramento; avanti e da vicino, gli giri intorno. Se non cammini, ti porta via dal guantone che arriva. Il segno sul pulsante dice dove andresti adesso.', 'Schivato? Colpisci subito: non devi aspettare la fine del passo. Il tuo guantone che si accende d’oro è quello che fa più male.', 'La mano la scegli sempre tu: è il lato dello schermo, qualunque sia la tua guardia. Il diretto della mano davanti è il più svelto, quello dell’altra pesa di più.', 'Puoi toccare più in fretta delle braccia: i colpi si mettono in fila, fino a tre, e partono nel tuo ordine.', 'Il pollice può restare sullo schermo: da lì un altro scatto è un altro colpo. Fermo, non fa niente. Con il sinistro lo scatto si stacca subito: se trascina e resta giù, cammini.', 'Verso il bordo non c’è niente. Verso il bordo e ritorno, in un gesto solo, è ancora il gancio.', 'Un colpo può partire anche dalla parata: uno scatto che si stacca subito è il pugno di quel lato. Se invece trascini e tieni, cammini al riparo.',
      'Guantone blu: colpo al corpo. Guardia bassa, o un passo via.', 'Guantone rosso: sfonda la guardia. Schiva e basta.', 'Le finte non si accendono.', 'I ganci girano: ti prendono se schivi verso il guantone che arriva.', 'Parata alzata all’ultimo istante: il pugno viene deviato, lui perde l’equilibrio e resta scoperto, e il tuo contrattacco è più forte.', 'Arretramento rapido: il suo pugno non arriva. Il diretto subito dopo rientra da solo, ed è un contrattacco.', 'Pugno caricato: parte veloce come gli altri, pesa fino a un terzo in più e logora di più la sua guardia. Costa più fiato, e si perde se aspetti troppo o se prendi un colpo pieno.', 'Ogni pugno pesa quanto il fiato, l’equilibrio e la rotazione del busto che ha dietro: alternare le mani carica il colpo seguente; dopo un colpo a vuoto o un colpo preso sei sbilanciato e fai meno male.', 'Di fianco la guardia copre poco: gira con il perno e colpisci.', 'Quando il fiato è rosso i comandi rispondono come sempre, ma i colpi pesano sempre meno, fino a un quarto, e lui se ne accorge. Lontano, con le mani ferme, il fiato torna in fretta.',
      'Mosse speciali: si possono fare solo quando la mossa è possibile e lui è a tiro, e l’occasione passa in fretta. L’anello dice quanto tempo resta.', 'Contrattacco speciale: subito dopo una schivata o un pugno deviato, con un terzo della grinta. Ogni difesa ha il suo: il primo lo sai, gli altri si imparano vincendo. Sono tutti in Allenamento, Mosse speciali.', 'Sequenza: dopo una combinazione di almeno tre pugni andata a segno, più colpi da un solo tocco. Una schivata la interrompe.', 'Mossa finale: quando barcolla ed è quasi finito, da vicino, con metà della grinta. Se la ignori, l’incontro va avanti. Se ci ripensi subito, la schivata o la parata la fermano.',
      'Colpo firma: allo stesso modo, quando la linea della grinta è piena; poi un tocco quando il cerchio si chiude.', 'Pausa: tocca il tempo, in alto al centro.', 'Telecamera: trascina un dito nella parte alta dello schermo per girarla, due dita per avvicinarla, due tocchi per cambiare vista.', 'Se un tocco ti diventa un altro pugno, o il contrario: Impostazioni, Controlli, Sensibilità dei gesti.'],
    keys: ['Tastiera: WASD i passi, Q ed E le schivate, B l’arretramento, J e L diretti, U e O ganci, K e I montanti, M e punto al corpo, Spazio guardia, Maiusc guardia bassa, Z e X perno, F o Invio le mosse speciali, Esc pausa. Telecamera: frecce, C cambia vista, 0 la rimette a posto. Con il mouse: tasto destro e rotella.',
      'Controller (PS4, PS5, Xbox e altri): levetta sinistra i passi, levetta destra la telecamera. Quadrato o X il jab, Triangolo o Y il diretto, Croce o A il gancio sinistro, Cerchio o B il gancio destro; con R1 o RB tenuto diventano montanti, con L2 o LT tenuto vanno al corpo. R2 o RT la guardia, L1 o LB la schivata verso dove punta la levetta (ferma o indietro: arretramento). Croce direzionale: sinistra e destra schivate, giù arretramento, su le mosse speciali. Levetta destra premuta cambia vista, Options o Menu la pausa. Ogni pulsante si può cambiare in Impostazioni, Controlli.'],
  },
  credits: ['Ideazione, codice, animazioni, musica, suoni, attrezzatura e sale: originali di questo gioco.', 'Pugili, palestre e tornei sono inventati, e così Porto Cenere. Le altre città del giro sono vere.'],
  licences: {
    title: 'Di altri autori', say: 'Tocca una riga per leggere la sua licenza.', read: 'Leggi', wait: 'Un momento…', no: (f) => `Il testo non si è aperto. È nel gioco, nel file ${f}.`,
    what: { three: 'Disegna la scena in 3D', human: 'Il corpo di base, le forme del viso e le fotografie della pelle, rielaborati. Di Data Collection AB, Joel Palmius e Jonas Hauquier', earth: 'I contorni delle terre sul mappamondo', anton: 'Carattere delle insegne e delle scritte sul ring', barlow: 'Carattere dei titoli e dei testi', bowlby: 'Carattere di alcune scritte grandi e insegne', ultra: 'Carattere di alcune scritte e insegne' },
    inside: 'Librerie di questa app', insideSay: 'Le librerie scritte nel progetto dell’app. Ognuna ha la sua licenza, che è nel suo pacchetto, e può portarne con sé altre.',
  },

  /** Ada's lesson. steps: what she says; then: once the first half is done; keys: what does it on a keyboard. */
  lesson: {
    title: 'Lezione di Ada', skip: 'Salta la lezione', ask: 'Adesso ogni lato dello schermo è una mano, e due pulsanti ti difendono. Vieni, lo proviamo in due minuti.', go: 'Prova', news: 'Comandi nuovi', tap: 'Tocca per continuare',
    steps: { // two words: one for each hand
      hello: 'Io sono Ada. Lo schermo è diviso in due: il lato sinistro è la tua mano sinistra, il lato destro la destra.',
      jab: { L: 'Tocca il lato sinistro: diretto sinistro.', R: 'Tocca il lato destro: diretto destro.' }, cross: { L: 'Adesso l’altra mano. Tocca il lato sinistro: diretto sinistro.', R: 'Adesso l’altra mano. Tocca il lato destro: diretto destro.' },
      hook: 'Lato sinistro, scorri verso destra: gancio sinistro.', hookR: 'Lato destro, scorri verso sinistra: gancio destro.', upper: 'Scorri in su: montante, con la mano di quel lato.', body: 'Scorri in giù: pugno basso, al corpo.',
      guard: 'Ora tiro io. Il pulsante in basso a sinistra è la parata: tienilo premuto.', load: 'Tieni la parata finché il cerchio si chiude. Poi colpisci con l’altro pollice: pesa di più.', right: 'Il guantone sbianca e parte. Tocca il pulsante in basso a destra: schivata!',
      walk: 'In combattimento i piedi vanno da soli. Guarda: io mi allontano, e tu mi segui.', left: 'Un gancio. Scegli tu da che parte: pollice sinistro fermo un attimo, poi a sinistra, e tocca la schivata!', back: 'Adesso via: pollice sinistro fermo un attimo, poi indietro, e tocca la schivata.', counter: 'Questa è la boxe: schiva…', low: 'Miro al corpo. Sulla parata: due tocchi, e il secondo lo tieni.', pivot: 'Pollice sinistro fermo un attimo, poi in avanti, e tocca la schivata: mi giri intorno.', special: 'L’ultima cosa, e la più bella. Schiva…',
      bye: 'Schivare e rispondere: adesso sei un pugile. Per fermarti tocca il tempo, in alto. Vai, fammi vedere.',
    },
    then: { walk: 'Vuoi andare tu? Pollice sinistro fermo un attimo, poi trascina. Vai sulla luce.', counter: '…e rispondi subito!', pivot: 'Sei al mio fianco, sono scoperta. Colpisci!', special: '…ed ecco il pulsante. Toccalo finché c’è: Risacca!' }, bare: '…e adesso giù e su, senza staccare: Risacca!',
    desk: {
      hello: 'Io sono Ada. Una mano per le gambe, una per i pugni. Tutto qui.', walk: 'Muoviti. Vai sulla luce.', jab: 'Jab, con la mano davanti.', cross: 'Adesso il diretto, con l’altra.', hook: 'Gancio sinistro.', hookR: 'Gancio destro.', upper: 'Montante.', body: 'Al corpo.', right: 'Il guantone sbianca e parte. Schiva a destra!', left: 'Adesso un gancio, dall’altra parte. Schiva a sinistra!',
      guard: 'Ora tiro io. Tieni la guardia.', load: 'Tieni la guardia finché il cerchio si chiude. Poi colpisci: pesa di più.', back: 'Adesso un passo indietro, di scatto.', low: 'Miro al corpo. Guardia bassa.', pivot: 'Girami intorno, sul piede davanti.', special: 'L’ultima cosa: il contrattacco speciale. Schiva a destra…',
    },
    keys: { walk: 'WASD', jab: 'J', cross: 'L', hook: 'U', hookR: 'O', upper: 'I', body: '.', guard: 'Spazio', load: 'Spazio', back: 'B', right: 'E', left: 'Q', counter: 'E', counter2: 'L', low: 'Maiusc', pivot: 'X', pivot2: 'J', special: 'E', special2: 'F' },
    why: { late: 'Tardi', early: 'Presto', slow: 'Più in fretta', high: 'Più in basso!', guard: 'Niente guardia: schiva', other: 'Ancora', side: 'Dall’altra parte', far: 'Più vicino', half: 'Giusto, ma dall’altro lato', still: 'Solo un tocco, senza scorrere', swipe: 'Non un tocco: scorri', slant: 'Di lato, verso il centro', out: 'Scorri verso il centro', up: 'Dritto in su', down: 'Dritto in giù', hold: 'Aspetta che il cerchio si chiuda', back: 'Indietro, e schivata', drag: 'Fermo un attimo, poi trascina e tieni', vee: 'Tocca il pulsante che è comparso', bare: 'Giù e su, senza staccare' },
  },
  tips: { slip: 'Guantone acceso: tocca la schivata', guard: 'Colpo al corpo: due tocchi sulla parata, il secondo tenuto', pause: 'Per la pausa tocca il tempo, in alto', pierce: 'Rosso: la guardia non basta, schiva', tired: 'Senza fiato i colpi non pesano: fermati un attimo', covered: 'Guardia alta? Scorri in giù: al corpo', low: 'Guardia bassa? Colpisci alla testa', grit: 'Grinta piena: da vicino compare il colpo firma',
    move: 'Schivato, e hai grinta: tocca il pulsante che compare', counter: 'Schivato! Rispondi subito', walk: 'Per camminare: pollice sinistro fermo un attimo, poi trascina', far: 'Sei lontano: pollice sinistro fermo un attimo, poi trascina in su', out: 'Verso il bordo non c’è niente: il gancio va verso il centro', hook: 'Gancio: non schivare verso il guantone', ropes: 'Sei alle corde: pollice sinistro fermo un attimo, poi avanti, e schivata', load: 'Cerchio chiuso: il prossimo pugno pesa di più', back: 'Troppo vicino? Pollice sinistro fermo un attimo, poi indietro, e schivata' },
  /** The same advice for a keyboard, where it has other names. */
  tipKeys: { slip: 'Schiva dal lato opposto al guantone acceso', pause: 'Esc per la pausa', covered: 'Guardia alta? Colpisci al corpo', guard: 'Colpo al corpo: tieni Maiusc, guardia bassa', counter: 'Schivato! Rispondi subito', walk: 'WASD: ti muovi', far: 'Sei lontano: W per avvicinarti', ropes: 'Sei alle corde: Z o X, e giri', grit: 'Premi F', move: 'Schivato, e hai grinta: premi F', back: 'Troppo vicino? B: un passo indietro' },
};
// Monete of the career (T.pt) and gems (T.gm): won by playing, or brought from the account. Real money is written by T.online.money.
Object.assign(T.perks, MONEY.perks); Object.assign(T, { pt: MONEY.pt, gm: MONEY.gm, rarity: MONEY.rarity, money: MONEY.money });
// The ring, and the pages of the career: new blocks, and new words inside the blocks above.
Object.assign(T, RING, CAREER); for (const k in MORE) Object.assign(T[k], MORE[k]);

// The world tour: zones, what each one offers, what opens what. Pure rules and data, no graphics: worldmap.js draws it.
// Every zone has five kinds of stop: gym (a place to train), bout (its first opponent; at home the nine of the three
// circuits), cup (a knock-out tournament, two fights in a row), title (its champion) and dare (a fight with a rule of its own).
// Besides them there are the challengers ('rival'): one boxer in one town, who waits for whoever has won something nearby. Nothing
// depends on them, and each is a fight like the others: money, a session of training, and one more name beaten.
// After the world title come the champions of the weights: four challengers and, when they are beaten, the title of all of them together.
// The last cup opens with them, and only who has already lost to him can enter it. Nothing waits for it either.
// Then it is the others who come to him: the act of the legend (`act`), one stop after the other. Five times he defends the title ('defence')
// against somebody he has beaten already, now and then there is one of the Legends ('legend'), and at the end the last belt there is.
// `need` lists what must have been won before: ids of boxers of the home circuits, or of stops.
// `lv` is how hard a stop is, on the scale of the nine opponents at home: 0 the first, 8 the last.
// Cities are real; gyms, halls, tournaments and people are invented.
import { CIRCUITS, FOES, foe } from './roster.js';

export const KIND = ['gym', 'bout', 'cup', 'title', 'dare', 'rival', 'defence', 'legend'];
export const TOP = 11.5; // the level of the hardest fight there is: nobody prepares for more than that
export const BOOST = 1.3; // how much more a session gives in the exercises a gym is known for
const PORTO = [44.05, 9.75];

export const ZONES = [
  {
    id: 'italia', name: 'Italia', view: [41.9, 12.6, 13.5], need: [], champ: 'Campione italiano', arena: 'teatro', song: 'teatro', gym: 'casa',
    say: 'Qui ti conoscono tutti. È il posto peggiore dove perdere, e il migliore dove cominciare.',
    stops: [
      { id: 'it-gym', kind: 'gym', city: 'Porto Cenere', at: PORTO, name: 'Oath of the Ring', boost: [], text: 'Casa tua. Il tetto perde, il caffè è buono e Ada non chiude mai.' },
      { id: 'it-bout', kind: 'bout', city: 'Porto Cenere', at: PORTO, name: 'I tre circuiti', text: 'Porto Vecchio, Mercato Coperto, Teatro Imperiale. Nove nomi, uno dopo l’altro.' },
      { id: 'it-dare', kind: 'dare', city: 'Torino', at: [45.07, 7.69], name: 'Novanta secondi', need: ['gru'], lv: 3.2, field: [['bullone', 7]], rounds: 1, time: 90, arena: 'mercato', song: 'mercato', purse: 700, prize: 'b_novanta',
        rule: { k: 'blitz' }, text: 'Una fiera di paese, un cronometro grande come una ruota. Mettilo giù prima che si fermi.', ada: 'Novanta secondi sono pochi per lui e tanti per te. Aspetta il suo gancio, poi non smettere più.' },
      { id: 'it-cup', kind: 'cup', city: 'Napoli', at: [40.85, 14.27], name: 'Coppa dei Moli', need: ['tamburo'], lv: 4.6, field: [['metronomo', 4.4], ['volpe', 4.7]], side: 'gru', rounds: 3, arena: 'porto', song: 'porto', purse: 1800, text: 'La disputano i facchini di tutti i porti. In palio, una coppa e un anno di vanterie.' },
      { id: 'it-title', kind: 'title', city: 'Porto Cenere', at: PORTO, name: 'Titolo italiano', foe: 'santoro', text: 'Achille Santoro lo tiene da undici anni. Il Teatro Imperiale è già esaurito.' },
      { id: 'it-roma', kind: 'rival', city: 'Roma', at: [41.9, 12.5], name: 'Sotto il Gazometro', need: ['metronomo'], lv: 1.6, foe: 'sampietrino', arena: 'mercato', song: 'mercato', text: 'Un mercato rionale chiuso per la notte, e mezza Roma sui banchi a fare il tifo. Per lui.' },
      { id: 'it-palermo', kind: 'rival', city: 'Palermo', at: [38.12, 13.36], name: 'Notte a Ballarò', need: ['volpe'], lv: 3.4, foe: 'scirocco', arena: 'mercato', song: 'mercato', text: 'Tra le casse del pesce e le lampadine appese. Fa caldo anche a mezzanotte, e non è un caso.' },
      { id: 'it-venezia', kind: 'rival', city: 'Venezia', at: [45.44, 12.33], name: 'Arsenale', need: ['cemento'], lv: 5.3, foe: 'gondola', arena: 'porto', song: 'porto', text: 'Un capannone dell’Arsenale, con l’acqua che batte contro il muro. Qui hanno sempre costruito cose che colpiscono da lontano.' },
      { id: 'it-milano', kind: 'rival', city: 'Milano', at: [45.46, 9.19], name: 'Capolinea', need: ['specchio'], lv: 6.6, foe: 'nebbia', text: 'Un teatro di varietà in fondo alla linea del tram. Fuori non si vede a un metro; dentro, poco di più.' },
    ],
  },
  {
    id: 'europa', name: 'Europa', view: [48.5, 4, 23], need: ['gru'], champ: 'Campione d’Europa', arena: 'europa', song: 'europa', gym: 'europa',
    say: 'Mattoni rossi, treni in ritardo e gente che boxa in punta di piedi. Copia tutto quello che ti serve.',
    stops: [
      { id: 'eu-gym', kind: 'gym', city: 'Marsiglia', at: [43.3, 5.37], name: 'Salle Tramontane', boost: ['mitts', 'block', 'spar'], text: 'Un vecchio velificio sul porto. Qui si studia: colpitori, difesa e sparring, finché non viene bene.' },
      { id: 'eu-bout', kind: 'bout', city: 'Marsiglia', at: [43.3, 5.37], name: 'Vento di porto', lv: 3.2, foe: 'mistral', text: 'Il primo che incontri appena passi il confine. Se riesci a trovarlo.' },
      { id: 'eu-dare', kind: 'dare', city: 'Lisbona', at: [38.72, -9.14], name: 'Solo al corpo', need: ['eu-bout'], lv: 3.7, field: [['gru', 3.7]], rounds: 3, purse: 1100, prize: 't_costole',
        rule: { k: 'body' }, text: 'Scommessa di marinai: contano soltanto i colpi al corpo. Alla testa puoi tirare, ma non fa niente.', ada: 'È altissimo: le sue costole sono all’altezza dei tuoi occhi. Schiva i ganci, avvicinati e lavora lì.' },
      { id: 'eu-cup', kind: 'cup', city: 'Berlino', at: [52.52, 13.4], name: 'Torneo delle Arcate', need: ['eu-bout'], lv: 4, field: [['gru', 3.9], ['mistral', 4.3]], side: 'metronomo', rounds: 3, purse: 2000, text: 'Sotto i binari della sopraelevata. Quando passa il treno non si sente il gong: guarda la luce.' },
      { id: 'eu-title', kind: 'title', city: 'Londra', at: [51.5, -0.12], name: 'Titolo europeo', need: ['eu-cup'], lv: 4.7, foe: 'notaio', text: 'Il campione legge il regolamento ad alta voce prima di ogni incontro. Tutto.' },
      { id: 'eu-dublino', kind: 'rival', city: 'Dublino', at: [53.35, -6.26], name: 'Banchina Nord', need: ['eu-bout'], lv: 3.6, foe: 'trifoglio', text: 'Un magazzino del porto, pieno fino al soffitto. Qui applaudono chi cade, purché si rialzi.' },
      { id: 'eu-siviglia', kind: 'rival', city: 'Siviglia', at: [37.39, -5.98], name: 'Patio de Triana', need: ['eu-bout'], lv: 4.2, foe: 'duende', text: 'Un cortile di Triana, chitarre al posto del gong. Si comincia tardi, e nessuno guarda l’orologio.' },
      { id: 'eu-katowice', kind: 'rival', city: 'Katowice', at: [50.26, 19.02], name: 'Pozzo Sette', need: ['eu-cup'], lv: 4.5, foe: 'carbone', arena: 'miniera', song: 'miniera', text: 'La sala macchine di una miniera chiusa. Il ring è dove una volta scendeva l’ascensore.' },
      { id: 'eu-stoccolma', kind: 'rival', city: 'Stoccolma', at: [59.33, 18.07], name: 'Notte Bianca', need: ['eu-title'], lv: 5.0, foe: 'boreale', text: 'A giugno qui non fa mai buio, e lui ti vede arrivare da lontanissimo.' },
      { id: 'eu-praga', kind: 'rival', city: 'Praga', at: [50.09, 14.42], name: 'Teatro dei Burattini', need: ['eu-title'], lv: 4.8, foe: 'marionetta', text: 'Un teatrino di legno con duecento posti per bambini. Stasera ci stanno seduti gli adulti, con le ginocchia in bocca.' },
    ],
  },
  {
    id: 'messico', name: 'Messico', view: [23.8, -103.6, 23], need: ['eu-title'], champ: 'Campione del Messico', arena: 'messico', song: 'messico', gym: 'messico',
    say: 'Qui il pubblico non fischia chi perde. Fischia chi scappa.',
    stops: [
      { id: 'me-gym', kind: 'gym', city: 'Guadalajara', at: [20.67, -103.35], name: 'Gimnasio Nueve Vidas', boost: ['bag', 'rope', 'circuit'], text: 'Un cortile, sei sacchi, nessun tetto. L’aria è sottile: sacco, corda e circuito valgono il doppio della fatica.' },
      { id: 'me-bout', kind: 'bout', city: 'Guadalajara', at: [20.67, -103.35], name: 'Sabato in piazza', lv: 5, foe: 'fegato', text: 'Si combatte dopo la messa e prima di cena. Lui ha già acceso la griglia.' },
      { id: 'me-dare', kind: 'dare', city: 'Tijuana', at: [32.5, -117.0], name: 'Senza guardia', need: ['me-bout'], lv: 5.4, foe: 'fegato', rounds: 3, purse: 2200, prize: 'g_petto',
        rule: { k: 'bare' }, text: 'Usanza di frontiera: niente guardia, per nessuno dei due. Si schiva o si incassa.', ada: 'La guardia oggi non c’è. Hai le gambe e due schivate: ti bastano, se guardi i guantoni.' },
      { id: 'me-cup', kind: 'cup', city: 'Oaxaca', at: [17.06, -96.72], name: 'Torneo delle Nove Piazze', need: ['me-bout'], lv: 5.6, field: [['notaio', 5.3], ['fegato', 5.8]], side: 'mistral', rounds: 3, purse: 3000, text: 'Ogni piazza manda un pugile e una banda di ottoni. Vince chi resta in piedi, o chi suona più forte.' },
      { id: 'me-title', kind: 'title', city: 'Città del Messico', at: [19.43, -99.13], name: 'Titolo messicano', need: ['me-cup'], lv: 6.2, foe: 'vulcano', text: 'Tra le bancarelle e la chiesa, con mezza città alle finestre.' },
      { id: 'me-merida', kind: 'rival', city: 'Mérida', at: [20.97, -89.62], name: 'Feria de Mérida', need: ['me-bout'], lv: 5.3, foe: 'colibri', text: 'Una fiera, le giostre accese, quaranta gradi. Lui pesa la metà di te e si muove il doppio.' },
      { id: 'me-monterrey', kind: 'rival', city: 'Monterrey', at: [25.67, -100.31], name: 'In Bianco e Nero', need: ['me-cup'], lv: 6.0, foe: 'abuelo', text: 'La palestra più vecchia del nord. Alle pareti ci sono le sue foto: in bianco e nero, poi a colori.' },
      { id: 'me-puebla', kind: 'rival', city: 'Puebla', at: [19.04, -98.21], name: 'Sotto la Collina', need: ['me-cup'], lv: 5.7, foe: 'talpa', text: 'Nelle gallerie sotto la città, a venti metri dal sole. Il soffitto è basso, e lui ci sta in piedi comodo.' },
      { id: 'me-veracruz', kind: 'rival', city: 'Veracruz', at: [19.17, -96.13], name: 'Molo Quattro', need: ['me-title'], lv: 6.4, foe: 'ancora', text: 'Un bacino di carenaggio svuotato per una notte. Domattina ci torna una nave, che abbiate finito o no.' },
    ],
  },
  {
    id: 'usa', name: 'Stati Uniti', view: [38.5, -96, 27.5], need: ['eu-title'], champ: 'Campione degli Stati Uniti', arena: 'usa', song: 'usa', gym: 'usa',
    say: 'Luci, coriandoli, schermi grandi come case. Non guardare in alto: guarda le sue mani.',
    stops: [
      { id: 'us-gym', kind: 'gym', city: 'Detroit', at: [42.33, -83.05], name: 'Night Shift Gym', boost: ['ball', 'mitts', 'fast'], text: 'Aperta solo di notte, quando staccano le fabbriche. Mani veloci: pera, sacco veloce e colpitori.' },
      { id: 'us-bout', kind: 'bout', city: 'Detroit', at: [42.33, -83.05], name: 'Ultimo turno', lv: 5.6, foe: 'catena', text: 'La fabbrica è chiusa, ma lui timbra lo stesso.' },
      { id: 'us-dare', kind: 'dare', city: 'New Orleans', at: [29.95, -90.07], name: 'Intoccabile', need: ['us-bout'], lv: 5.9, foe: 'catena', rounds: 2, purse: 2600, prize: 't_intatto',
        rule: { k: 'clean', max: 18 }, text: 'Il pubblico conta ad alta voce ogni colpo che prendi. Al diciannovesimo è finita.', ada: 'Non devi picchiare di più: devi esserci di meno. Schiva, uno-due, e via.' },
      { id: 'us-cup', kind: 'cup', city: 'Chicago', at: [41.88, -87.63], name: 'Guanti del Lago', need: ['us-bout'], lv: 6.1, field: [['mistral', 5.9], ['catena', 6.3]], side: 'notaio', rounds: 3, purse: 3400, text: 'Il torneo dei dilettanti che nessun professionista ha mai avuto il coraggio di rifiutare.' },
      { id: 'us-title', kind: 'title', city: 'New York', at: [40.71, -74.0], name: 'Titolo americano', need: ['us-cup'], lv: 6.8, foe: 'grattacielo', text: 'Ventimila posti, un cubo di schermi sul ring. Lui quasi ci batte la testa.' },
      { id: 'us-losangeles', kind: 'rival', city: 'Los Angeles', at: [34.05, -118.24], name: 'Prime Time', need: ['us-bout'], lv: 5.9, foe: 'replay', text: 'Uno studio televisivo, sei telecamere e un pubblico pagato per applaudire. Lui conosce tutte le inquadrature.' },
      { id: 'us-houston', kind: 'rival', city: 'Houston', at: [29.76, -95.37], name: 'Rodeo Night', need: ['us-bout'], lv: 6.4, foe: 'rodeo', text: 'Dopo i tori tocca a voi, nella stessa arena. La segatura c’è ancora.' },
      { id: 'us-lasvegas', kind: 'rival', city: 'Las Vegas', at: [36.17, -115.14], name: 'Tutto sul Rosso', need: ['us-title'], lv: 7.0, foe: 'jackpot', arena: 'casino', song: 'casino', text: 'Un ring in mezzo a un casinò. Le slot non smettono di suonare nemmeno al conteggio.' },
      { id: 'us-atlanta', kind: 'rival', city: 'Atlanta', at: [33.75, -84.39], name: 'Pittura Fresca', need: ['us-cup'], lv: 6.2, foe: 'murale', text: 'Un cortile tra quattro facciate dipinte, tutte sue. In un angolo c’è un muro ancora bianco: dice che è il tuo.' },
      { id: 'us-minneapolis', kind: 'rival', city: 'Minneapolis', at: [44.98, -93.27], name: 'Allerta Meteo', need: ['us-cup'], lv: 6.6, foe: 'spazzaneve', text: 'Il deposito dei mezzi comunali, un metro e mezzo di neve fuori. Chi è entrato non esce fino a domattina.' },
    ],
  },
  {
    id: 'medio', name: 'Medio Oriente', view: [32.5, 45, 23.5], need: ['me-title'], champ: 'Campione del Medio Oriente', arena: 'medio', song: 'medio', gym: 'medio',
    say: 'Di giorno non si boxa: fa caldo. Di notte, invece, ti vedono fino all’altra riva.',
    stops: [
      { id: 'md-gym', kind: 'gym', city: 'Amman', at: [31.95, 35.93], name: 'Sala delle Sette Colline', boost: ['feet', 'dodge', 'run'], text: 'Trecento gradini per arrivarci. Quando sei su, le gambe hanno già fatto metà della corsa.' },
      { id: 'md-bout', kind: 'bout', city: 'Amman', at: [31.95, 35.93], name: 'Nessuna ombra', lv: 7, foe: 'miraggio', text: 'Dicono che non esista. Però ha ventisette vittorie.' },
      { id: 'md-dare', kind: 'dare', city: 'Wadi Rum', at: [28.4, 36.6], name: 'A luci spente', need: ['md-bout'], lv: 7.2, foe: 'miraggio', rounds: 3, purse: 3400, prize: 'g_stelle',
        rule: { k: 'dark' }, text: 'Il generatore si ferma, le stelle no. Del tuo avversario vedi solo i guantoni che si accendono.', ada: 'Non cercarlo con gli occhi. Aspetta la luce sul guantone: quella non mente.' },
      { id: 'md-cup', kind: 'cup', city: 'Beirut', at: [33.89, 35.5], name: 'Coppa dei Cedri', need: ['md-bout'], lv: 7.4, field: [['fegato', 7.1], ['miraggio', 7.6]], side: 'vulcano', rounds: 3, purse: 4400, text: 'Si combatte sul lungomare. Il trofeo è di legno, e profuma ancora.' },
      { id: 'md-title', kind: 'title', city: 'Dubai', at: [25.2, 55.27], name: 'Titolo del Golfo', need: ['md-cup'], lv: 7.8, foe: 'falco', text: 'Un ring fra le dune, le torri all’orizzonte, e uno che aspetta in alto.' },
      { id: 'md-istanbul', kind: 'rival', city: 'Istanbul', at: [41.01, 28.98], name: 'Tra due rive', need: ['md-bout'], lv: 7.3, foe: 'bosforo', text: 'Sul ponte di un traghetto fermo in mezzo allo stretto. Da una parte l’Europa, dall’altra l’Asia, sotto la corrente.' },
      { id: 'md-mascate', kind: 'rival', city: 'Mascate', at: [23.59, 58.41], name: 'Il Suq', need: ['md-cup'], lv: 7.6, foe: 'incenso', text: 'Nel cortile del mercato, tra i sacchi di resina. Nessuno alza la voce, nemmeno per tifare.' },
      { id: 'md-erevan', kind: 'rival', city: 'Erevan', at: [40.18, 44.51], name: 'Casa degli Scacchi', need: ['md-cup'], lv: 7.5, foe: 'gambetto', text: 'La sala dei tornei, con i tavoli spinti contro il muro. Il pubblico commenta ogni mossa a bassa voce, e ha sempre ragione.' },
      { id: 'md-isfahan', kind: 'rival', city: 'Isfahan', at: [32.65, 51.67], name: 'Settanta al Minuto', need: ['md-title'], lv: 7.9, foe: 'nodo', text: 'Un cortile del bazar, con i telai lungo le pareti e un tappeto sul ring. Toglietevi le scarpe, dice sua nonna.' },
    ],
  },
  {
    id: 'asia', name: 'Asia', view: [31, 104, 46], need: ['us-title'], champ: 'Campione d’Asia', arena: 'asia', song: 'asia', gym: 'asia',
    say: 'Si allenano prima dell’alba e si inchinano dopo ogni colpo. Il secondo è quello che ti frega.',
    stops: [
      { id: 'as-gym', kind: 'gym', city: 'Manila', at: [14.6, 120.98], name: 'Bahay Kamao', boost: ['dodge', 'block'], text: 'Vuol dire «casa dei pugni». Terzo piano senza ascensore, finestre senza vetri, riflessi obbligatori.' },
      { id: 'as-bout', kind: 'bout', city: 'Manila', at: [14.6, 120.98], name: 'Sciame', lv: 7.2, foe: 'vespa', text: 'È piccolo, è mancino, ed è già dall’altra parte.' },
      { id: 'as-dare', kind: 'dare', city: 'Hong Kong', at: [22.32, 114.17], name: 'Tre di fila', need: ['as-bout'], lv: 7.7, field: [['mistral', 6.4], ['fegato', 6.9], ['vespa', 7.4]], rounds: 1, time: 75, heal: 0.18, purse: 4200, prize: 'b_lanterne',
        rule: { k: 'chain' }, text: 'Tre avversari, una ripresa a testa, uno dopo l’altro. La vita che perdi non torna.', ada: 'Non vincerli tutti nel primo. Il primo ti serve solo per arrivare al terzo.' },
      { id: 'as-cup', kind: 'cup', city: 'Bangkok', at: [13.76, 100.5], name: 'Torneo delle Mille Lanterne', need: ['as-bout'], lv: 7.8, field: [['catena', 7.5], ['vespa', 8]], side: 'grattacielo', rounds: 3, purse: 4800, text: 'Una lanterna per ogni pugile che ci ha provato. Ne accendono una anche per te, per sicurezza.' },
      { id: 'as-title', kind: 'title', city: 'Tokyo', at: [35.68, 139.69], name: 'Titolo asiatico', need: ['as-cup'], lv: 8.3, foe: 'origami', text: 'Sul tetto di un grattacielo, tra le insegne. Quarantatré incontri, mai una piega fuori posto.' },
      { id: 'as-seul', kind: 'rival', city: 'Seul', at: [37.57, 126.98], name: 'Trenta Piani', need: ['as-bout'], lv: 7.4, foe: 'neon', text: 'Sul tetto di un centro commerciale, sotto un’insegna grande come un palazzo. Non si spegne mai.' },
      { id: 'as-mumbai', kind: 'rival', city: 'Mumbai', at: [19.08, 72.88], name: 'La Stagione', need: ['as-bout'], lv: 7.7, foe: 'monsone', text: 'Un cortile coperto da un telone. Quando comincia a piovere non si sente più niente: nemmeno il gong.' },
      { id: 'as-almaty', kind: 'rival', city: 'Almaty', at: [43.24, 76.89], name: 'Senza Mura', need: ['as-cup'], lv: 8.0, foe: 'steppa', text: 'Un ring montato in mezzo al niente, con le montagne in fondo. L’unico recinto per mille chilometri.' },
      { id: 'as-shanghai', kind: 'rival', city: 'Shanghai', at: [31.23, 121.47], name: 'Via della Giada', need: ['as-title'], lv: 8.5, foe: 'giada', text: 'Un laboratorio di intagliatori, sgombrato per una sera. Silenzio da chirurghi.' },
      { id: 'as-ulanbator', kind: 'rival', city: 'Ulan Bator', at: [47.92, 106.92], name: 'Settantacinque Metri', need: ['as-cup'], lv: 8.1, foe: 'arciere', text: 'Un ring sull’erba, il giorno dopo la festa. Hanno lasciato i bersagli in fondo al prato, e lui ogni tanto li guarda.' },
    ],
  },
  {
    id: 'resto', name: 'Resto del mondo', view: [-2, -32, 104], need: ['md-title', 'as-title'], champ: 'Campione dei Due Oceani', arena: 'resto', song: 'resto', gym: 'resto',
    say: 'Dove finiscono le cartine cominciano quelli bravi davvero.',
    stops: [
      { id: 're-gym', kind: 'gym', city: 'L’Avana', at: [23.11, -82.37], name: 'Patio Azul', boost: ['feet', 'rope'], text: 'Un cortile azzurro, una radio accesa, nessuna fretta. Qui le gambe si allenano a tempo.' },
      { id: 're-bout', kind: 'bout', city: 'L’Avana', at: [23.11, -82.37], name: 'Tre quarti', lv: 8.6, foe: 'bolero', text: 'Balla. Quando capisci il passo, ti ha già colpito due volte.' },
      { id: 're-dare', kind: 'dare', city: 'Rio de Janeiro', at: [-22.9, -43.2], name: 'Il primo che cade', need: ['re-bout'], lv: 8.9, foe: 'bolero', rounds: 5, purse: 4800, prize: 't_marea',
        rule: { k: 'sudden' }, text: 'Sulla spiaggia non c’è conteggio: il primo che tocca la sabbia ha perso.', ada: 'Un solo atterramento, tuo o suo. Quando ti gira la testa, scappa: qui non ti rialzi.' },
      { id: 're-cup', kind: 'cup', city: 'Città del Capo', at: [-33.92, 18.42], name: 'Coppa dei Due Oceani', need: ['re-bout'], lv: 9, field: [['falco', 8.7], ['bolero', 9.2]], side: 'origami', rounds: 3, purse: 5600, text: 'Da una parte l’Atlantico, dall’altra l’Indiano, in mezzo il ring.' },
      { id: 're-title', kind: 'title', city: 'Lagos', at: [6.52, 3.38], name: 'Titolo dei Due Oceani', need: ['re-cup'], lv: 9.5, foe: 'eclissi', text: 'Quando entra lui, spengono i lampioni. Non lo fanno per scena: hanno paura.' },
      { id: 're-nairobi', kind: 'rival', city: 'Nairobi', at: [-1.29, 36.82], name: 'Duemilaquattrocento', need: ['re-bout'], lv: 8.8, foe: 'altopiano', text: 'In quota l’aria è poca, e lui ci è nato. Tu respiri a bocca aperta già durante l’inno.' },
      // far: on the other side of the globe, where the zone seen as a whole cannot show it
      { id: 're-auckland', kind: 'rival', city: 'Auckland', at: [-36.85, 174.76], name: 'Agli antipodi', need: ['re-cup'], lv: 9.2, foe: 'scogliera', far: true, text: 'Più lontano di così si comincia a tornare indietro. Ti aspetta sul molo, e non si è mai spostato per nessuno.' },
      { id: 're-dakar', kind: 'rival', city: 'Dakar', at: [14.69, -17.45], name: 'Prova d’Abito', need: ['re-bout'], lv: 9.0, foe: 'sarto', text: 'Una sartoria con le macchine da cucire coperte da un lenzuolo. Il pubblico è vestito meglio di te, e lo sa.' },
      { id: 're-sanjuan', kind: 'rival', city: 'San Juan', at: [18.47, -66.11], name: 'Sotto il Mandorlo', need: ['re-title'], lv: 9.7, foe: 'domino', text: 'Una piazzetta, un albero, otto tavoli spostati di malavoglia. Dopo l’ultimo gong si riprende la partita da dove era.' },
    ],
  },
  {
    id: 'mondo', name: 'Mondiale', view: [44, 9.75, 60], need: ['santoro', 'eu-title', 'me-title', 'us-title', 'md-title', 'as-title', 're-title'], champ: 'Campione del mondo', arena: 'mondo', song: 'mondo', gym: 'casa',
    say: 'Hai fatto il giro del mondo per tornare a casa. Adesso si suona sul serio.',
    stops: [
      { id: 'mo-title', kind: 'title', city: 'Porto Cenere', at: PORTO, name: 'Titolo mondiale', lv: 10.4, foe: 'nessuno', prize: 'g_mondo', text: 'Lo Stadio della Lanterna, casa tua, sessantuno incontri e nessuno che si ricordi la sua faccia.' },
      { id: 'mo-cup', kind: 'cup', city: 'Vienna', at: [48.21, 16.37], name: 'Torneo del Secondo Giro', need: ['mo-title'], lv: 10.7, field: [['bolero', 10.5], ['nessuno', 10.8]], side: 'grattacielo', rounds: 3, arena: 'teatro', song: 'teatro', purse: 11000, semi: 0.15, text: 'Un teatro imperiale. Può iscriversi solo chi con te ha già perso: in finale c’è Nessuno. Al vincitore la borsa, al secondo un mazzo di fiori.' },
      // The champions of the weights: they come forward when there is a champion of everybody. belt: what the last one of them is fought for.
      { id: 'mo-leggeri', kind: 'rival', city: 'Bangkok', at: [13.76, 100.5], name: 'Il campione dei leggeri', need: ['mo-title'], lv: 10.6, foe: 'respiro', arena: 'asia', song: 'asia', text: 'Il campione del mondo dei leggeri ha letto i giornali. Dice che una cintura sola pesa poco.' },
      { id: 'mo-welter', kind: 'rival', city: 'Tbilisi', at: [41.72, 44.79], name: 'Il campione dei welter', need: ['mo-title'], lv: 10.8, foe: 'orologiaio', arena: 'europa', song: 'europa', text: 'Ti ha mandato un telegramma con giorno, ora e minuto. A Tbilisi i campanili segnano tutti la stessa ora: la sua.' },
      { id: 'mo-medi', kind: 'rival', city: 'Johannesburg', at: [-26.2, 28.05], name: 'Il campione dei medi', need: ['mo-title'], lv: 11, foe: 'diamante', arena: 'resto', song: 'resto', text: 'Uno stadio costruito sopra una miniera. Trentamila persone, e lui che sorride quando lo colpisci.' },
      { id: 'mo-mediomassimi', kind: 'rival', city: 'Coimbra', at: [40.21, -8.43], name: 'Il campione dei mediomassimi', need: ['mo-title'], lv: 11.2, foe: 'silenzio', arena: 'europa', song: 'europa', text: 'Una cantina di fado a Coimbra, dove non si applaude: si tossisce piano. Anche stasera.' },
      { id: 'mo-massimi', kind: 'title', city: 'Kinshasa', at: [-4.32, 15.31], name: 'Il campione dei campioni', need: ['mo-leggeri', 'mo-welter', 'mo-medi', 'mo-mediomassimi'], lv: 11.5, foe: 'baobab', prize: 't_cinque', belt: 'Campione dei campioni',
        text: 'Lo stadio di Kinshasa all’alba, perché di giorno fa troppo caldo. Dopo di lui non resta nessuno da andare a cercare: verranno loro da te.' },
      // The legend. Each stop opens the one written after it (see below). Two sorts of men, in turns: whoever has lost the belt and wants it back has `field` with himself alone, because his home
      // is elsewhere; a Legend has `foe`, because this is where he is met the first time. Within each sort the order is the one measured with tests/ladder.mjs, the easiest first.
      // Among them goes one story, a piece at a time: whose the photograph was on the wall of the gym. The last of them all is the man who smiles in it.
      { id: 'le-difesa1', act: 'leggenda', kind: 'defence', city: 'Parigi', at: [48.86, 2.35], name: 'Il cigno di carta', lv: 11, field: [['origami', 11]], rounds: 5, purse: 12000, arena: 'teatro', song: 'teatro', text: 'Origami ti spedisce un cigno di carta, con una data sotto l’ala. È il primo che viene a prendersi la cintura. I giornali chiedono: ma tu, chi sei?',
        ada: 'Lo sai già: fai partire lui. Se tiri a vuoto ti punisce. A chi chiede da dove vieni, rispondi con il jab.' },
      { id: 'le-campana', act: 'leggenda', kind: 'legend', city: 'Buenos Aires', at: [-34.6, -58.38], name: 'Il primo rintocco', lv: 11, foe: 'campana', arena: 'resto', song: 'resto', text: 'Traverso ha sentito il gong della tua palestra al telefono, e l’ha riconosciuto: lo fuse lui, da ragazzo, per un pugile che si imbarcava.',
        ada: 'Parte insieme al gong, e tra un colpo e l’altro lascia sempre la stessa pausa: devi vivere lì dentro. Il nostro, di gong? C’è sempre stato. Chi si ricorda.' },
      { id: 'le-difesa2', act: 'leggenda', kind: 'defence', city: 'Marrakech', at: [31.63, -8.0], name: 'Una notte in affitto', lv: 11.1, field: [['falco', 11.1]], rounds: 5, purse: 14000, arena: 'medio', song: 'medio', text: 'Il Falco ha affittato la notte, stelle comprese. In prima pagina c’è la palestra di Ada: sotto la tua foto, il segno di una cornice più vecchia.',
        ada: 'Aspetta un errore solo, e tu non glielo dare. Quel segno sul muro? Umidità. E niente domande mentre ti fascio le mani.' },
      { id: 'le-baleniere', act: 'leggenda', kind: 'legend', city: 'Nuuk', at: [64.18, -51.72], name: 'Quattro ore di sole', lv: 11.1, foe: 'baleniere', arena: 'europa', song: 'europa', text: 'A Nuuk è già notte. Nordlund saluta Ada prima di te: trent’anni fa, dice, era in questa sala, all’angolo di uno che sorrideva sempre.',
        ada: 'Non farti addormentare: muoviti sempre, e mai due volte uguale. Mi avrà presa per un’altra. Però sì, anche quella volta faceva un gran freddo.' },
      { id: 'le-difesa3', act: 'leggenda', kind: 'defence', city: 'Genova', at: [44.41, 8.93], name: 'Fuori misura', lv: 11.2, field: [['vulcano', 11.2]], rounds: 5, purse: 16000, arena: 'porto', song: 'porto', text: 'Vulcano è venuto in nave: in aereo, dice, non si dorme. Un vecchio marinaio guarda il manifesto: un campione, da voi, c’è già stato.',
        ada: 'Due colpi e fuori, che se no si scalda. I marinai raccontano un sacco di storie. Qualcuna è vera.' },
      { id: 'le-monsone', act: 'leggenda', kind: 'legend', city: 'Calcutta', at: [22.57, 88.36], name: 'Filo di vetro', lv: 11.2, foe: 'aquilone', arena: 'asia', song: 'asia', text: 'Sanyal fa volare un aquilone con una fotografia incollata sopra: un pugile che sorride, e dietro il mare di Porto Cenere. Il nome non lo sa.',
        ada: 'Da lontano non è pericoloso: lo è quando scende. Aspettalo a terra e colpiscilo mentre risale. E quella foto, se vinci, portala a me.' },
      { id: 'le-difesa4', act: 'leggenda', kind: 'defence', city: 'Zurigo', at: [47.37, 8.54], name: 'Ricorso in tre copie', lv: 11.3, field: [['notaio', 11.3]], rounds: 5, purse: 18000, arena: 'europa', song: 'europa', text: 'Il Notaio contesta la vecchia sconfitta, in tre copie. Tra le carte ha trovato un nome: l’uomo che appese il primo gong di Porto Cenere.',
        ada: 'Non fare mai la stessa cosa tre volte, che lui se la scrive. E quel nome lascialo dov’è. Te ne parlo io, quando è ora.' },
      { id: 'le-difesa5', act: 'leggenda', kind: 'defence', city: 'Dakar', at: [14.69, -17.45], name: 'Mezzogiorno', lv: 11.4, field: [['eclissi', 11.4]], rounds: 5, purse: 19000, arena: 'resto', song: 'resto', text: 'Eclissi ha guardato cadere tutti gli altri, e si è messo in fila con calma. In sala stampa chiedono ad Ada della foto. Lei si alza ed esce.',
        ada: 'Cambia distanza, spesso, e non fermarti mai davanti a lui. Dopo questo incontro ti devo una storia.' },
      { id: 'le-ultimo', act: 'leggenda', kind: 'title', city: 'Porto Cenere', at: PORTO, name: 'L’ultimo gong', lv: TOP, foe: 'ritratto', arena: 'arsenale', song: 'arsenale', prize: 't_leggenda', belt: 'Leggenda', text: 'Ada ha riappeso la vecchia foto, accanto alla tua. L’uomo che ci sorride dentro è tornato, e per una notte hanno riaperto il vecchio Arsenale.',
        ada: 'Telmo Irigaray. Settantuno incontri, e all’angolo c’ero io. Smise da imbattuto, e non gliel’ho mai perdonata. Stasera sto con te. Fagli vedere.' },
    ],
  },
];
/** The seven zones of the tour; the world title comes after them. */
export const TOUR = ZONES.filter((z) => z.id !== 'mondo');
export const STOPS = ZONES.flatMap((z) => z.stops.map((s) => Object.assign(s, { zone: z.id })));
/** The act of the legend, in the order in which it is fought: the first stop comes after the champion of champions, every other one after the one before it. */
export const ACT = STOPS.filter((p) => p.act); ACT.forEach((p, i) => { p.need ||= [i ? ACT[i - 1].id : 'mo-massimi']; });
export const zone = (id) => ZONES.find((z) => z.id === id);
/** The zone he has to be in to fight there: for the last one it is home. */
export const baseOf = (p) => (p.zone === 'mondo' ? 'italia' : p.zone);
export const stop = (id) => STOPS.find((s) => s.id === id);

// ---- what is open ---------------------------------------------------------------------------
/** Has this been won? token: a boxer of the home circuits, or a stop. */
export const met = (s, token) => s.beaten.includes(token) || s.won.includes(token);
export const zoneOpen = (s, z) => z.need.every((n) => met(s, n));
const holds = (p, id) => p.foe === id || (p.field || []).some((x) => x[0] === id);
/** Beaten: at home, at his stop, or in a tournament that was won with him in it. Whoever is beaten can be met again whenever one likes. */
export const beat = (s, id) => s.beaten.includes(id) || STOPS.some((p) => s.won.includes(p.id) && holds(p, id));
/** Seen: beaten, next in line at home, or waiting at a stop that is open. Before that he is a shadow without a name. */
export const seen = (s, id) => beat(s, id) || FOES.findIndex((f) => f.id === id) === s.beaten.length || STOPS.some((p) => stopOpen(s, p) && holds(p, id));
export const stopOpen = (s, p) => zoneOpen(s, zone(p.zone)) && (p.id === 'it-title' ? s.beaten.length >= FOES.length - 1 : (p.need || []).every((n) => met(s, n)));
/** Won, or for the circuits at home all of it done. */
export const stopWon = (s, p) => (p.id === 'it-title' ? s.beaten.includes('santoro') : p.id === 'it-bout' ? s.beaten.length >= FOES.length - 1 : s.won.includes(p.id));
/** What is still missing: the first token of `need` not won yet, or ''. */
export const missing = (s, p) => {
  const z = p.stops ? p : zone(p.zone); for (const n of z.need) if (!met(s, n)) return n;
  if (p.stops) return ''; if (p.id === 'it-title') return s.beaten.length >= FOES.length - 1 ? '' : 'fulmine';
  return (p.need || []).find((n) => !met(s, n)) || '';
};
export const titles = (s) => TOUR.filter((z) => stopWon(s, z.stops.find((p) => p.kind === 'title'))).map((z) => z.id);
/** How much of a zone is done, out of the four things that every zone has to win: the first fight, the tournament, the title, the dare. */
export const doneOf = (s, z) => z.stops.filter((p) => p.kind !== 'gym' && p.kind !== 'rival' && stopWon(s, p)).length;
/** The challengers of a zone: [beaten, all]. In the last zone: the champions of the weights, all five. */
export const extras = (s, z) => { const l = z.stops.filter((p) => (z.id === 'mondo' ? p.id !== 'mo-title' && p.kind !== 'cup' && !p.act : p.kind === 'rival')); return [l.filter((p) => stopWon(s, p)).length, l.length]; };
/** The act of the legend: [won, all]. With a kind, only those stops: how many times the title has been defended. */
export const actOf = (s, kind = '') => { const l = ACT.filter((p) => !kind || p.kind === kind); return [l.filter((p) => stopWon(s, p)).length, l.length]; };

/** The next thing worth doing: in the zone where he is, or else the easiest one that is open. Dares are nobody's duty; challengers are
 *  nobody's duty either, but they are fights like the others, and whoever follows the road meets them all. The act of the legend, once it is open, comes before everything: it is one story, and nobody's fight goes in between.
 *  Only what he has left half way comes before that, wherever he is: a tournament, also one that he had won before, or a dare of more fights. It is one evening, and whoever fights at another stop has given it up. at: a zone, for the map, which asks what is next over there.
 *  { foe, stop }: stop is null for the opponents of the home circuits. */
export function ahead(s, at = '') {
  const list = [], z = at || s.at, half = (p) => s.cup?.step > 0 && p?.id === s.cup.id && (!at || p.zone === at); if (s.beaten.length < FOES.length) list.push({ foe: FOES[s.beaten.length], stop: null, lv: s.beaten.length, zone: 'italia' });
  for (const p of STOPS) if (half(p) || (p.lv !== undefined && p.kind !== 'dare' && !s.won.includes(p.id) && stopOpen(s, p))) list.push({ foe: foe(p.field ? p.field[s.cup?.id === p.id ? s.cup.step : 0][0] : p.foe), stop: p, lv: p.lv, zone: p.zone });
  list.sort((a, b) => half(b.stop) - half(a.stop) || !!b.stop?.act - !!a.stop?.act || (b.zone === z) - (a.zone === z) || a.lv - b.lv); return list[0] || null;
}

/** Keeps from an unknown list only what could really have been won, in an order that makes sense. */
export function sane(raw, beaten) {
  const s = { beaten, won: [] }, list = STOPS.filter((p) => p.lv !== undefined && raw.includes(p.id));
  for (let more = true; more;) { more = false; for (const p of list) if (!s.won.includes(p.id) && stopOpen(s, p)) { s.won.push(p.id); more = true; } }
  return s.won;
}

// ---- how strong they are -------------------------------------------------------------------------
/** Is the gym where he trains now one of those that are known for this exercise? */
export const suits = (s, kind) => zone(s.at).stops.find((p) => p.kind === 'gym').boost.includes(kind);
/** What a career normally has behind it when it gets to this level: points of training, all four qualities together. */
export const trained = (lv) => Math.min(38, 2.3 * lv + 1.5 * Math.max(0, lv - 3));
/** Word gets around: abroad they prepare for whoever is coming. The level of a career, from what it has won: two sessions for
 *  each opponent at home, one for each stop, every one a little less useful than the one before. */
export function stage(s) {
  const n = 2 * s.beaten.length + s.won.filter((id) => stop(id).kind !== 'dare').length, pts = 88.9 * (1 - Math.exp(-0.0129 * n));
  return Math.min(TOP, pts <= 6.9 ? pts / 2.3 : (pts + 4.5) / 3.8);
}
/** How hard a stop is for this career: never less than its own level. Whichever zone he goes to first, it is a fight. */
export const levelOf = (s, p) => Math.max(p.lv, stage(s));
const arm = (lv) => 1 + (trained(lv) / 4) * 0.07 + 0.012 * lv, body = (lv) => 100 + (trained(lv) / 4) * 7 + 1.6 * lv; // training, and the gear that money buys meanwhile
const HOME = { mistral: 'eu-bout', notaio: 'eu-title', fegato: 'me-bout', vulcano: 'me-title', catena: 'us-bout', grattacielo: 'us-title', miraggio: 'md-bout', falco: 'md-title', vespa: 'as-bout', origami: 'as-title', bolero: 're-bout', eclissi: 're-title', nessuno: 'mo-title' };
/** The level a boxer has been made for: his place in the circuits at home, the stop where he waits, or what his own data say. */
export const own = (f) => { const i = FOES.findIndex((x) => x.id === f.id); return i >= 0 ? i : f.lv ?? stop(HOME[f.id]).lv; };
/** The same boxer after some more fights: as hard at level `lv` as he was at his own. */
export function leveled(f, lv) {
  const was = own(f); if (lv === undefined || Math.abs(lv - was) < 0.01) return f;
  const h = arm(lv) / arm(was), p = body(lv) / body(was), d = lv - was;
  return { ...f, hp: Math.round(f.hp * h * (1 + 0.012 * d)), power: Math.round(f.power * p * 1000) / 1000, stamina: Math.round(f.stamina + 4 * d), chin: Math.round(f.chin * (1 + 0.02 * d) * 100) / 100, speed: Math.round((f.speed + 0.012 * d) * 100) / 100, tell: Math.round(Math.max(390, f.tell * (1 - 0.035 * d))) };
}

/** Everything a fight at this stop needs. step: which of the fights of a tournament; lv: how hard, see levelOf. */
export function card(p, step = 0, lv = p.lv) {
  const z = zone(p.zone), base = foe(p.field ? p.field[step][0] : p.foe), f = leveled(base, (p.field ? p.field[step][1] : p.lv) + lv - p.lv);
  return { foe: f, stop: p, step, of: p.field ? p.field.length : 1, rule: p.rule || null, rounds: p.rounds || base.rounds, time: p.time || 60, arena: p.arena || z.arena, song: p.song || z.song, heal: p.heal ?? 0.5 };
}
/** Where a boxer is at home: the ring and the music of the place where the career meets him, or those of the belt of his zone when no stop is his. */
export function homeOf(f) { const c = CIRCUITS[f.circuit]; if (c) return { arena: c.arena, song: c.id }; const z = zone(f.zone), k = card(STOPS.find((p) => p.foe === f.id && p.kind !== 'dare') || z.stops.find((p) => p.kind === 'title')); return { arena: k.arena, song: k.song }; }
/** Money for a stop: a tournament has its own, elsewhere it is the opponent's. */
export const purseOf = (p) => p.purse || foe(p.foe).purse;
/** How much of it this fight is worth: two fifths go to those before the last one. semi: less, for the cup that nobody has to win. Its first fight, won again and again by somebody who then loses the final on purpose, would pay a minute more than any fight that is won. */
export const shareOf = ({ stop: p, step, of }) => { const semi = p.semi ?? 0.4; return of === 1 ? 1 : step >= of - 1 ? 1 - semi : semi / (of - 1); };

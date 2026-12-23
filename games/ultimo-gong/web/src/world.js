// The world tour: zones, what each one offers, what opens what. Pure rules and data, no graphics: worldmap.js draws it.
// Every zone has five kinds of stop: gym (a place to train), bout (its first opponent; at home the nine of the three
// circuits), cup (a knock-out tournament, two fights in a row), title (its champion) and dare (a fight with a rule of its own).
// `need` lists what must have been won before: ids of boxers of the home circuits, or of stops.
// `lv` is how hard a stop is, on the scale of the nine opponents at home: 0 the first, 8 the last.
// Cities are real; gyms, halls, tournaments and people are invented.
import { FOES, foe } from './roster.js';

export const KIND = ['gym', 'bout', 'cup', 'title', 'dare'];
export const BOOST = 1.3; // how much more a session gives in the exercises a gym is known for
const PORTO = [44.05, 9.75];

export const ZONES = [
  {
    id: 'italia', name: 'Italia', view: [41.9, 12.6, 13.5], need: [], champ: 'Campione italiano', arena: 'teatro', song: 'teatro', gym: 'casa',
    say: 'Qui ti conoscono tutti. È il posto peggiore dove perdere, e il migliore dove cominciare.',
    stops: [
      { id: 'it-gym', kind: 'gym', city: 'Porto Cenere', at: PORTO, name: 'Ultimo Gong', boost: [], text: 'Casa tua. Il tetto perde, il caffè è buono e Ada non chiude mai.' },
      { id: 'it-bout', kind: 'bout', city: 'Porto Cenere', at: PORTO, name: 'I tre circuiti', text: 'Porto Vecchio, Mercato Coperto, Teatro Imperiale. Nove nomi, uno dopo l’altro.' },
      { id: 'it-dare', kind: 'dare', city: 'Torino', at: [45.07, 7.69], name: 'Novanta secondi', need: ['gru'], lv: 3.2, field: [['bullone', 7]], rounds: 1, time: 90, arena: 'mercato', song: 'mercato', purse: 700, prize: 'b_novanta',
        rule: { k: 'blitz' }, text: 'Una fiera di paese, un cronometro grande come una ruota. Mettilo giù prima che si fermi.', ada: 'Novanta secondi sono pochi per lui e tanti per te. Aspetta il suo gancio, poi non smettere più.' },
      { id: 'it-cup', kind: 'cup', city: 'Napoli', at: [40.85, 14.27], name: 'Coppa dei Moli', need: ['tamburo'], lv: 4.6, field: [['metronomo', 4.4], ['volpe', 4.7]], side: 'gru', rounds: 3, arena: 'porto', song: 'porto', purse: 1800, text: 'La disputano i facchini di tutti i porti. In palio, una coppa e un anno di vanterie.' },
      { id: 'it-title', kind: 'title', city: 'Porto Cenere', at: PORTO, name: 'Titolo italiano', foe: 'santoro', text: 'Achille Santoro lo tiene da undici anni. Il Teatro Imperiale è già esaurito.' },
    ],
  },
  {
    id: 'europa', name: 'Europa', view: [46.5, 2.5, 22], need: ['gru'], champ: 'Campione d’Europa', arena: 'europa', song: 'europa', gym: 'europa',
    say: 'Mattoni rossi, treni in ritardo e gente che boxa in punta di piedi. Copia tutto quello che ti serve.',
    stops: [
      { id: 'eu-gym', kind: 'gym', city: 'Marsiglia', at: [43.3, 5.37], name: 'Salle Tramontane', boost: ['mitts', 'block'], text: 'Un vecchio velificio sul porto. Qui si studia: colpitori e difesa, finché non viene bene.' },
      { id: 'eu-bout', kind: 'bout', city: 'Marsiglia', at: [43.3, 5.37], name: 'Vento di porto', lv: 3.2, foe: 'mistral', text: 'Il primo che incontri appena passi il confine. Se riesci a trovarlo.' },
      { id: 'eu-dare', kind: 'dare', city: 'Lisbona', at: [38.72, -9.14], name: 'Solo al corpo', need: ['eu-bout'], lv: 3.7, field: [['gru', 3.7]], rounds: 3, purse: 1100, prize: 't_costole',
        rule: { k: 'body' }, text: 'Scommessa di marinai: contano soltanto i colpi al corpo. Alla testa puoi tirare, ma non fa niente.', ada: 'È altissimo: le sue costole sono all’altezza dei tuoi occhi. Entra sotto i ganci e lavora lì.' },
      { id: 'eu-cup', kind: 'cup', city: 'Berlino', at: [52.52, 13.4], name: 'Torneo delle Arcate', need: ['eu-bout'], lv: 4, field: [['gru', 3.9], ['mistral', 4.3]], side: 'metronomo', rounds: 3, purse: 2000, text: 'Sotto i binari della sopraelevata. Quando passa il treno non si sente il gong: guarda la luce.' },
      { id: 'eu-title', kind: 'title', city: 'Londra', at: [51.5, -0.12], name: 'Titolo europeo', need: ['eu-cup'], lv: 4.7, foe: 'notaio', text: 'Il campione legge il regolamento ad alta voce prima di ogni incontro. Tutto.' },
    ],
  },
  {
    id: 'messico', name: 'Messico', view: [23.8, -103.6, 23], need: ['eu-title'], champ: 'Campione del Messico', arena: 'messico', song: 'messico', gym: 'messico',
    say: 'Qui il pubblico non fischia chi perde. Fischia chi scappa.',
    stops: [
      { id: 'me-gym', kind: 'gym', city: 'Guadalajara', at: [20.67, -103.35], name: 'Gimnasio Nueve Vidas', boost: ['bag', 'rope'], text: 'Un cortile, sei sacchi, nessun tetto. L’aria è sottile: sacco e corda valgono il doppio della fatica.' },
      { id: 'me-bout', kind: 'bout', city: 'Guadalajara', at: [20.67, -103.35], name: 'Sabato in piazza', lv: 5, foe: 'fegato', text: 'Si combatte dopo la messa e prima di cena. Lui ha già acceso la griglia.' },
      { id: 'me-dare', kind: 'dare', city: 'Tijuana', at: [32.5, -117.0], name: 'Senza guardia', need: ['me-bout'], lv: 5.4, foe: 'fegato', rounds: 3, purse: 2200, prize: 'g_petto',
        rule: { k: 'bare' }, text: 'Usanza di frontiera: niente guardia, per nessuno dei due. Si schiva o si incassa.', ada: 'La guardia oggi non c’è. Hai le gambe e due schivate: ti bastano, se guardi i guantoni.' },
      { id: 'me-cup', kind: 'cup', city: 'Oaxaca', at: [17.06, -96.72], name: 'Torneo delle Nove Piazze', need: ['me-bout'], lv: 5.6, field: [['notaio', 5.3], ['fegato', 5.8]], side: 'mistral', rounds: 3, purse: 3000, text: 'Ogni piazza manda un pugile e una banda di ottoni. Vince chi resta in piedi, o chi suona più forte.' },
      { id: 'me-title', kind: 'title', city: 'Città del Messico', at: [19.43, -99.13], name: 'Titolo messicano', need: ['me-cup'], lv: 6.2, foe: 'vulcano', text: 'Tra le bancarelle e la chiesa, con mezza città alle finestre.' },
    ],
  },
  {
    id: 'usa', name: 'Stati Uniti', view: [38, -88, 26], need: ['eu-title'], champ: 'Campione degli Stati Uniti', arena: 'usa', song: 'usa', gym: 'usa',
    say: 'Luci, coriandoli, schermi grandi come case. Non guardare in alto: guarda le sue mani.',
    stops: [
      { id: 'us-gym', kind: 'gym', city: 'Detroit', at: [42.33, -83.05], name: 'Night Shift Gym', boost: ['ball', 'mitts'], text: 'Aperta solo di notte, quando staccano le fabbriche. Mani veloci: pera e colpitori.' },
      { id: 'us-bout', kind: 'bout', city: 'Detroit', at: [42.33, -83.05], name: 'Ultimo turno', lv: 5.6, foe: 'catena', text: 'La fabbrica è chiusa, ma lui timbra lo stesso.' },
      { id: 'us-dare', kind: 'dare', city: 'New Orleans', at: [29.95, -90.07], name: 'Intoccabile', need: ['us-bout'], lv: 5.9, foe: 'catena', rounds: 2, purse: 2600, prize: 't_intatto',
        rule: { k: 'clean', max: 18 }, text: 'Il pubblico conta ad alta voce ogni colpo che prendi. Al diciannovesimo è finita.', ada: 'Non devi picchiare di più: devi esserci di meno. Schiva, uno-due, e via.' },
      { id: 'us-cup', kind: 'cup', city: 'Chicago', at: [41.88, -87.63], name: 'Guanti del Lago', need: ['us-bout'], lv: 6.1, field: [['mistral', 5.9], ['catena', 6.3]], side: 'notaio', rounds: 3, purse: 3400, text: 'Il torneo dei dilettanti che nessun professionista ha mai avuto il coraggio di rifiutare.' },
      { id: 'us-title', kind: 'title', city: 'New York', at: [40.71, -74.0], name: 'Titolo americano', need: ['us-cup'], lv: 6.8, foe: 'grattacielo', text: 'Ventimila posti, un cubo di schermi sul ring. Lui quasi ci batte la testa.' },
    ],
  },
  {
    id: 'medio', name: 'Medio Oriente', view: [29.5, 45, 22], need: ['me-title'], champ: 'Campione del Medio Oriente', arena: 'medio', song: 'medio', gym: 'medio',
    say: 'Di giorno non si boxa: fa caldo. Di notte, invece, ti vedono fino all’altra riva.',
    stops: [
      { id: 'md-gym', kind: 'gym', city: 'Amman', at: [31.95, 35.93], name: 'Sala delle Sette Colline', boost: ['feet', 'dodge'], text: 'Trecento gradini per arrivarci. Quando sei su, le gambe hanno già imparato metà della lezione.' },
      { id: 'md-bout', kind: 'bout', city: 'Amman', at: [31.95, 35.93], name: 'Nessuna ombra', lv: 7, foe: 'miraggio', text: 'Dicono che non esista. Però ha ventisette vittorie.' },
      { id: 'md-dare', kind: 'dare', city: 'Wadi Rum', at: [28.4, 36.6], name: 'A luci spente', need: ['md-bout'], lv: 7.2, foe: 'miraggio', rounds: 3, purse: 3400, prize: 'g_stelle',
        rule: { k: 'dark' }, text: 'Il generatore si ferma, le stelle no. Del tuo avversario vedi solo i guantoni che si accendono.', ada: 'Non cercarlo con gli occhi. Aspetta la luce sul guantone: quella non mente.' },
      { id: 'md-cup', kind: 'cup', city: 'Beirut', at: [33.89, 35.5], name: 'Coppa dei Cedri', need: ['md-bout'], lv: 7.4, field: [['fegato', 7.1], ['miraggio', 7.6]], side: 'vulcano', rounds: 3, purse: 4400, text: 'Si combatte sul lungomare. Il trofeo è di legno, e profuma ancora.' },
      { id: 'md-title', kind: 'title', city: 'Dubai', at: [25.2, 55.27], name: 'Titolo del Golfo', need: ['md-cup'], lv: 7.8, foe: 'falco', text: 'Un ring fra le dune, le torri all’orizzonte, e uno che aspetta in alto.' },
    ],
  },
  {
    id: 'asia', name: 'Asia', view: [23, 120, 38], need: ['us-title'], champ: 'Campione d’Asia', arena: 'asia', song: 'asia', gym: 'asia',
    say: 'Si allenano prima dell’alba e si inchinano dopo ogni colpo. Il secondo è quello che ti frega.',
    stops: [
      { id: 'as-gym', kind: 'gym', city: 'Manila', at: [14.6, 120.98], name: 'Bahay Kamao', boost: ['dodge', 'block'], text: 'Vuol dire «casa dei pugni». Terzo piano senza ascensore, finestre senza vetri, riflessi obbligatori.' },
      { id: 'as-bout', kind: 'bout', city: 'Manila', at: [14.6, 120.98], name: 'Sciame', lv: 7.2, foe: 'vespa', text: 'È piccolo, è mancino, ed è già dall’altra parte.' },
      { id: 'as-dare', kind: 'dare', city: 'Hong Kong', at: [22.32, 114.17], name: 'Tre di fila', need: ['as-bout'], lv: 7.7, field: [['mistral', 6.4], ['fegato', 6.9], ['vespa', 7.4]], rounds: 1, time: 75, heal: 0.18, purse: 4200, prize: 'b_lanterne',
        rule: { k: 'chain' }, text: 'Tre avversari, una ripresa a testa, uno dopo l’altro. La vita che perdi non torna.', ada: 'Non vincerli tutti nel primo. Il primo ti serve solo per arrivare al terzo.' },
      { id: 'as-cup', kind: 'cup', city: 'Bangkok', at: [13.76, 100.5], name: 'Torneo delle Mille Lanterne', need: ['as-bout'], lv: 7.8, field: [['catena', 7.5], ['vespa', 8]], side: 'grattacielo', rounds: 3, purse: 4800, text: 'Una lanterna per ogni pugile che ci ha provato. Ne accendono una anche per te, per sicurezza.' },
      { id: 'as-title', kind: 'title', city: 'Tokyo', at: [35.68, 139.69], name: 'Titolo asiatico', need: ['as-cup'], lv: 8.3, foe: 'origami', text: 'Sul tetto di un grattacielo, tra le insegne. Quarantatré incontri, mai una piega fuori posto.' },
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
    ],
  },
  {
    id: 'mondo', name: 'Mondiale', view: [44, 9.75, 60], need: ['santoro', 'eu-title', 'me-title', 'us-title', 'md-title', 'as-title', 're-title'], champ: 'Campione del mondo', arena: 'mondo', song: 'mondo', gym: 'casa',
    say: 'Hai fatto il giro del mondo per tornare a casa. Adesso si suona sul serio.',
    stops: [{ id: 'mo-title', kind: 'title', city: 'Porto Cenere', at: PORTO, name: 'Titolo mondiale', lv: 10.4, foe: 'nessuno', prize: 'g_mondo', text: 'Lo Stadio della Lanterna, casa tua, sessantuno incontri e nessuno che si ricordi la sua faccia.' }],
  },
];
/** The seven zones of the tour; the world title comes after them. */
export const TOUR = ZONES.filter((z) => z.id !== 'mondo');
export const STOPS = ZONES.flatMap((z) => z.stops.map((s) => Object.assign(s, { zone: z.id })));
export const zone = (id) => ZONES.find((z) => z.id === id);
export const stop = (id) => STOPS.find((s) => s.id === id);

// ---- what is open ---------------------------------------------------------------------------
/** Has this been won? token: a boxer of the home circuits, or a stop. */
export const met = (s, token) => s.beaten.includes(token) || s.won.includes(token);
export const zoneOpen = (s, z) => z.need.every((n) => met(s, n));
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
/** How much of a zone is done, out of the four things that can be won there. */
export const doneOf = (s, z) => z.stops.filter((p) => p.kind !== 'gym' && stopWon(s, p)).length;

/** The next thing worth doing: in the zone where he is, or else the easiest one that is open. Dares are nobody's duty.
 *  { foe, stop }: stop is null for the opponents of the home circuits. */
export function ahead(s, at = s.at) {
  const list = []; if (s.beaten.length < FOES.length) list.push({ foe: FOES[s.beaten.length], stop: null, lv: s.beaten.length, zone: 'italia' });
  for (const p of STOPS) if (p.lv !== undefined && p.kind !== 'dare' && !s.won.includes(p.id) && stopOpen(s, p)) list.push({ foe: foe(p.field ? p.field[s.cup?.id === p.id ? s.cup.step : 0][0] : p.foe), stop: p, lv: p.lv, zone: p.zone });
  list.sort((a, b) => (b.zone === at) - (a.zone === at) || a.lv - b.lv); return list[0] || null;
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
  return pts <= 6.9 ? pts / 2.3 : (pts + 4.5) / 3.8;
}
/** How hard a stop is for this career: never less than its own level. Whichever zone he goes to first, it is a fight. */
export const levelOf = (s, p) => Math.max(p.lv, stage(s));
const arm = (lv) => 1 + (trained(lv) / 4) * 0.07 + 0.012 * lv, body = (lv) => 100 + (trained(lv) / 4) * 7 + 1.6 * lv; // training, and the gear that money buys meanwhile
const own = (f) => FOES.includes(f) ? FOES.indexOf(f) : stop({ mistral: 'eu-bout', notaio: 'eu-title', fegato: 'me-bout', vulcano: 'me-title', catena: 'us-bout', grattacielo: 'us-title', miraggio: 'md-bout', falco: 'md-title', vespa: 'as-bout', origami: 'as-title', bolero: 're-bout', eclissi: 're-title', nessuno: 'mo-title' }[f.id]).lv;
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
/** Money for a stop: a tournament has its own, elsewhere it is the opponent's. */
export const purseOf = (p) => p.purse || foe(p.foe).purse;

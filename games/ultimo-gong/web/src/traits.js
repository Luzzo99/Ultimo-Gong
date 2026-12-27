// What every boxer is besides his numbers: where he comes from, how he boxes, and how he thinks.
// cc: the country, as two letters; nation: its name. style: one of STYLES, what the card says about him.
// mind: his head, read by brain.js. Everything in it is optional, and a boxer without one thinks like they all did before.
//   start  how he begins: 'study' (a slow first half minute, watching: he learns sooner), 'rush' (the first seconds of every round
//          at full speed), 'slow' (he grows round after round)
//   hurt   what he does with a third of his health left: 'rage' (more punches, less guard), 'shell' (closes up and answers),
//          'flee' (goes away and round), 'cold' (nothing changes, and that is worth knowing)
//   lead   ahead on the cards: 'coast' (he manages) or 'press' (he wants to end it)
//   trail  behind on the cards near the end: 'gamble' (everything forward)
//   reads  what he learns of whoever is in front of him: 'side' (which way you dodge), 'guard' (where you keep your gloves),
//          'series' (how long your combinations are), 'step' (that you walk straight in)
//   ropes  what he throws when you have your back to them; kill: how he finishes somebody who is shaken
export const STYLES = ['stilista', 'incontrista', 'picchiatore', 'incalzatore', 'demolitore', 'velocista', 'illusionista', 'incassatore', 'completo'];
export const READS = ['side', 'guard', 'series', 'step'];

const t = (cc, nation, style, mind) => ({ cc, nation, style, mind });
export const TRAITS = {
  // at home
  bullone: t('IT', 'Italia', 'picchiatore', { start: 'slow', hurt: 'rage' }),
  metronomo: t('TN', 'Tunisia', 'stilista', { hurt: 'cold' }),
  gru: t('IT', 'Italia', 'picchiatore', { start: 'slow', hurt: 'shell', ropes: 'BL HR' }),
  volpe: t('IT', 'Italia', 'illusionista', { start: 'study', hurt: 'flee', lead: 'coast', reads: ['side'] }),
  tamburo: t('GH', 'Ghana', 'demolitore', { start: 'rush', hurt: 'rage', lead: 'press', reads: ['guard'], ropes: 'BL BR BL BR' }),
  cemento: t('HR', 'Croazia', 'incassatore', { start: 'slow', hurt: 'shell', reads: ['guard'] }),
  specchio: t('HU', 'Ungheria', 'incontrista', { start: 'study', hurt: 'cold', reads: ['series', 'side'] }),
  fulmine: t('AR', 'Argentina', 'velocista', { start: 'rush', hurt: 'flee', reads: ['step'] }),
  santoro: t('IT', 'Italia', 'completo', { start: 'study', hurt: 'cold', lead: 'press', trail: 'gamble', reads: ['side', 'guard'], kill: 'L R HL' }),
  // the zones abroad
  mistral: t('FR', 'Francia', 'stilista', { start: 'rush', hurt: 'flee', lead: 'coast', reads: ['step'] }),
  notaio: t('GB', 'Inghilterra', 'incontrista', { start: 'study', hurt: 'shell', lead: 'coast', reads: ['series', 'guard', 'side'] }),
  fegato: t('MX', 'Messico', 'demolitore', { start: 'rush', hurt: 'rage', lead: 'press', ropes: 'BL BR BL HR' }),
  vulcano: t('MX', 'Messico', 'picchiatore', { start: 'slow', hurt: 'rage', kill: 'UR UL' }),
  catena: t('US', 'Stati Uniti', 'incalzatore', { start: 'slow', hurt: 'cold', lead: 'press', ropes: 'L R BL BR' }),
  grattacielo: t('US', 'Stati Uniti', 'stilista', { start: 'study', hurt: 'flee', lead: 'coast', reads: ['step'] }),
  miraggio: t('JO', 'Giordania', 'illusionista', { start: 'study', hurt: 'flee', trail: 'gamble', reads: ['side', 'step'] }),
  falco: t('AE', 'Emirati Arabi', 'incontrista', { start: 'study', hurt: 'cold', lead: 'coast', trail: 'gamble', reads: ['step', 'series'], kill: 'R HL' }),
  vespa: t('PH', 'Filippine', 'velocista', { start: 'rush', hurt: 'flee', lead: 'press', reads: ['guard'] }),
  origami: t('JP', 'Giappone', 'incontrista', { start: 'study', hurt: 'cold', lead: 'press', reads: ['side', 'series'], kill: 'UL HR' }),
  bolero: t('CU', 'Cuba', 'stilista', { start: 'slow', hurt: 'flee', lead: 'coast', reads: ['side', 'step'] }),
  eclissi: t('NG', 'Nigeria', 'picchiatore', { start: 'slow', hurt: 'shell', lead: 'press', reads: ['guard'], ropes: 'BL BR HL HR', kill: 'HL HR UR' }),
  nessuno: t('GR', 'Grecia', 'completo', { start: 'study', hurt: 'cold', lead: 'press', trail: 'gamble', reads: ['side', 'guard', 'series', 'step'], kill: 'L R HL UR' }),
  // the challengers
  sampietrino: t('IT', 'Italia', 'demolitore', { start: 'rush', hurt: 'rage', ropes: 'BL BR HR' }),
  scirocco: t('IT', 'Italia', 'incalzatore', { start: 'slow', hurt: 'rage', lead: 'press', reads: ['step'] }),
  gondola: t('IT', 'Italia', 'stilista', { start: 'study', hurt: 'flee', lead: 'coast', reads: ['guard'] }),
  nebbia: t('IT', 'Italia', 'illusionista', { start: 'study', hurt: 'cold', reads: ['side', 'series'], kill: 'L R HL' }),
  trifoglio: t('IE', 'Irlanda', 'picchiatore', { start: 'rush', hurt: 'rage', trail: 'gamble' }),
  duende: t('ES', 'Spagna', 'stilista', { start: 'slow', hurt: 'flee', lead: 'coast', reads: ['side'] }),
  carbone: t('PL', 'Polonia', 'incassatore', { start: 'slow', hurt: 'shell', reads: ['guard'], ropes: 'BL BR HL HR' }),
  boreale: t('SE', 'Svezia', 'stilista', { start: 'study', hurt: 'cold', lead: 'coast', reads: ['step'] }),
  colibri: t('MX', 'Messico', 'velocista', { start: 'rush', hurt: 'flee', reads: ['series'] }),
  abuelo: t('MX', 'Messico', 'incontrista', { start: 'study', hurt: 'shell', lead: 'coast', reads: ['side', 'guard', 'series', 'step'] }),
  replay: t('US', 'Stati Uniti', 'velocista', { start: 'rush', hurt: 'rage', lead: 'coast', reads: ['series'] }),
  rodeo: t('US', 'Stati Uniti', 'picchiatore', { start: 'rush', hurt: 'rage', ropes: 'HL HR BL HR', kill: 'HL HR' }),
  jackpot: t('US', 'Stati Uniti', 'incontrista', { start: 'study', hurt: 'cold', lead: 'coast', trail: 'gamble', reads: ['guard'], kill: 'R HL R' }),
  bosforo: t('TR', 'Turchia', 'completo', { start: 'slow', hurt: 'shell', lead: 'press', reads: ['guard', 'step'], ropes: 'BL BR UL HR' }),
  incenso: t('OM', 'Oman', 'incontrista', { start: 'study', hurt: 'cold', lead: 'coast', reads: ['series', 'side'] }),
  neon: t('KR', 'Corea del Sud', 'velocista', { start: 'rush', hurt: 'flee', reads: ['guard'], kill: 'L R HL R' }),
  monsone: t('IN', 'India', 'incalzatore', { start: 'slow', hurt: 'rage', lead: 'press', reads: ['guard'] }),
  steppa: t('KZ', 'Kazakistan', 'incalzatore', { start: 'rush', hurt: 'cold', lead: 'press', reads: ['step', 'side'], ropes: 'BL BR HL R', kill: 'L R HL' }),
  giada: t('CN', 'Cina', 'incontrista', { start: 'study', hurt: 'cold', lead: 'coast', reads: ['series', 'guard'] }),
  altopiano: t('KE', 'Kenya', 'velocista', { start: 'slow', hurt: 'flee', lead: 'press', reads: ['step'] }),
  scogliera: t('NZ', 'Nuova Zelanda', 'incassatore', { start: 'slow', hurt: 'shell', lead: 'coast', reads: ['guard'], ropes: 'BL HR BL HR' }),
  respiro: t('TH', 'Thailandia', 'incontrista', { start: 'study', hurt: 'cold', lead: 'coast', reads: ['series', 'side', 'step'], kill: 'L R HL UR' }),
  orologiaio: t('GE', 'Georgia', 'stilista', { start: 'study', hurt: 'cold', lead: 'press', reads: ['step', 'guard'] }),
  diamante: t('ZA', 'Sudafrica', 'incalzatore', { start: 'rush', hurt: 'rage', lead: 'press', reads: ['side', 'step'], ropes: 'BL BR HL HR', kill: 'HL HR UR' }),
  silenzio: t('PT', 'Portogallo', 'illusionista', { start: 'study', hurt: 'cold', trail: 'gamble', reads: ['guard', 'series', 'side'], kill: 'R HL' }),
  baobab: t('CD', 'Congo', 'picchiatore', { start: 'slow', hurt: 'shell', lead: 'press', reads: ['step', 'guard', 'side'], ropes: 'BL BR UL HR', kill: 'R HL UR' }),
  // ten more rivals, and the four legends
  marionetta: t('CZ', 'Repubblica Ceca', 'illusionista', { start: 'study', hurt: 'flee', lead: 'coast', reads: ['guard', 'side'] }),
  talpa: t('MX', 'Messico', 'demolitore', { start: 'slow', hurt: 'rage', lead: 'press', reads: ['guard'], ropes: 'BL BR BL UR' }),
  ancora: t('MX', 'Messico', 'incassatore', { start: 'slow', hurt: 'cold', trail: 'gamble', ropes: 'UL UR', kill: 'UL UR*' }),
  murale: t('US', 'Stati Uniti', 'completo', { start: 'rush', hurt: 'cold', reads: ['guard', 'series'], ropes: 'BL HL BR HR' }),
  spazzaneve: t('US', 'Stati Uniti', 'incalzatore', { hurt: 'cold', lead: 'press', reads: ['step'], ropes: 'L R L R' }),
  gambetto: t('AM', 'Armenia', 'illusionista', { start: 'study', hurt: 'cold', trail: 'gamble', reads: ['side', 'step', 'series'], kill: '~L HR UL' }),
  nodo: t('IR', 'Iran', 'incalzatore', { start: 'rush', hurt: 'flee', lead: 'press', reads: ['series'], ropes: 'R L R L BR BL' }),
  arciere: t('MN', 'Mongolia', 'stilista', { start: 'study', hurt: 'flee', lead: 'coast', reads: ['step', 'side'], kill: 'R*' }),
  sarto: t('SN', 'Senegal', 'completo', { start: 'study', hurt: 'shell', reads: ['side', 'guard', 'series'], kill: 'L R UR' }),
  domino: t('PR', 'Porto Rico', 'demolitore', { start: 'slow', hurt: 'rage', trail: 'gamble', reads: ['guard', 'side'], ropes: 'BL BR HL BR HR', kill: 'BL HR UL' }),
  campana: t('AR', 'Argentina', 'picchiatore', { start: 'rush', hurt: 'cold', lead: 'press', reads: ['guard', 'step'], ropes: 'BR w300 HL w300 HR', kill: 'HL w200 HR*' }),
  baleniere: t('GL', 'Groenlandia', 'incassatore', { start: 'study', hurt: 'shell', trail: 'gamble', reads: ['step', 'series'], ropes: 'BL BR HR', kill: 'R UL HR' }),
  aquilone: t('IN', 'India', 'velocista', { start: 'study', hurt: 'flee', lead: 'coast', reads: ['step', 'guard', 'series'], kill: 'L R L R HL' }),
  ritratto: t('UY', 'Uruguay', 'completo', { start: 'study', hurt: 'cold', lead: 'coast', trail: 'gamble', reads: ['side', 'guard', 'series', 'step'], ropes: 'BL HR L R', kill: 'L R HL UR' }),
};

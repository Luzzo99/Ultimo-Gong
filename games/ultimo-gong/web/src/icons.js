// Line icons drawn for this game. Gestures are drawn from the thumb that makes them.
import { signsOf, TINT, WIDE } from './signs.js';

const svg = (body, box = 48) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
const flip = (body, on) => (on ? `<g transform="matrix(-1 0 0 1 48 0)">${body}</g>` : body);
const dot = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;

const SHIELD = '<path d="M24 12l9 3v8c0 6-4 10-9 12.500-5-2.500-9-6.500-9-12.500v-8z"/>';

/** The glass cut in two halves, the one of that hand lit, with what the thumb does in it. */
const half = (body, r) => svg(`<path d="M24 6v36" stroke-width="1.6" stroke-dasharray="3 3" opacity=".7"/><rect x="2" y="5" width="44" height="38" rx="5" stroke-width="2" opacity=".7"/>${flip(`<path d="M7 5h17v38H7a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5z" fill="currentColor" stroke="none" opacity=".26"/>${body}`, r)}`);
const IN_HALF = {
  tapH: `${dot(13, 24, 4)}<circle cx="13" cy="24" r="8.5"/>`, inH: `${dot(7.5, 24, 3.5)}<path d="M12 24h15M20.5 17l7.5 7-7.5 7"/>`, outH: `${dot(19, 24, 3.5)}<path d="M15 24H6M12 17.5 5.5 24l6.5 6.5"/>`,
  upH: `${dot(13, 36.5, 3.5)}<path d="M13 32V12M6.5 18.5l6.5-7 6.5 7"/>`, downH: `${dot(13, 11.5, 3.5)}<path d="M13 16v20M6.5 29.5l6.5 7 6.5-7"/>`,
  stillH: `${dot(13, 24, 5.5)}<circle cx="13" cy="24" r="9" opacity=".6"/>`, walkH: `${dot(13, 24, 3.8)}<path d="M13 15.5V10M9.8 12.5 13 9.3l3.2 3.2M13 32.5V38M9.8 35.5l3.2 3.2 3.2-3.2M8 20.5 4.7 24 8 27.5M18 20.5l3.3 3.5-3.3 3.5"/>`,
};
/** kind: on the half of a hand (side: L or R): tapH, inH (towards the middle), upH, downH, outH (away from it), stillH (a thumb that stays), walkH (that one drags); anywhere: hand (all that a hand can do), vee (down and up without
 *  lifting), charge (a guard kept until its ring has closed, then a punch); the buttons: guardB, lowB, dodgeB, slipB (the dodge and its side), backB, turnB (the same, backwards and round), deedB (the one that comes and goes). */
export function gesture(kind, side = 'L') {
  const r = side === 'R';
  if (IN_HALF[kind]) return half(IN_HALF[kind], r);
  if (kind === 'hand') return svg(flip(`${dot(14, 24, 5)}<path d="M14 15V5M8.5 10 14 4.5l5.5 5.5M14 33v10M8.5 38l5.5 5.5 5.5-5.5M24 24h18M35.5 17l7 7-7 7"/>`, r));
  if (kind === 'charge') return svg(`<circle cx="24" cy="24" r="21" stroke-width="3.5" pathLength="100" stroke-dasharray="86 14" transform="rotate(-90 24 24)"/><g transform="translate(4.8 4.8) scale(.8)">${SHIELD}</g>`);
  if (kind === 'lowB' || kind === 'guardB') return svg(`<circle cx="24" cy="24" r="20"/>${SHIELD}${kind === 'lowB' ? '<path d="M17 38h14" stroke-width="3"/>' : ''}`);
  if (kind === 'dodgeB' || kind === 'slipB') return svg(`<circle cx="24" cy="24" r="20"/>${flip('<path d="M15 16l8 8-8 8M25 16l8 8-8 8"/>', kind === 'slipB' && !r)}`);
  if (kind === 'backB' || kind === 'turnB') return svg(`<circle cx="24" cy="24" r="20"/>${kind === 'backB' ? '<path d="M16 15l8 8 8-8M16 25l8 8 8-8"/>' : '<path d="M34 34C35 20 26 14 14 18.5M19.5 13 13.5 18.5l7 4.5"/>'}`);
  if (kind === 'deedB') return svg(`<circle cx="24" cy="24" r="20"/><path d="M24 12l3.600 8 8.800 1-6.600 6 1.900 8.800L24 31.300l-7.700 4.500 1.900-8.800-6.600-6 8.800-1z"/>`);
  return svg(`${dot(9, 9)}<path d="M12 16 21 38 38 9M27 13l11-5 4 11"/>`); // vee
}
/** What the button that comes and goes would do, in a circle of 100: one drawing for each special move and series, one for the signature punch, one for the finishing moves. */
const DEEDS = {
  risacca: 'M27 63C24 38 46 24 62 36c10 8 7 24-5 25-9 1-13-9-6-14M36 66c12 9 29 8 38-3', stoccata: 'M22 50h50M57 34l17 16-17 16M22 38v24', mannaia: 'M28 38c10-14 31-16 38 2l2 24M54 52l14 17 11-19', cardine: 'M34 26v48M34 66c22 0 34-13 35-32M57 43l12-12 10 14',
  forbice: 'M26 30l46 36M26 68l46-36M22 24a7 7 0 1 0 8 10M22 74a7 7 0 1 1 8-10', rimbalzo: 'M70 30v40M66 50C46 50 34 44 26 32M26 32v16M26 32l15 3M58 62c-8 6-18 9-30 8', chiavistello: 'M30 34h16v12h12V34h12M50 78V54M38 64l12-12 12 12', banderuola: 'M50 20v58M36 78h28M50 30h22l-8 9 8 9H50M50 39H28',
  chiodi: 'M26 32h30M56 25v14M56 32l18 0M26 50h22M48 43v14M48 50h26M26 68h30M56 61v14M56 68h18', zavorra: 'M36 26v18M28 44h16l5 18H23zM64 26v24M56 50h16l5 20H51z', maroso: 'M20 66c2-26 20-42 40-36 14 4 20 18 12 28-6 8-18 6-20-2-1-6 3-10 8-9M20 78c10-7 18 5 30 0s18-5 30 0',
  baionetta: 'M18 50h48M66 40l18 10-18 10zM30 40v20M22 36v28', maglio: 'M32 24h36v20H32zM50 44v22M34 78h32M40 66h20', portone: 'M30 24v54M30 24l34 10v36L30 78M54 52h.1M72 36c6 8 6 20 0 28', girandola: 'M50 50c-2-16 8-26 20-24 2 12-6 22-20 24c16-2 26 8 24 20-12 2-22-6-24-20c2 16-8 26-20 24-2-12 6-22 20-24c-16 2-26-8-24-20 12-2 22 6 24 20',
  grandine: 'M31 28l-6 16M47 25l-7 20M63 28l-6 16M40 56l-6 16M57 54l-8 23M73 47l-6 17', argano: 'M50 74V30M34 46l16-18 16 18M30 62c0 9 8 14 20 14s20-5 20-14', sign: 'M50 24l7.500 17 18.500 2-14 12.500 4 18.500-16-9.500L34 74l4-18.500L24 43l18.500-2z', finish: 'M50 27a22 22 0 1 0 .1 0M50 41a8 8 0 1 0 .1 0M20 30l-6-5M80 30l6-5M50 15V9',
};
export const deedSign = (w) => `<path d="${DEEDS[w.k === 'move' ? w.id : w.k] || DEEDS.sign}"/>`;
/** The sign that a special move leaves in the ring (see Fx.sign), small, in its colour, for the side of its name: a lance, a blade that lies flat, a jet, a ring round the trunk; of a series all its blows, one after the other. */
const WAY = {
  straight: '<path d="M1 24 32 20.500 47 24 32 27.500z" fill="currentColor" stroke="none"/><path d="M7 15h19M13 33h17" fill="none" stroke="currentColor" stroke-width="1.800" opacity=".6"/>', hook: '<path d="M1 31C7 12.500 41 12.500 47 31 37 21.500 11 21.500 1 31z" fill="currentColor" stroke="none"/><path d="M11 33c8-4 18-4 26 0" fill="none" stroke="currentColor" stroke-width="1.800" opacity=".6"/>',
  upper: '<path d="M24 1C28.500 14 28.500 32 24 47 19.500 32 19.500 14 24 1z" fill="currentColor" stroke="none"/><path d="M13.500 13c-2 10-1 19 3 28M34.500 13c2 10 1 19-3 28" fill="none" stroke="currentColor" stroke-width="1.800" opacity=".6"/>', body: '<path d="M16 33.500C7.500 32 2.500 28.500 2.500 24.500c0-5.500 9.500-9.500 21.500-9.500s21.500 4 21.500 9.500c0 4-5 7.500-13.500 9" fill="none" stroke="currentColor" stroke-width="4"/><path d="M14 26c1-3 5-4.500 10-4.500S33 23 34 26" fill="none" stroke="currentColor" stroke-width="1.800" opacity=".6"/>',
};
export function moveSign(id) {
  const l = signsOf(id), most = l.length > 1 ? WIDE.last : l[0].k; let x = 0; const body = l.map((q) => { const m = q.k / most, g = `<g transform="translate(${x} ${24 - 24 * m}) scale(${m})" color="${TINT[q.fx]}">${WAY[q.way]}</g>`; x += 48 * m + 2; return g; }).join(''), w = x - 2;
  return `<svg class="sg" viewBox="0 0 ${w} 48" style="width:${+(w / 44).toFixed(2)}em;height:1.09em" aria-hidden="true">${body}</svg>`;
}
/** The gesture of a punch on the glass: [kind, side], for gesture(). The half is the hand, whichever is in front. */
export const drawn = (type, side) => [{ straight: 'tapH', hook: 'inH', upper: 'upH', body: 'downH' }[type], side];

/** A goal: full when it has been reached. */
export const star = (on) => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.600l2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.600l-5.900 3.200 1.200-6.600L2.500 9.600l6.600-.900z"/></svg>`;
export const icon = (n) => svg({
  back: '<path d="M30 10 16 24l14 14"/>', pause: '<path d="M17 11v26M31 11v26" stroke-width="5"/>', close: '<path d="M12 12l24 24M36 12 12 36"/>', gear: '<path d="M8 15h32M8 33h32"/><circle cx="30" cy="15" r="5" fill="#120d0b"/><circle cx="18" cy="33" r="5" fill="#120d0b"/>',
  cam: '<path d="M5 14h24v20H5zM29 21l14-7v20l-14-7"/><circle cx="17" cy="24" r="4.5"/>',
  pad: '<path d="M14 13h20c6 0 9 5 10 12l1 8c1 5-5 7-8 3l-4-6H15l-4 6c-3 4-9 2-8-3l1-8c1-7 4-12 10-12z"/><path d="M12 22h8M16 18v8M31 24h.1M36 20h.1" stroke-width="4"/>',
  bag: '<path d="M24 4v6M17 10h14v30a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4zM17 17h14M17 36h14"/>', mitts: '<path d="M14 40V20a8 8 0 0 1 16 0v3l4-3a4 4 0 0 1 5 6l-9 10v4zM14 34h16"/><circle cx="22" cy="24" r="3.5"/>',
  rope: '<path d="M10 40c-6-18-2-34 14-34s20 16 14 34"/><path d="M10 34v10M38 34v10" stroke-width="5"/>', dodge: '<circle cx="30" cy="14" r="6"/><path d="M27 21c-6 5-8 12-7 21M8 12h10M6 20h9M8 28h7"/>',
  fast: '<path d="M24 4v11M24 33v11M14 4h20M14 44h20"/><circle cx="24" cy="24" r="9"/><path d="M5 18h6M3 24h8M5 30h6M37 18h6M37 24h8M37 30h6"/>', spar: '<path d="M19 12a7 7 0 0 0-12 5v7l4 7h8l3-6v-8zM29 12a7 7 0 0 1 12 5v7l-4 7h-8l-3-6v-8zM11 36h8M29 36h8"/>',
  run: '<circle cx="30" cy="8" r="4.5"/><path d="M15 18l8-4 7 4-5 10 7 5v10M25 28l-5 7H9M30 18l4 5h6"/>', circuit: '<path d="M38 15a17 17 0 1 0 3 9M38 6v9h-9"/><path d="M26 14l-7 11h10l-7 10"/>',
  ball: '<path d="M8 8h32M24 8v5M24 13c-2 6-8 9-8 16a8 8 0 0 0 16 0c0-7-6-10-8-16zM7 26l-4 5 4 5M41 26l4 5-4 5"/>', feet: '<ellipse cx="17" cy="31" rx="5" ry="9"/><ellipse cx="31" cy="17" rx="5" ry="9"/><path d="M8 12l5-5 5 5M13 7v11M30 36l5 5 5-5M35 41V30"/>', block: '<path d="M24 5l15 5v12c0 10-6 16-15 20-9-4-15-10-15-20V10z"/><path d="M16 24l6 6 11-12"/>',
  train: '<path d="M6 24h36M12 15v18M36 15v18M7 19v10M41 19v10"/>', locker: '<path d="M12 5h24v38H12zM17 12h14M17 17h14M31 27v5"/>', board: '<path d="M7 40V8h34v32zM7 18h34M18 18v22M18 29h23"/>', combos: '<path d="M8 36h8V24h8V14h8V6"/><path d="M26 8l6-4 6 4"/>',
  globe: '<circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6c-11 11-11 25 0 36M24 6c11 11 11 25 0 36"/>', pin: '<path d="M24 44C15 32 10 26 10 19a14 14 0 0 1 28 0c0 7-5 13-14 25z"/><circle cx="24" cy="19" r="5"/>',
  glove: '<path d="M14 33c-4-4-6-9-6-15C8 10 13 6 21 6h3c7 0 11 4 11 11v3"/><path d="M35 20c5-3 9 1 7 6l-6 9H14"/><path d="M14 41h22"/>', cup: '<path d="M14 7h20v11a10 10 0 0 1-20 0zM14 11H7c0 7 3 10 8 11M34 11h7c0 7-3 10-8 11M24 28v8M15 42h18M19 36h10"/>',
  belt: '<circle cx="24" cy="24" r="10"/><path d="M24 19v10M19 24h10M14 20H4v8h10M34 20h10v8H34"/>', dare: '<circle cx="24" cy="26" r="16"/><path d="M24 26V15M18 4h12M24 4v6M36 12l4-4"/>',
  share: '<path d="M16 19h-5v22h26V19h-5M24 29V6M16 13l8-8 8 8"/>',
  faces: '<circle cx="17" cy="15" r="7"/><path d="M4 41c0-9 5-14 13-14s13 5 13 14"/><circle cx="35" cy="19" r="5.5"/><path d="M35 29c6 0 9 4 9 12"/>',
  ice: '<path d="M10 16 24 8l14 8v16l-14 8-14-8zM10 16l14 8 14-8M24 24v16"/>', water: '<path d="M18 6h12v7c5 3 6 8 6 12v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V25c0-4 1-9 6-12zM12 28h24"/>', grit: '<path d="M26 4 10 27h12l-2 17 18-25H26z"/>',
  trunks: '<path d="M8 9h32l3 30H28l-4-15-4 15H5zM7 17h34"/>', tag: '<path d="M6 24V7h17l19 19-17 17z"/><circle cx="15" cy="16" r="3"/>', pen: '<path d="M8 40l3-11L32 8l8 8-21 21zM27 13l8 8"/>',
  book: '<path d="M12 6h26v36H12zM8 14h8M8 24h8M8 34h8M22 15h10M22 22h10M22 29h6"/>',
  coin: '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="13.5" opacity=".55"/><path d="M24 15.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.800z"/>', kit: '<path d="M9 40V29h7v11zM20.500 40V20h7v20zM32 40V10h7v30zM8 20l9-9M10 11h7v7"/>',
  comb: '<path d="M8 11h32v9H8zM12 20v17M18 20v14M24 20v17M30 20v14M36 20v17"/>', ropes: '<path d="M6 38V17l18-9 18 9v21M6 23l18 9 18-9M6 31l18 9 18-9M24 32v11"/>', gong: '<path d="M9 7h30M15 7l3 7M33 7l-3 7"/><circle cx="24" cy="27" r="14"/><circle cx="24" cy="27" r="5"/>',
  key: '<circle cx="15" cy="24" r="8.500"/><path d="M23.500 24H43v8M34 24v6"/>', aim: '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="10"/><path d="M24 24h.1" stroke-width="6"/>', box: '<path d="M7 16 24 7l17 9v17l-17 9-17-9zM7 16l17 9 17-9M24 25v17M15.500 11.500l17 9"/>',
  gem: '<path d="M14 9h20l8 11-18 20L6 20zM6 20h36M18 20l6 20 6-20M14 9l4 11M34 9l-4 11"/>',
  lock: '<path d="M12 22h24v20H12zM17 22v-7a7 7 0 0 1 14 0v7"/>', dice: '<rect x="9" y="9" width="30" height="30" rx="4"/><path d="M18 18h.1M30 18h.1M24 24h.1M18 30h.1M30 30h.1" stroke-width="5"/>', check: '<path d="M9 25l10 11 20-24"/>',
  heart: '<path d="M24 40S7 30 7 18.500A8.500 8.500 0 0 1 24 15a8.500 8.500 0 0 1 17 3.500C41 30 24 40 24 40z"/>', lungs: '<path d="M24 7v15M24 22c-3 3-6 4-6 10 0 5-9 8-11 5-2-4 1-17 7-20 3-1 4 1 4 4M24 22c3 3 6 4 6 10 0 5 9 8 11 5 2-4-1-17-7-20-3-1-4 1-4 4"/>',
  pulse: '<path d="M5 26h9l4-12 8 24 5-16 3 4h9"/>', play: '<path d="M16 10v28l22-14z"/>',
}[n] || '');

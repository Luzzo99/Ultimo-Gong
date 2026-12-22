// Line icons drawn for this game. Gestures are drawn from the thumb that makes them.
const svg = (body, box = 48) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
const flip = (body, on) => (on ? `<g transform="matrix(-1 0 0 1 48 0)">${body}</g>` : body);
const dot = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;

/** kind: tap, up, in, down, out, hold, and with the legs: far, drag, sink (down and stay), duck, low, turn, under. side: L or R thumb. */
export function gesture(kind, side = 'L') {
  const r = side === 'R';
  if (kind === 'tap') return svg(`${dot(24, 24, 6)}<circle cx="24" cy="24" r="14"/>`);
  if (kind === 'hold') return svg(`${dot(24, 24, 8)}<circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="20" opacity=".55"/>`);
  if (kind === 'up') return svg(`${dot(24, 38)}<path d="M24 30V8M14 18 24 7l10 11"/>`);
  if (kind === 'sink') return svg(`${dot(24, 7)}<path d="M24 14v19M15 25l9 9 9-9M12 42h24"/>`);
  if (kind === 'down') return svg(`${dot(24, 10)}<path d="M24 18v22M14 30l10 11 10-11"/>`);
  if (kind === 'in') return svg(flip(`${dot(9, 30)}<path d="M15 24c6-9 14-11 24-8M30 7l10 9-8 10"/>`, r));
  if (kind === 'drag') return svg(`${dot(24, 24, 7)}<circle cx="24" cy="24" r="12" opacity=".55"/><path d="M24 9V3M20 6.500l4-4 4 4M24 39v6M20 41.500l4 4 4-4M9 24H3M6.500 20l-4 4 4 4M39 24h6M41.500 20l4 4-4 4"/>`);
  if (kind === 'duck' || kind === 'low') return svg(`${dot(13, 10)}${dot(35, 10)}<path d="M13 18v19M6 29l7 8 7-8M35 18v19M28 29l7 8 7-8"/>${kind === 'low' ? '<path d="M5 44h38" opacity=".7"/>' : ''}`);
  if (kind === 'turn') return svg(flip(`${dot(38, 13)}${dot(38, 35)}<path d="M30 13H10M17 6l-7 7 7 7M30 35H10M17 28l-7 7 7 7"/>`, r));
  if (kind === 'under') return svg(flip(`${dot(39, 12)}<path d="M36 20c-2 14-8 20-14 20S10 34 8 16M2 23l6-8 8 6"/>`, r));
  if (kind === 'far') return svg(flip(`${dot(43, 24)}<path d="M36 24H5M15 14 4 24l11 10M24 14 14 24l10 10"/>`, r));
  return svg(flip(`${dot(39, 24)}<path d="M31 24H8M18 14 7 24l11 10"/>`, r)); // out
}
export const GESTURE = { straight: 'tap', upper: 'up', hook: 'in', body: 'down', slip: 'out', guard: 'hold' };

export const icon = (n) => svg({
  back: '<path d="M30 10 16 24l14 14"/>', pause: '<path d="M17 11v26M31 11v26" stroke-width="5"/>', close: '<path d="M12 12l24 24M36 12 12 36"/>', gear: '<path d="M8 15h32M8 33h32"/><circle cx="30" cy="15" r="5" fill="#120d0b"/><circle cx="18" cy="33" r="5" fill="#120d0b"/>',
  cam: '<path d="M5 14h24v20H5zM29 21l14-7v20l-14-7"/><circle cx="17" cy="24" r="4.5"/>',
  bag: '<path d="M24 4v6M17 10h14v30a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4zM17 17h14M17 36h14"/>', mitts: '<path d="M14 40V20a8 8 0 0 1 16 0v3l4-3a4 4 0 0 1 5 6l-9 10v4zM14 34h16"/><circle cx="22" cy="24" r="3.5"/>',
  rope: '<path d="M10 40c-6-18-2-34 14-34s20 16 14 34"/><path d="M10 34v10M38 34v10" stroke-width="5"/>', dodge: '<circle cx="30" cy="14" r="6"/><path d="M27 21c-6 5-8 12-7 21M8 12h10M6 20h9M8 28h7"/>',
  train: '<path d="M6 24h36M12 15v18M36 15v18M7 19v10M41 19v10"/>', locker: '<path d="M12 5h24v38H12zM17 12h14M17 17h14M31 27v5"/>', board: '<path d="M7 40V8h34v32zM7 18h34M18 18v22M18 29h23"/>', combos: '<path d="M8 36h8V24h8V14h8V6"/><path d="M26 8l6-4 6 4"/>',
  share: '<path d="M16 19h-5v22h26V19h-5M24 29V6M16 13l8-8 8 8"/>',
  ice: '<path d="M10 16 24 8l14 8v16l-14 8-14-8zM10 16l14 8 14-8M24 24v16"/>', water: '<path d="M18 6h12v7c5 3 6 8 6 12v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V25c0-4 1-9 6-12zM12 28h24"/>', grit: '<path d="M26 4 10 27h12l-2 17 18-25H26z"/>',
  lock: '<path d="M12 22h24v20H12zM17 22v-7a7 7 0 0 1 14 0v7"/>', dice: '<rect x="9" y="9" width="30" height="30" rx="4"/><path d="M18 18h.1M30 18h.1M24 24h.1M18 30h.1M30 30h.1" stroke-width="5"/>', check: '<path d="M9 25l10 11 20-24"/>',
}[n] || '');

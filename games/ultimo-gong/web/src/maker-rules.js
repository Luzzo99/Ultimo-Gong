// «Crea il tuo pugile»: what can be changed on his own boxer, and how it is kept. Only what differs from the face he
// started from is written down, so with nothing chosen he is that face, to the last vertex. No meshes and no pictures
// here: the save and the server read this too. The shapes themselves are put together by maker.js.

export const STEPS = 10; // a slider goes from -STEPS to +STEPS
export const HEIGHT = [165, 195]; // centimetres
/** The sliders, by the page they are on. */
export const BODY = ['weight', 'muscle', 'frame', 'waist', 'neck', 'arms', 'legs'];
export const HEADS = ['face', 'jaw', 'chin', 'cheeks', 'nose', 'noselen', 'hump', 'brow', 'mouth', 'lips', 'ears'];
export const SHAPE = [...BODY, ...HEADS];
export const SKINS = ['#e8c4a8', '#d9ad8b', '#c39474', '#b98660', '#a37454', '#8d5f40', '#7a4f36', '#6b4330', '#573424', '#42271a'];
/** A haircut and how long it is. */
export const HAIRS = [['bald', 0], ['buzz', 0.004], ['crop', 0.020], ['fade', 0.013], ['slick', 0.016], ['curly', 0.015], ['mohawk', 0.030], ['monk', 0.009]];
export const HAIR_COLOURS = ['#0e0c0f', '#1f140e', '#3a271a', '#6f5c42', '#8f3b12', '#c49a4e', '#e8c93a', '#8c8882', '#d8d4cc'];
const beard = (must, chin, jaw, dens, len) => ({ must, chin, jaw, dens, len });
export const BEARDS = [beard(0, 0, 0, 0, 0), beard(0.5, 0.55, 0.45, 0.2, 0), beard(1, 0, 0, 1, 0.006), beard(0.9, 1, 0.1, 0.9, 0.005), beard(0.8, 0.9, 0.85, 0.8, 0.003), beard(1, 1, 1, 1, 0.010)];
export const EYE_COLOURS = ['#2a1a12', '#5a3b22', '#7a5a2a', '#5e7a3e', '#5b7f8c', '#6f8795'];
/** The choices that are a place in a list: the field, and the list. */
export const PICKS = { skin: SKINS, hair: HAIRS, tint: HAIR_COLOURS, beard: BEARDS, eyes: EYE_COLOURS };

const whole = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : null);

/**
 * What a text or a save says, made safe: { h, s: { slider: step }, skin, hair, tint, beard, eyes, m: [cm, kg, reach] }, each part only if it
 * says something; null if it says nothing. m is how the body that comes out measures (maker.js): it gives him his weight class.
 */
export function clean(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {}, s = {};
  const h = whole(raw.h, ...HEIGHT); if (h !== null) out.h = h;
  for (const k of SHAPE) { const v = whole(raw.s?.[k], -STEPS, STEPS); if (v) s[k] = v; }
  if (Object.keys(s).length) out.s = s;
  for (const k in PICKS) if (Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] < PICKS[k].length) out[k] = raw[k];
  const m = raw.m;
  if (shaped(out) && Array.isArray(m) && m.length === 3 && m.every(Number.isFinite)) out.m = [whole(m[0], ...HEIGHT), whole(m[1], 40, 160), whole(m[2], 140, 240)];
  return Object.keys(out).length ? out : null;
}

/** The face a body was shaped from: maker.js names it after it (my_nino_... is Nino's). */
export const faceOf = (id) => (typeof id === 'string' && id.startsWith('my_') ? 'p_' + id.split('_')[1] : id);

/** Another body: the mesh has to be made. Skin, hair and eyes are only paint. */
export const shaped = (made) => !!made && (made.h !== undefined || !!made.s);

/** What the choices lay over the look of the face he started from (looks.js). */
export function appearance(made, base) {
  const out = {};
  if (!made) return out;
  if (made.skin !== undefined) out.skin = SKINS[made.skin];
  if (made.eyes !== undefined) out.eyes = EYE_COLOURS[made.eyes];
  if (made.hair !== undefined || made.tint !== undefined) {
    const col = made.tint !== undefined ? HAIR_COLOURS[made.tint] : base.hair.col, [style, len] = made.hair !== undefined ? HAIRS[made.hair] : [base.hair.style, base.hair.len];
    out.hair = { style, len, col }; if (made.hair === undefined && base.hair.root !== undefined) out.hair.root = base.hair.root; if (style === 'bald') out.hair.root = 0.1;
  }
  if (made.beard !== undefined) out.beard = { ...BEARDS[made.beard] };
  if (made.tint !== undefined) { out.browCol = HAIR_COLOURS[made.tint]; out.beard = { ...(out.beard || base.beard) }; delete out.beard.col; }
  const muscle = made.s?.muscle || 0, fat = Math.max(0, made.s?.weight || 0);
  if (muscle || fat) out.cut = Math.round(Math.min(1.8, Math.max(0, (base.cut ?? 1) * (1 + 0.06 * muscle) * (1 - 0.06 * fat))) * 100) / 100; // how far the muscles stand out
  return out;
}

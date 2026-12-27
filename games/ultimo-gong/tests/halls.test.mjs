// The halls and their songs: whatever a stop, a zone, a circuit or a quick fight names is really there and is complete, and the halls that belong to one stop open when that stop has been won.
import './three.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Career } from '../web/src/career.js';
import { places } from '../web/src/mates.js';
import { CIRCUITS } from '../web/src/roster.js';
import { STOPS, stop, TOUR, zone } from '../web/src/world.js';
const { ARENAS } = await import('../web/src/arena.js'), { HALLS } = await import('../web/src/halls.js'), { Crowd } = await import('../web/src/crowd.js'), { SONGS } = await import('../web/src/audio.js'); // they need three.js: after the hint above

const hex = (c, at) => assert.match(c ?? '', /^#[0-9a-f]{6}$/i, at), hexes = (l, n, at) => { assert.equal(l?.length, n, at); l.forEach((c) => hex(c, at)); }, nums = (l, n, at) => { assert.equal(l?.length, n, at); l.forEach((v) => assert.ok(Number.isFinite(v), at)); };
const OWN = { 'eu-katowice': 'miniera', 'us-lasvegas': 'casino' };

test('every arena and every song named by a stop, a zone or a circuit exists', () => {
  for (const p of [...STOPS, ...TOUR, zone('mondo'), ...CIRCUITS]) { if (p.arena) assert.ok(ARENAS[p.arena], `${p.id}: arena ${p.arena}`); if (p.song) assert.ok(SONGS[p.song], `${p.id}: song ${p.song}`); }
  for (const p of STOPS) if (p.foe) { const z = zone(p.zone), a = p.arena || z.arena, s = p.song || z.song; if (a) assert.ok(ARENAS[a], `${p.id}: fights in ${a}`); if (s) assert.ok(SONGS[s], `${p.id}: fights to ${s}`); }
  for (const [id, hall] of Object.entries(OWN)) assert.deepEqual([stop(id).arena, stop(id).song], [hall, hall], id);
  assert.ok(ARENAS.arsenale && SONGS.arsenale, 'the hall of the last fight waits for its stop');
});

test('every hall has all it needs: light, ring, people, screens, beams and dust', () => {
  for (const [id, A] of Object.entries(HALLS)) {
    assert.equal(ARENAS[id], A, `${id} is registered`); assert.equal(typeof A.build, 'function', id); assert.equal(typeof A.fill, 'function', id); assert.equal(A.side, true, `${id}: ringside`);
    hexes(A.amb, 2, `${id} amb`); hex(A.fog, `${id} fog`); hex(A.lift, `${id} lift`); nums(A.gain, 3, `${id} gain`); nums([A.exposure, A.sat, A.ledW], 3, id); hexes(A.env, 3, `${id} env`); hexes(A.wash, 2, `${id} wash`);
    hex(A.key[0], id); assert.ok(A.key[1] >= 110 && A.key[1] <= 130, `${id}: the lamp over the ring is as strong as in the others`); assert.ok(A.exposure >= 0.95 && A.exposure <= 1.1, id); assert.equal(A.rims.length, 2, id); for (const [c, k] of A.rims) { hex(c, id); assert.ok(k > 1 && k < 4, id); } hex(A.hemi[0], id); hex(A.hemi[1], id); assert.ok(A.hemi[2] > 0.4 && A.hemi[2] < 0.8, id);
    const R = A.ring; for (const k of ['mat', 'line', 'skirt', 'ink', 'post']) hex(R[k], `${id} ring ${k}`); hexes(R.pads, 3, `${id} pads`); hexes(R.ropes, 4, `${id} ropes`); assert.ok(R.side && R.words.length === 2 && R.words.every(Boolean), `${id}: words on the canvas`);
    const C = A.crowd; for (const k of ['key', 'amb', 'rim', 'fog']) hex(C[k], `${id} crowd ${k}`); nums([C.seed, C.keyK, C.rimK, C.round], 4, `${id} crowd`); nums(C.fade, 2, `${id} fade`); if (C.shirts) hexes(C.shirts, C.shirts.length, `${id} shirts`); if (C.heads) { hex(C.heads[0], id); assert.ok(C.heads[1] > 0 && C.heads[1] < 1, id); } if (C.old) hex(C.old, id);
    assert.ok(A.led.length >= 4 && A.led.every((l) => l.length === 3 || l.length === 5), `${id}: screens`); for (const b of A.beams) assert.ok(b.length >= 7 && b.every(Number.isFinite), `${id}: beams`); for (const k of ['beam', 'dust']) { hex(A[k][0], `${id} ${k}`); assert.ok(A[k][1] > 0, `${id} ${k}`); }
  }
  assert.equal(new Set(Object.values(HALLS).map((A) => A.crowd.seed)).size, Object.keys(HALLS).length, 'no two halls have the same people');
});

test('the people of every hall: enough of them, none on the apron, none in the air', () => {
  for (const [id, A] of Object.entries(HALLS)) {
    const c = new Crowd(null, { ...A.crowd, wash: A.wash }); A.fill(c); assert.ok(c.at.length > 400 && c.at.length < 1500, `${id}: ${c.at.length} people`);
    for (const [x, y, z, , role] of c.at) if (!role) { assert.ok(Math.max(Math.abs(x), Math.abs(z)) > 4.1, `${id}: somebody at ${x.toFixed(1)}, ${z.toFixed(1)}`); assert.ok(y > -1.2 && y < 6, `${id}: somebody at height ${y.toFixed(1)}`); }
  }
});

test('every song can be played: chords, a tune and a refrain of whole bars, on strings that are made', () => {
  const made = new Set(['porto', 'mercato', 'teatro', 'palestra', 'menu'].flatMap((k) => SONGS[k].lead.flat()).filter(Boolean)), near = (m) => [0, 1, -1, 2, -2, 3].some((d) => made.has(m + d));
  for (const [id, S] of Object.entries(SONGS)) if (!S.night) {
    assert.ok(S.dq >= 60 && S.dq <= 120, `${id}: ${S.dq} beats`); assert.ok(S.chords.every((c) => /^[A-G][#b]? [mM]$/.test(c)), `${id}: chords`); assert.ok(['snare', 'clap'].includes(S.clap), id);
    for (const k of ['lead', 'hook']) { assert.equal(S[k].length, S.chords.length, `${id}: ${k}, a bar for each chord`); for (const b of S[k]) { assert.equal(b.length, 6, `${id}: ${k}`); for (const m of b) assert.ok(m === null || (Number.isFinite(m) && m >= 60 && m <= 84), `${id}: ${k} ${m}`); } }
    for (const m of S.lead.flat()) assert.ok(m === null || near(m), `${id}: no string for ${m}`);
    for (const p in S.perc || {}) { assert.ok(['taiko', 'doum', 'tek', 'conga', 'cow'].includes(p), `${id}: ${p}`); assert.ok(S.perc[p].every((k) => k >= 0 && k < 12), id); }
  }
});

test('a quick fight goes to these halls once their stop has been won, and not before', () => {
  const s = new Career({ read: () => null, write() {} }).s, at = (won) => places({ ...s, won }).map((p) => p.arena);
  for (const h of ['miniera', 'casino', 'arsenale']) assert.ok(!at([]).includes(h), `${h} is closed at the start`);
  for (const [id, hall] of Object.entries(OWN)) { const p = places({ ...s, won: [id] }).filter((x) => x.arena === hall); assert.deepEqual(p, [{ arena: hall, song: hall, name: stop(id).name }], id); for (const other of Object.values(OWN)) if (other !== hall) assert.ok(!at([id]).includes(other)); }
  assert.equal(at(['le-ultimo']).includes('arsenale'), !!stop('le-ultimo')?.arena, 'the last hall opens as soon as its stop exists');
  for (const p of places({ ...s, won: STOPS.map((x) => x.id), beaten: Array(99).fill('x') })) assert.ok(ARENAS[p.arena] && SONGS[p.song] && p.name, JSON.stringify(p));
});
test('nothing on the walls and on the ring that belongs to somebody: no names of games, shows or fan clubs', () => {
  const read = (f) => fs.readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');
  for (const f of ['halls.js', 'arena.js', 'gym.js']) for (const w of ['FIGHT NIGHT', 'HIGH ROLLER', 'TRANVIERI']) assert.ok(!read(f).includes(w), `${f}: ${w}`);
});

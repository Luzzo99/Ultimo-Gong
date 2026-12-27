// On claude.ai the game runs in a frame, and a phone may empty a frame's storage when the browser closes.
// There the career is also kept in the player's own private document. Anywhere else this file does nothing.
import { farther, repair, spare, whole } from './career.js';

const PAUSE = 500; // ms: a slider dragged across the screen is one write
const later = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Resolves once the store has truly answered, to { save, write, flush }; null when there is no store for this player.
 * save is what was kept there, or null. found(save) is called when another device has gone farther than this one.
 */
export async function openCloud(found) {
  const claude = window.claude;
  if (typeof claude?.use !== 'function') return null;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user ? await user.id() : null;
  if (!id) return null;
  const ref = db.doc(`data/users/${id}/career`);
  let kept = null, next = null, busy = false, off = false, timer = 0, open = false;

  // A copy from an earlier visit, or silence, does not mean that nothing is kept: only a confirmed answer counts.
  await new Promise((ok, no) => ref.onSnapshot((snap) => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    kept = snap.exists ? repair(whole(snap.data(), spare())) : null;
    if (open && kept) found(kept);
    open = true; ok();
  }, (e) => { off = true; no(e); }));

  const pump = async () => {
    if (busy) return;
    busy = true;
    for (let again = false; next && !off;) {
      const body = next; next = null;
      if (kept && farther(body, kept) === kept) { found(kept); continue; } // never put an older career over a newer one
      try { await ref.set(body); kept = body; again = false; } catch (e) {
        if (e?.code !== 'unavailable') off = true; // a guest who may only look, or a full store: the copy in the browser remains
        else if (!again) { again = true; await later(700 + Math.random() * 900); next ||= body; } else again = false;
      }
    }
    busy = false;
  };
  return {
    save: kept,
    write(text) { next = JSON.parse(text); clearTimeout(timer); timer = setTimeout(pump, PAUSE); },
    flush() { clearTimeout(timer); pump(); },
  };
}

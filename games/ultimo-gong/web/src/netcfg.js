// Where the rooms of the friendly matches are: the address of the server in server/, as wss://name.somewhere. Empty: there
// is no server yet, and the game does not offer them.
export const SERVER = '';

/** The server in use. On a computer of one's own, for trying: ?server=ws://127.0.0.1:8787. Nowhere else can a link choose it. */
export function serverUrl(where = location) {
  if (/^(localhost|127\.0\.0\.1|\[::1\]|gong\.localhost)$/.test(where.hostname)) { const q = new URLSearchParams(where.search).get('server'); if (q) return q; }
  return SERVER;
}

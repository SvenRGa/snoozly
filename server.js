import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { predict, autoStep } from './public/predict.js';

const PORT = +(process.env.PORT || 8080);
const DB_PATH = resolve(process.env.DB_PATH || 'data/snoozly.db');
// Optional shared login for all caregivers, e.g. BASIC_AUTH=parent:secret
const AUTH = process.env.BASIC_AUTH && 'Basic ' + Buffer.from(process.env.BASIC_AUTH).toString('base64');
const PUB = resolve(import.meta.dirname, 'public');
const TYPES = new Set(['sleep']);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

mkdirSync(dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS babies (id INTEGER PRIMARY KEY, name TEXT NOT NULL, birthdate TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY,
    baby_id INTEGER NOT NULL REFERENCES babies(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    "start" INTEGER NOT NULL,
    "end" INTEGER,
    data TEXT NOT NULL DEFAULT '{}'
  );
  CREATE INDEX IF NOT EXISTS events_baby_start ON events(baby_id, "start");
`);

const out = r => ({ ...r, data: JSON.parse(r.data) });
const send = (res, code, body) => {
  res.writeHead(code, body === undefined ? {} : { 'content-type': 'application/json' });
  res.end(body === undefined ? undefined : JSON.stringify(body));
};

const recent = (babyId, now) => db.prepare(`SELECT * FROM events WHERE baby_id = ? AND type = 'sleep' AND ("end" IS NULL OR "end" >= ?) ORDER BY "start"`)
  .all(babyId, now - 15 * 864e5).map(out);

// Fill in sleeps nobody logged, flagged data.auto until a caregiver confirms or edits them.
function autofill(babyId, now = Date.now()) {
  const b = db.prepare('SELECT * FROM babies WHERE id = ?').get(babyId);
  for (let i = 0; b && i < 20; i++) {
    const evs = recent(babyId, now), s = autoStep(evs, b.birthdate, now);
    if (!s) return;
    if (s.id) db.prepare('UPDATE events SET "end" = ?, data = ? WHERE id = ?')
      .run(s.end, JSON.stringify({ ...evs.find(e => e.id === s.id).data, auto: true }), s.id);
    else db.prepare(`INSERT INTO events (baby_id, type, "start", "end", data) VALUES (?, 'sleep', ?, ?, ?)`)
      .run(babyId, s.start, s.end, JSON.stringify({ kind: s.kind, auto: true }));
  }
}

async function readBody(req) {
  let s = '';
  for await (const chunk of req) if ((s += chunk).length > 1e5) throw new Error('body too large');
  return s ? JSON.parse(s) : {};
}

function validEvent(b) {
  const start = Number(b.start);
  const end = b.end == null || b.end === '' ? null : Number(b.end);
  if (!TYPES.has(b.type) || !Number.isFinite(start) || (end !== null && !(Number.isFinite(end) && end >= start)))
    throw new Error('invalid event');
  const data = b.data && typeof b.data === 'object' && !Array.isArray(b.data) ? b.data : {};
  return { baby_id: Number(b.baby_id), type: b.type, start, end, data: JSON.stringify(data) };
}

function validBaby(b) {
  if (!String(b.name ?? '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(b.birthdate)) throw new Error('invalid baby');
  return { name: b.name.trim(), birthdate: b.birthdate };
}

async function api(req, res, url) {
  const [, , coll, id] = url.pathname.split('/');
  const m = req.method;

  if (coll === 'babies') {
    if (m === 'GET') return send(res, 200, db.prepare('SELECT * FROM babies ORDER BY id').all());
    if (m === 'POST') {
      const b = validBaby(await readBody(req));
      const r = db.prepare('INSERT INTO babies (name, birthdate) VALUES (?, ?)').run(b.name, b.birthdate);
      return send(res, 201, { id: Number(r.lastInsertRowid), ...b });
    }
    if (m === 'PUT' && id) {
      const b = validBaby(await readBody(req));
      db.prepare('UPDATE babies SET name = ?, birthdate = ? WHERE id = ?').run(b.name, b.birthdate, +id);
      return send(res, 200, { id: +id, ...b });
    }
    if (m === 'DELETE' && id) return db.prepare('DELETE FROM babies WHERE id = ?').run(+id), send(res, 204);
  }

  if (coll === 'events') {
    if (m === 'GET') {
      const q = url.searchParams;
      autofill(+q.get('baby'));
      const rows = db.prepare(`SELECT * FROM events WHERE baby_id = ? AND "start" < ? AND ("end" IS NULL OR "end" >= ?)
        AND (?4 IS NULL OR type = ?4) ORDER BY "start"`)
        .all(+q.get('baby'), +(q.get('to') ?? 8.64e15), +(q.get('from') ?? 0), q.get('type'));
      return send(res, 200, rows.map(out));
    }
    if (m === 'POST') {
      const e = validEvent(await readBody(req));
      if (!db.prepare('SELECT 1 FROM babies WHERE id = ?').get(e.baby_id)) throw new Error('unknown baby');
      const r = db.prepare('INSERT INTO events (baby_id, type, "start", "end", data) VALUES (?, ?, ?, ?, ?)')
        .run(e.baby_id, e.type, e.start, e.end, e.data);
      return send(res, 201, out(db.prepare('SELECT * FROM events WHERE id = ?').get(r.lastInsertRowid)));
    }
    if (m === 'PUT' && id) {
      const e = validEvent(await readBody(req));
      db.prepare('UPDATE events SET type = ?, "start" = ?, "end" = ?, data = ? WHERE id = ?').run(e.type, e.start, e.end, e.data, +id);
      const row = db.prepare('SELECT * FROM events WHERE id = ?').get(+id);
      return row ? send(res, 200, out(row)) : send(res, 404, { error: 'not found' });
    }
    if (m === 'DELETE' && id) return db.prepare('DELETE FROM events WHERE id = ?').run(+id), send(res, 204);
  }

  // Compact state for Home Assistant (REST sensor): asleep/awake + next predicted nap/bedtime.
  if (coll === 'status' && m === 'GET') {
    const b = db.prepare('SELECT * FROM babies WHERE id = ?').get(+(url.searchParams.get('baby') ?? 1));
    if (!b) return send(res, 404, { error: 'unknown baby' });
    const now = Date.now();
    autofill(b.id, now);
    const evs = recent(b.id, now);
    const p = predict(evs, b.birthdate, now);
    const next = p.plan.find(x => x.predicted);
    const iso = t => (t ? new Date(t).toISOString() : null);
    const lastWake = Math.max(0, ...evs.filter(e => e.end && e.end - e.start >= 6e4).map(e => e.end));
    return send(res, 200, {
      baby: b.name,
      state: p.ongoing ? (p.ongoing.data.kind === 'night' ? 'night' : 'nap') : 'awake',
      since: iso(p.ongoing ? p.ongoing.start : lastWake),
      next_type: next?.type ?? null,
      next_at: iso(next?.start),
      expected_wake: iso(p.expectedWake),
    });
  }

  if (coll === 'export' && m === 'GET') {
    res.setHeader('content-disposition', 'attachment; filename="snoozly-export.json"');
    return send(res, 200, {
      babies: db.prepare('SELECT * FROM babies').all(),
      events: db.prepare('SELECT * FROM events ORDER BY "start"').all().map(out),
    });
  }

  send(res, 404, { error: 'not found' });
}

http.createServer(async (req, res) => {
  try {
    if (AUTH && req.headers.authorization !== AUTH) {
      res.writeHead(401, { 'www-authenticate': 'Basic realm="snoozly"' });
      return res.end();
    }
    const url = new URL(req.url, 'http://local');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const file = resolve(PUB, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(PUB + sep)) return send(res, 403, { error: 'forbidden' });
    const buf = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(buf);
  } catch (e) {
    send(res, e.code === 'ENOENT' ? 404 : 400, { error: e.message });
  }
}).listen(PORT, () => console.log(`snoozly listening on :${PORT}, db ${DB_PATH}`));

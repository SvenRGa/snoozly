// Nap/bedtime prediction: age-based defaults, personalized from recent logged days.
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;

// [max age weeks, naps/day, first wake window min, last wake window min, nap length min]
// ponytail: generic pediatric wake-window guidance, tweak here if it feels off for your baby
const AGE_TABLE = [
  [4, 5, 45, 60, 60],
  [8, 4, 60, 75, 60],
  [13, 4, 75, 90, 60],
  [17, 4, 90, 120, 50],
  [26, 3, 120, 150, 60],
  [35, 3, 150, 180, 60],
  [43, 2, 180, 210, 75],
  [52, 2, 195, 240, 75],
  [65, 2, 210, 255, 75],
  [78, 1, 300, 330, 120],
  [104, 1, 330, 360, 120],
  [Infinity, 1, 330, 390, 100],
];

const interp = (first, last, n) => Array.from({ length: n + 1 }, (_, i) => (first + (last - first) * (n ? i / n : 0)) * MIN);
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

export const isNight = e => e.data?.kind === 'night';
export const ageWeeks = (birthdate, now) => (now - new Date(birthdate + 'T00:00').getTime()) / (7 * DAY);

export function ageDefaults(weeks) {
  const [, naps, first, last, napLen] = AGE_TABLE.find(r => weeks <= r[0]);
  return { naps, first, last, ww: interp(first, last, naps), napLen: napLen * MIN };
}

// Complete days: morning wake (end of a night sleep) → the naps → next bedtime.
function days(sleeps) {
  const out = [];
  let cur = null;
  for (const e of sleeps.filter(e => e.end).sort((a, b) => a.start - b.start)) {
    if (isNight(e)) {
      if (cur) out.push({ ...cur, bed: e.start });
      cur = { wake: e.end, naps: [] };
    } else if (cur) cur.naps.push(e);
  }
  return out;
}

// Recency-weighted learning over the last 14 complete days.
// ponytail: fixed decay, a day 7 days old counts ~20 %; make it adaptive if babies change faster/slower
const DECAY = 0.8;
const wavg = (xs, ws) => xs.reduce((s, x, i) => s + x * ws[i], 0) / ws.reduce((s, w) => s + w, 0);
const DEFAULT_B = 0.25; // generic: each minute of nap below normal shortens the next wake window by 15 s

// Gap before item i of a day: before nap i, or before bedtime when i === naps.
const gap = (day, i) => (i < day.naps.length ? day.naps[i].start : day.bed) - (i ? day.naps[i - 1].end : day.wake);

export function learn(sleeps, weeks) {
  const base = ageDefaults(weeks);
  const ds = days(sleeps).slice(-14);
  if (ds.length < 3) return { ...base, b: DEFAULT_B, personal: false };
  const wt = ds.map((_, i) => DECAY ** (ds.length - 1 - i)); // newest day = 1
  const W = wt.reduce((a, b) => a + b, 0);
  const k = W / (W + 2); // trust grows with (recent) data: ~50 % after 3 days, ~70 % with 14
  const naps = median(ds.slice(-7).map(d => d.naps.length));
  const def = interp(base.first, base.last, naps);

  const same = ds.map((d, i) => [d, wt[i]]).filter(([d]) => d.naps.length === naps);
  const sw = same.map(([, w]) => w);
  const obs = def.map((d, i) => (same.length ? wavg(same.map(([day]) => gap(day, i)), sw) : d));
  const ww = def.map((d, i) => k * obs[i] + (1 - k) * d);

  const lens = ds.flatMap((d, j) => d.naps.map(n => [n.end - n.start, wt[j]]));
  const lenObs = lens.length ? wavg(lens.map(l => l[0]), lens.map(l => l[1])) : base.napLen;
  const napLen = k * lenObs + (1 - k) * base.napLen;

  // How strongly a short/long nap shortens/extends the following wake window (weighted regression).
  let sxy = 0, sxx = 0, pairs = 0;
  for (const [day, w] of same) for (let i = 0; i < naps; i++) {
    const x = day.naps[i].end - day.naps[i].start - lenObs, y = gap(day, i + 1) - obs[i + 1];
    sxy += w * x * y; sxx += w * x * x; pairs++;
  }
  const b = pairs >= 5 && sxx > 0 ? Math.min(0.6, Math.max(0, sxy / sxx)) : DEFAULT_B;
  return { naps, ww, napLen, b, personal: true };
}

// Night length: recency-weighted average of the last 14 nights, blended with an 11 h default.
// ponytail: flat 11 h default for every age; make it age-dependent if newborn nights predict badly
const NIGHT_DEFAULT = 11 * HOUR;
export function nightLength(sleeps) {
  const ls = sleeps.filter(e => isNight(e) && e.end).sort((a, b) => a.start - b.start).slice(-14).map(e => e.end - e.start);
  if (!ls.length) return NIGHT_DEFAULT;
  const wt = ls.map((_, i) => DECAY ** (ls.length - 1 - i)), W = wt.reduce((a, b) => a + b, 0), k = W / (W + 2);
  return k * wavg(ls, wt) + (1 - k) * NIGHT_DEFAULT;
}

// clamp = false keeps overdue items at their original time (used for auto-fill) instead of moving them to now.
export function predict(events, birthdate, now = Date.now(), clamp = true) {
  // Entries under a minute are mis-taps, not sleep.
  const sleeps = events.filter(e => e.type === 'sleep' && !(e.end != null && e.end - e.start < MIN));
  const p = learn(sleeps, ageWeeks(birthdate, now));
  const ongoing = sleeps.find(e => !e.end) ?? null;
  const nightLen = nightLength(sleeps);
  if (ongoing && isNight(ongoing)) return { ...p, nightLen, ongoing, expectedWake: Math.max(now, ongoing.start + nightLen), plan: [] };

  const lastNight = sleeps.filter(e => isNight(e) && e.end && e.end <= now).sort((a, b) => b.end - a.end)[0];
  let wake = lastNight && now - lastNight.end < DAY ? lastNight.end : null;
  if (!wake) {
    const d = new Date(now);
    d.setHours(7, 0, 0, 0);
    wake = d.getTime() <= now ? d.getTime() : d.getTime() - DAY;
  }

  const plan = [];
  let cursor = wake;
  let adj = 0; // a short/long last nap shortens/extends the next wake window
  for (const n of sleeps.filter(e => !isNight(e) && e.start >= wake).sort((a, b) => a.start - b.start)) {
    cursor = n.end ?? Math.max(now, n.start + p.napLen);
    adj = n.end ? p.b * (n.end - n.start - p.napLen) : 0;
    plan.push({ type: 'nap', start: n.start, end: cursor, done: !!n.end, ongoing: !n.end, ev: n });
  }
  let first = clamp && !ongoing; // the first upcoming item can't lie in the past
  const at = t => (first ? ((first = false), Math.max(t, now)) : t);
  const win = i => Math.max(p.ww[i] + adj, p.ww[i] / 2);
  // ponytail: fixed 19:30 cut-off for naps; make it age-dependent if evening naps get dropped wrongly
  const lastNapStart = new Date(wake).setHours(19, 30, 0, 0);
  for (let i = plan.length; i < p.naps; i++) {
    if (Math.max(cursor + win(i), first ? now : 0) >= lastNapStart) break;
    const start = at(cursor + win(i));
    adj = 0;
    cursor = start + p.napLen;
    plan.push({ type: 'nap', start, end: cursor, predicted: true });
  }
  plan.push({ type: 'bedtime', start: at(cursor + win(Math.min(plan.length, p.naps))), predicted: true });
  return { ...p, nightLen, ongoing, expectedWake: plan.find(x => x.ongoing)?.end ?? null, wake, lastNight: wake === lastNight?.end ? lastNight : null, plan };
}

// Auto-fill: when nothing was logged and a predicted time passed more than AUTO_GRACE ago, fill it in.
// Returns { id, end } to close a running sleep, { start, end, kind } for a new entry, or null.
// Needs a manually logged sleep in the last 2 days, so an unused app doesn't fill up with guesses.
export const AUTO_GRACE = HOUR;
export function autoStep(events, birthdate, now) {
  const sleeps = events.filter(e => e.type === 'sleep');
  if (!sleeps.some(e => !e.data?.auto && (e.end ?? now) >= now - 2 * DAY)) return null;
  const p = predict(sleeps, birthdate, now, false);
  if (p.ongoing) {
    const end = p.ongoing.start + (isNight(p.ongoing) ? p.nightLen : p.napLen);
    return end + AUTO_GRACE <= now ? { id: p.ongoing.id, end } : null;
  }
  const x = p.plan.find(x => x.predicted);
  if (!x || x.start + AUTO_GRACE > now || (x.end ?? 0) > now) return null;
  return { start: x.start, end: x.type === 'nap' ? x.end : null, kind: x.type === 'nap' ? 'nap' : 'night' };
}

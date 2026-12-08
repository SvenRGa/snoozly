import assert from 'node:assert/strict';
import { predict, autoStep } from './public/predict.js';

const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
const at = (day, h, m = 0) => new Date(2026, 0, day, h, m).getTime();
const birth = '2025-08-20'; // ~20 weeks on 2026-01-08 → 3 naps, wake windows 120..150 min

// No data: age schedule from an assumed 07:00 wake.
let p = predict([], birth, at(8, 8));
assert.equal(p.personal, false);
assert.equal(p.plan[0].start, at(8, 9)); // 07:00 + 120 min

// Night ended 06:30, one nap 08:30–09:30 → next nap after 2nd wake window (130 min).
const night = (d, s, e) => ({ type: 'sleep', start: at(d - 1, 19, s), end: at(d, 6, e), data: { kind: 'night' } });
const nap = (d, h, m, len) => ({ type: 'sleep', start: at(d, h, m), end: at(d, h, m) + len * MIN, data: { kind: 'nap' } });
p = predict([night(8, 0, 30), nap(8, 8, 30, 60)], birth, at(8, 10));
assert.equal(p.plan[1].start, at(8, 11, 40));
assert.equal(p.plan.at(-1).type, 'bedtime');

// Overdue nap is clamped to now.
p = predict([night(8, 0, 30)], birth, at(8, 12));
assert.equal(p.plan[0].start, at(8, 12));

// 5 identical logged days with short 90-min windows and 2 naps → personalized toward them.
const hist = [];
for (let d = 1; d <= 6; d++) hist.push(night(d, 0, 0), nap(d, 7, 30, 60), nap(d, 10, 0, 60));
// day d: wake 6:00, nap 7:30 (ww 90), nap 10:00 (ww 90), bed next night 19:00 (ww 480)
p = predict(hist, birth, at(7, 6, 30));
assert.equal(p.personal, true);
assert.equal(p.naps, 2);
assert.ok(p.ww[0] < 120 * MIN && p.ww[0] > 90 * MIN, 'first window pulled toward observed 90 min');

// Ongoing night sleep → no plan.
p = predict([{ type: 'sleep', start: at(8, 19), end: null, data: { kind: 'night' } }], birth, at(8, 22));
assert.deepEqual(p.plan, []);

console.log('predict: all checks passed');

// Late evening without a logged night: no more naps, go straight to bedtime.
p = predict([], birth, at(8, 20, 30));
assert.equal(p.plan.length, 1);
assert.equal(p.plan[0].type, 'bedtime');
console.log('predict: evening check passed');

// Recency: 7 older days with 90-min windows, then 4 recent days with 150 min → follows the recent rhythm.
const day2 = (d, w0, l0, w1) => { // wake 06:00, nap1 after w0 lasting l0, nap2 after w1 lasting 60
  const n1 = at(d, 6) + w0 * MIN, n2 = n1 + (l0 + w1) * MIN;
  return [{ type: 'sleep', start: n1, end: n1 + l0 * MIN, data: { kind: 'nap' } },
          { type: 'sleep', start: n2, end: n2 + 60 * MIN, data: { kind: 'nap' } }];
};
const nights = n => Array.from({ length: n }, (_, i) => night(i + 1, 0, 0));
let ev = [...nights(12)];
for (let d = 1; d <= 11; d++) ev.push(...day2(d, d <= 7 ? 90 : 150, 60, d <= 7 ? 90 : 150));
p = predict(ev, birth, at(12, 6, 30));
assert.ok(p.ww[0] > 124 * MIN, `recent days dominate (got ${p.ww[0] / MIN} min)`);

// Short nap (30 vs expected 60 min) → next window shortened by default 0.25 × 30 = 7.5 min.
p = predict([night(8, 0, 30), nap(8, 8, 30, 30)], birth, at(8, 9, 30));
assert.equal(p.plan[1].start, at(8, 9) + 122.5 * MIN);

// Learned: in this family a 30-min-shorter nap means a 30-min-shorter next window → strong effect (clamped 0.6).
ev = [...nights(7)];
for (let d = 1; d <= 6; d++) ev.push(...day2(d, 90, d % 2 ? 30 : 90, d % 2 ? 60 : 120));
p = predict(ev, birth, at(7, 6, 30));
assert.equal(p.b, 0.6);
console.log('predict: learning checks passed');

// A 0-minute mis-tap nap is ignored.
p = predict([night(8, 0, 30), { type: 'sleep', start: at(8, 8), end: at(8, 8), data: { kind: 'nap' } }], birth, at(8, 8, 30));
assert.equal(p.plan[0].predicted, true);
console.log('predict: mis-tap check passed');

// Ongoing night: wake predicted from learned night length (default 11 h, pulled toward 10 h nights).
const nights10 = Array.from({ length: 5 }, (_, i) => ({ type: 'sleep', start: at(i + 1, 20), end: at(i + 2, 6), data: { kind: 'night' } }));
p = predict([...nights10, { type: 'sleep', start: at(7, 19), end: null, data: { kind: 'night' } }], birth, at(7, 22));
assert.ok(p.expectedWake > at(8, 5) && p.expectedWake < at(8, 6), `night wake ~05:xx (got ${new Date(p.expectedWake)})`);
p = predict([{ type: 'sleep', start: at(7, 19), end: null, data: { kind: 'night' } }], birth, at(7, 22));
assert.equal(p.expectedWake, at(8, 6)); // 19:00 + 11 h
console.log('predict: night wake check passed');

// Auto-fill: night ended 06:30 (manual), nap predicted 08:30–09:30 (120-min window, 60-min nap).
const n8 = { ...night(8, 0, 30), id: 1 };
assert.equal(autoStep([n8], birth, at(8, 9)), null); // not over an hour late yet
assert.deepEqual(autoStep([n8], birth, at(8, 9, 45)), { start: at(8, 8, 30), end: at(8, 9, 30), kind: 'nap' });
assert.equal(autoStep([], birth, at(8, 12)), null); // no manual entry → nothing guessed
// Ongoing night past its expected wake + 1 h gets closed; then the next nap follows.
const on = { id: 2, type: 'sleep', start: at(7, 19), end: null, data: { kind: 'night' } };
assert.deepEqual(autoStep([on], birth, at(8, 7, 30)), { id: 2, end: at(8, 6) });
// Bedtime: after the last nap, an hour past predicted bedtime starts an ongoing auto night.
let evs = [n8], s;
for (let i = 0; i < 10 && (s = autoStep(evs, birth, at(8, 23))); i++) evs.push({ type: 'sleep', start: s.start, end: s.end, data: { kind: s.kind, auto: true } });
assert.equal(evs.at(-1).data.kind, 'night');
assert.equal(evs.at(-1).end, null);
assert.ok(evs.slice(1, -1).every(e => e.data.kind === 'nap' && e.end <= at(8, 23)));
console.log('predict: auto-fill checks passed');

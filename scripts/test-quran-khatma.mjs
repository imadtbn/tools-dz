import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const engine = require('../assets/js/quran-khatma-engine.js');

const standard = engine.buildPlan({ days: 30, khatmas: 1, startPage: 1 });
assert.equal(standard.totalPages, 604);
assert.equal(standard.schedule.length, 30);
assert.equal(standard.schedule.reduce((sum, day) => sum + day.pageCount, 0), 604);
assert.equal(Math.max(...standard.schedule.map(day => day.pageCount)) - Math.min(...standard.schedule.map(day => day.pageCount)), 1);

const twoKhatmas = engine.buildPlan({ days: 30, khatmas: 2 });
assert.equal(twoKhatmas.totalPages, 1208);
assert.equal(twoKhatmas.schedule.reduce((sum, day) => sum + day.prayers.reduce((n, prayer) => n + prayer.pageCount, 0), 0), 1208);

const fromMiddle = engine.buildPlan({ days: 1, khatmas: 1, startPage: 600 });
assert.deepEqual(fromMiddle.schedule[0].segments.map(segment => [segment.fromPage, segment.toPage, segment.khatma]), [
  [600, 604, 1],
  [1, 599, 1]
]);
assert.equal(fromMiddle.schedule[0].pageCount, 604);

const threeKhatmas = engine.buildPlan({ days: 7, khatmas: 3, startPage: 250 });
assert.equal(threeKhatmas.schedule.reduce((sum, day) => sum + day.pageCount, 0), 1812);
for (const day of threeKhatmas.schedule) {
  assert.equal(day.prayers.reduce((sum, prayer) => sum + prayer.pageCount, 0), day.pageCount);
}

const dated = engine.buildPlan({ days: 3, khatmas: 1, startDate: '2026-12-09' });
assert.deepEqual(dated.schedule.map(day => day.date), ['2026-12-09', '2026-12-10', '2026-12-11']);
assert.throws(() => engine.buildPlan({ days: 0 }), RangeError);
assert.throws(() => engine.buildPlan({ startPage: 605 }), RangeError);
assert.throws(() => engine.buildPlan({ khatmas: 1.5 }), RangeError);
assert.throws(() => engine.buildPlan({ startDate: '2026-02-30' }), TypeError);
assert.deepEqual(engine.distribute(11, 5), [3, 2, 2, 2, 2]);
assert.deepEqual(engine.distribute(2, 5), [1, 1, 0, 0, 0]);

console.log('Quran Khatma engine: all calculation tests passed.');

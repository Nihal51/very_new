/** The booking form's day and time choices (lib/when.ts): India time, no time that has passed. */

import assert from 'node:assert/strict';
import test from 'node:test';
import { dayWords, istDay, istStamp, openTimes, timeWords } from '../lib/when.ts';

const at = (ist) => Date.parse(`${ist}:00+05:30`);
const all = (day, now, night) => openTimes(day, now, night).flatMap((g) => g.times);

test('today and tomorrow are India days, whatever the clock of the phone', () => {
  const late = at('2026-12-26T00:10'); // 25 December, 6:40 pm in London
  assert.equal(istStamp(late), '2026-12-26T00:10');
  assert.equal(istDay(late), '2026-12-26');
  assert.equal(istDay(late, 1), '2026-12-27');
  assert.equal(istDay(at('2026-12-31T23:59'), 1), '2027-01-01');
});

test('today offers only the times still to come; other days offer all of them', () => {
  const now = at('2026-12-26T16:00');
  const today = all('2026-12-26', now);
  assert.equal(today[0], '16:30');
  assert.ok(!today.includes('09:00') && !today.includes('16:00'));
  assert.equal(all('2026-12-27', now).length, 48);
  assert.equal(all('2026-12-27', now)[0], '05:00', 'morning first');
  assert.deepEqual(all('2026-12-26', at('2026-12-26T23:40')), [], 'nothing left today');
  assert.deepEqual(all('2026-12-25', now), [], 'a day that has passed');
});

test('a night driver starts between 8 PM and midnight', () => {
  assert.deepEqual(all('2026-12-27', at('2026-12-26T16:00'), true), ['20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30']);
});

test('the day and time are read back in words, with the date', () => {
  const now = at('2026-12-26T16:00');
  assert.equal(dayWords('2026-12-27', 'en', now), 'Tomorrow, Sunday 27 December');
  assert.equal(dayWords('2026-12-27', 'hi', now), 'कल, रविवार 27 दिसंबर');
  assert.equal(dayWords('2027-01-05', 'en', now), 'Tuesday 5 January');
  assert.equal(timeWords('09:00', 'en'), '9:00 AM');
  assert.equal(timeWords('00:30', 'en'), '12:30 AM');
  assert.equal(timeWords('09:00', 'hi'), 'सुबह 9 बजे');
  assert.equal(timeWords('12:30', 'hi'), 'दोपहर 12:30 बजे');
  assert.equal(timeWords('20:00', 'hi'), 'रात 8 बजे');
});

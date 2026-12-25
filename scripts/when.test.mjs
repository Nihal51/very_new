/** The booking form's day and time choices (lib/when.ts): India time, no time that has passed. */

import assert from 'node:assert/strict';
import test from 'node:test';
import { dayWords, istDay, istStamp, openTimes, shortDay, timeWords } from '../lib/when.ts';

const at = (ist) => Date.parse(`${ist}:00+05:30`);
const all = (day, now) => openTimes(day, now).flatMap((g) => g.times.filter((x) => x.open).map((x) => `${g.day}T${x.time}`));

test('today and tomorrow are India days, whatever the clock of the phone', () => {
  const late = at('2026-12-26T00:10'); // 25 December, 6:40 pm in London
  assert.equal(istStamp(late), '2026-12-26T00:10');
  assert.equal(istDay(late), '2026-12-26');
  assert.equal(istDay(late, 1), '2026-12-27');
  assert.equal(istDay(at('2026-12-31T23:59'), 1), '2027-01-01');
});

test('today offers only the hours still to come; after midnight is the next date', () => {
  const now = at('2026-12-26T16:00');
  const today = all('2026-12-26', now);
  assert.equal(today[0], '2026-12-26T17:00');
  assert.equal(today.at(-1), '2026-12-27T03:00');
  assert.equal(all('2026-12-27', now).length, 24);
  assert.equal(all('2026-12-27', now)[0], '2026-12-27T04:00', 'early morning first');
  assert.equal(all('2026-12-31', now).at(-4), '2027-01-01T00:00', 'New Year’s Eve, after midnight: 1 January');
  assert.deepEqual(all('2026-12-26', at('2026-12-26T23:40'))[0], '2026-12-27T00:00');
  assert.deepEqual(openTimes('2026-12-26', now).map((g) => g.id), ['evening', 'night', 'midnight']);
});

test('the day and time are read back in words, with the date', () => {
  const now = at('2026-12-26T16:00');
  assert.equal(dayWords('2026-12-27', 'en', now), 'Tomorrow, Sunday 27 December');
  assert.equal(dayWords('2026-12-27', 'hi', now), 'कल, रविवार 27 दिसंबर');
  assert.equal(dayWords('2027-01-05', 'en', now), 'Tuesday 5 January');
  assert.equal(shortDay('2026-12-27', 'en'), 'Sun 27 Dec');
  assert.equal(shortDay('2026-12-27', 'hi'), 'रवि 27 दिसंबर');
  assert.equal(timeWords('09:00', 'en'), '9:00 AM');
  assert.equal(timeWords('00:30', 'en'), '12:30 AM');
  assert.equal(timeWords('09:00', 'hi'), 'सुबह 9 बजे');
  assert.equal(timeWords('12:30', 'hi'), 'दोपहर 12:30 बजे');
  assert.equal(timeWords('20:00', 'hi'), 'रात 8 बजे');
});

/** The booking form's day and time choices (lib/when.ts): India time, no time that has passed. */

import assert from 'node:assert/strict';
import test from 'node:test';
import { dayWords, firstTime, istDay, istStamp, shortDay, stampOf, timeWords } from '../lib/when.ts';

const at = (ist) => Date.parse(`${ist}:00+05:30`);

test('today and tomorrow are India days, whatever the clock of the phone', () => {
  const late = at('2026-12-26T00:10'); // 25 December, 6:40 pm in London
  assert.equal(istStamp(late), '2026-12-26T00:10');
  assert.equal(istDay(late), '2026-12-26');
  assert.equal(istDay(late, 1), '2026-12-27');
  assert.equal(istDay(at('2026-12-31T23:59'), 1), '2027-01-01');
});

test('a time picked for a day; after midnight is that night, so the next date', () => {
  const now = at('2026-12-26T16:20');
  assert.equal(stampOf('2026-12-27', '17:30', now), '2026-12-27T17:30');
  assert.equal(stampOf('2026-12-27', '04:00', now), '2026-12-27T04:00', 'an early start is that morning');
  assert.equal(stampOf('2026-12-31', '01:00', now), '2027-01-01T01:00', 'New Year’s Eve, 1 AM');
  assert.equal(stampOf('2026-12-26', '00:30', now), '2026-12-27T00:30', 'tonight');
  assert.equal(stampOf('2026-12-26', '02:00', at('2026-12-26T01:10')), '2026-12-26T02:00', 'in an hour');
  assert.equal(stampOf('2026-12-26', '01:00', at('2026-12-26T01:10')), '2026-12-26T01:00', 'has passed: refused, not moved to tomorrow');
  assert.equal(firstTime('2026-12-27', now), '09:00');
  assert.equal(firstTime('2026-12-26', now), '17:00');
  assert.equal(firstTime('2026-12-26', at('2026-12-26T23:10')), '00:00');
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

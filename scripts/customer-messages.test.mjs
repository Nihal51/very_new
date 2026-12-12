/**
 * The one-tap "driver assigned" WhatsApp from /admin, in both languages.
 * Imports the TypeScript file directly (Node strips the types).
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { driverAssignedMessage, reviewLink, reviewRequestMessage } from '../lib/customer-messages.ts';

const input = {
  customerName: 'Ramesh Kumar Sahu',
  bookingRef: 'DB-1042',
  driverName: 'Suresh Verma',
  when: 'Thu, 8 Oct, 3:30 pm',
  pickup: 'Shankar Nagar, Raipur',
  helpPhone: '+91 91114 73929',
};

test('English: everything the customer needs, nothing more — never the driver’s number (25 Nov 2026)', () => {
  assert.equal(
    driverAssignedMessage(input, 'en'),
    [
      'Hello Ramesh,',
      'Your DriveBuddy driver for booking DB-1042 is confirmed.',
      '',
      'Driver: Suresh Verma',
      'Time: Thu, 8 Oct, 3:30 pm',
      'Pickup: Shankar Nagar, Raipur',
      '',
      'Suresh will call you before reaching. For anything about your driver or the booking, call or WhatsApp DriveBuddy on +91 91114 73929.',
      '— DriveBuddy',
    ].join('\n'),
  );
});

test('Hindi carries the same details', () => {
  const text = driverAssignedMessage(input, 'hi');
  for (const part of ['नमस्ते Ramesh,', 'DB-1042', 'Suresh Verma', 'Thu, 8 Oct, 3:30 pm', 'Shankar Nagar, Raipur', '+91 91114 73929']) {
    assert.ok(text.includes(part), part);
  }
  assert.ok(!text.includes('98933') && !text.includes('मोबाइल'), 'no driver number');
});

test('a booking not numbered yet still reads naturally', () => {
  assert.ok(driverAssignedMessage({ ...input, bookingRef: '' }, 'en').includes('Your DriveBuddy driver is confirmed.'));
});

test('the review request links to the booking city’s review page', () => {
  const m = { customerName: 'Ramesh Kumar Sahu', city: 'Bhilai', siteUrl: 'https://thedrivebuddy.in/' };
  assert.equal(
    reviewRequestMessage(m, 'en'),
    [
      'Hello Ramesh,',
      'Thank you for choosing DriveBuddy. How was your trip?',
      '',
      'Please share your experience in a quick Google review — it takes a minute and helps other families find a safe driver:',
      'https://thedrivebuddy.in/review/bhilai/',
      '— DriveBuddy',
    ].join('\n'),
  );
  const hi = reviewRequestMessage(m, 'hi');
  for (const part of ['नमस्ते Ramesh,', 'Google', 'https://thedrivebuddy.in/review/bhilai/']) assert.ok(hi.includes(part), part);
  // Never only the happy ones (Google's review policy).
  assert.ok(!/happy|satisfied|5 star|five star/i.test(reviewRequestMessage(m, 'en')));
});

test('a booking without a city goes to the main (Raipur) review page', () => {
  assert.equal(reviewLink('https://thedrivebuddy.in', ' '), 'https://thedrivebuddy.in/review/raipur/');
  assert.equal(reviewLink('https://thedrivebuddy.in', 'Other place in Chhattisgarh'), 'https://thedrivebuddy.in/review/raipur/');
  assert.equal(reviewLink('https://thedrivebuddy.in', 'Janjgir-Champa'), 'https://thedrivebuddy.in/review/janjgir-champa/');
});

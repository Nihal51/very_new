/**
 * firestore.rules, exercised against the real Firestore emulator.
 *
 *     cd tests/rules && npm install && npm test     (needs Java 11+)
 *
 * Each role — guest, logged-in customer, a different customer, admin — tries both
 * what it should be able to do and what it must not. A rules change that opens a
 * hole fails here before it can be deployed.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
  deleteField,
  runTransaction,
} from 'firebase/firestore';

let env;

const booking = (extra = {}) => ({
  name: 'Ramesh Sahu',
  phone: '9111473929',
  city: 'Raipur',
  package: '3-hours-600',
  pickup: 'Shankar Nagar, Raipur',
  preferredTime: '',
  notes: '',
  createdAt: serverTimestamp(),
  status: 'new',
  source: 'website',
  ...extra,
});

const driverApp = () => ({
  name: 'Suresh Verma',
  phone: '9893302783',
  city: 'Bhilai',
  experienceYears: 7,
  licence: 'lmv',
  about: '',
  createdAt: serverTimestamp(),
  status: 'new',
  source: 'website',
});

const guest = () => env.unauthenticatedContext().firestore();
const customer = (uid = 'cust1') => env.authenticatedContext(uid, { phone_number: '+919111473929' }).firestore();
const admin = () =>
  env.authenticatedContext('admin1', { email: 'owner@example.com', email_verified: true }).firestore();
const notAdmin = () =>
  env.authenticatedContext('google1', { email: 'someone@example.com', email_verified: true }).firestore();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-drivebuddy',
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  // The robot's setup() writes this; rules look it up for every admin action.
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'admins', 'owner@example.com'), { email: 'owner@example.com' }));
});

/** Seed a booking with the rules switched off, as the Cloud Function would leave it. */
async function seedBooking(id, extra = {}) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'bookings', id), {
      ...booking(),
      createdAt: new Date(),
      ref: 'DB-1001',
      ...extra,
    });
  });
}

describe('bookings — creating', () => {
  test('a guest can book', () => assertSucceeds(addDoc(collection(guest(), 'bookings'), booking())));

  test('a logged-in customer can book with their own uid', () =>
    assertSucceeds(addDoc(collection(customer(), 'bookings'), booking({ customerUid: 'cust1' }))));

  test("nobody can tag a booking with someone else's uid", async () => {
    await assertFails(addDoc(collection(customer(), 'bookings'), booking({ customerUid: 'cust2' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ customerUid: 'cust1' })));
  });

  test('the exact pickup spot is optional, and must be a real place in India', async () => {
    const add = (extra) => addDoc(collection(guest(), 'bookings'), booking(extra));
    await assertSucceeds(add({ pickupGeo: { lat: 21.251384, lng: 81.629641, acc: 15 } }));
    // A pin placed by hand has no accuracy.
    await assertSucceeds(add({ pickupGeo: { lat: 21.25, lng: 81.63 } }));
    // London.
    await assertFails(add({ pickupGeo: { lat: 51.5, lng: -0.12 } }));
    await assertFails(add({ pickupGeo: { lat: '21.25', lng: 81.63 } }));
    await assertFails(add({ pickupGeo: { lat: 21.25 } }));
    await assertFails(add({ pickupGeo: { lat: 21.25, lng: 81.63, acc: -1 } }));
    await assertFails(add({ pickupGeo: { lat: 21.25, lng: 81.63, name: 'home' } }));
    await assertFails(add({ pickupGeo: 'Shankar Nagar' }));
  });

  test('a booking cannot arrive already handled, numbered or with extra fields', async () => {
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ status: 'confirmed' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ ref: 'DB-9999' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ isAdmin: true })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ createdAt: new Date(2020, 0, 1) })));
  });

  test('the mobile app books with source "app"; any other source is refused', async () => {
    await assertSucceeds(addDoc(collection(guest(), 'bookings'), booking({ source: 'app' })));
    await assertSucceeds(addDoc(collection(customer(), 'bookings'), booking({ source: 'app', customerUid: 'cust1' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ source: 'admin' })));
  });

  test('a number blocked by an admin can no longer book or apply', async () => {
    await assertSucceeds(
      setDoc(doc(admin(), 'blocked', '9111473929'), { reason: 'spam', by: 'admin1', at: serverTimestamp() }),
    );
    await assertFails(addDoc(collection(guest(), 'bookings'), booking()));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ source: 'app' })));
    await assertFails(addDoc(collection(guest(), 'drivers'), { ...driverApp(), phone: '9111473929' }));
    await assertSucceeds(addDoc(collection(guest(), 'bookings'), booking({ phone: '9876543210' })));
    await assertSucceeds(deleteDoc(doc(admin(), 'blocked', '9111473929')));
    await assertSucceeds(addDoc(collection(guest(), 'bookings'), booking()));
  });

  test('only an admin can see or change the blocked list', async () => {
    const entry = { reason: 'spam', by: 'google1', at: serverTimestamp() };
    await assertFails(setDoc(doc(notAdmin(), 'blocked', '9111473929'), entry));
    await assertFails(setDoc(doc(guest(), 'blocked', '9111473929'), entry));
    await assertFails(setDoc(doc(admin(), 'blocked', 'not-a-number'), { ...entry, by: 'admin1' }));
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'blocked', '9111473929'), { reason: 'x' }));
    await assertFails(getDoc(doc(customer(), 'blocked', '9111473929')));
    await assertSucceeds(getDoc(doc(admin(), 'blocked', '9111473929')));
  });

  test('12 hours in the city can be booked; an unknown package still cannot', async () => {
    await assertSucceeds(addDoc(collection(guest(), 'bookings'), booking({ package: 'local-12-hours' })));
    await assertSucceeds(addDoc(collection(customer(), 'bookings'), booking({ package: 'local-12-hours', customerUid: 'cust1', source: 'app' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ package: 'local-24-hours' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ package: '12-hours' })));
  });

  test('bad phone, city or package is refused', async () => {
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ phone: '12345' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ city: 'Mumbai' })));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ package: 'free-ride' })));
  });

  test('a book-ahead town is a pickup city too', async () => {
    await assertSucceeds(addDoc(collection(guest(), 'bookings'), booking({ city: 'Korba' })));
    await assertSucceeds(addDoc(collection(guest(), 'bookings'), booking({ city: 'Janjgir-Champa' })));
    await assertSucceeds(addDoc(collection(guest(), 'bookings'), booking({ city: 'Other place in Chhattisgarh' })));
  });

  const trip = (extra = {}) => ({
    to: 'Delhi', destId: 'delhi', kind: 'one-way', km: 1214, days: 3, returnHours: 11, estFrom: 5550, estTo: 6150, ...extra,
  });

  test('an outstation trip or one-way drop can carry its trip and estimate', async () => {
    const db = guest();
    await assertSucceeds(addDoc(collection(db, 'bookings'), booking({ package: 'one-way-drop', trip: trip() })));
    await assertSucceeds(
      addDoc(collection(db, 'bookings'), booking({ package: 'outstation', trip: trip({ kind: 'round', days: 6, returnHours: 0 }) })),
    );
    // A place not in the list: no km, no estimate.
    await assertSucceeds(
      addDoc(collection(db, 'bookings'), booking({ package: 'one-way-drop', trip: trip({ to: 'Jaipur', destId: '', km: 0, returnHours: 0, estFrom: 0, estTo: 0 }) })),
    );
    // Optional: older app versions send no trip.
    await assertSucceeds(addDoc(collection(db, 'bookings'), booking({ package: 'one-way-drop' })));
  });

  test('a place from the list of all India (not one of ours): its "Name, State", no id, the km from the map', async () => {
    const db = guest();
    // Raipur → Gaya: 524 km straight × 1.3 = 681 km; the drive 2,838.25 + a night on the road 300 → 3,150 (v4).
    const gaya = trip({ to: 'Gaya, Bihar', destId: '', km: 681, days: 2, returnHours: 15, estFrom: 3150, estTo: 3150 });
    await assertSucceeds(addDoc(collection(db, 'bookings'), booking({ package: 'one-way-drop', trip: gaya })));
    await assertSucceeds(addDoc(collection(db, 'bookings'), booking({ package: 'outstation', trip: { ...gaya, kind: 'round', days: 3, returnHours: 0 } })));
    // The longest label the form makes is 60 characters; more is refused.
    await assertSucceeds(addDoc(collection(db, 'bookings'), booking({ package: 'one-way-drop', trip: { ...gaya, to: 'A'.repeat(60) } })));
    await assertFails(addDoc(collection(db, 'bookings'), booking({ package: 'one-way-drop', trip: { ...gaya, to: 'A'.repeat(61) } })));
    // Leh, about 1,940 km: still inside the km check.
    await assertSucceeds(addDoc(collection(db, 'bookings'), booking({ package: 'one-way-drop', trip: { ...gaya, to: 'Leh, Ladakh', km: 1937 } })));
  });

  test('a trip must match its package and stay in shape', async () => {
    const db = guest();
    const bad = (pkg, t) => assertFails(addDoc(collection(db, 'bookings'), booking({ package: pkg, trip: t })));
    await bad('3-hours-600', trip()); // only trip packages
    await bad('outstation', trip()); // outstation is a round trip
    await bad('one-way-drop', trip({ kind: 'round', returnHours: 0 }));
    await bad('outstation', trip({ kind: 'round', returnHours: 3 })); // the driver comes back with the customer
    await bad('one-way-drop', trip({ returnHours: 2.5 }));
    await bad('one-way-drop', trip({ days: 0 }));
    await bad('one-way-drop', trip({ days: 1.5 }));
    await bad('one-way-drop', trip({ estFrom: 3000, estTo: 2000 }));
    await bad('one-way-drop', trip({ destId: 'Nagpur!' }));
    await bad('one-way-drop', trip({ driverCost: 1000 }));
    const { km: _km, ...noKm } = trip();
    await bad('one-way-drop', noKm);
  });
});

describe('bookings — reading', () => {
  test('guests and non-admin Google accounts cannot read any booking', async () => {
    await seedBooking('b1');
    await assertFails(getDoc(doc(guest(), 'bookings', 'b1')));
    await assertFails(getDoc(doc(notAdmin(), 'bookings', 'b1')));
    await assertFails(getDocs(collection(guest(), 'bookings')));
  });

  test('a customer reads only their own bookings', async () => {
    await seedBooking('mine', { customerUid: 'cust1' });
    await seedBooking('theirs', { customerUid: 'cust2' });
    await seedBooking('guest-made');
    const db = customer('cust1');
    await assertSucceeds(getDoc(doc(db, 'bookings', 'mine')));
    await assertFails(getDoc(doc(db, 'bookings', 'theirs')));
    await assertFails(getDoc(doc(db, 'bookings', 'guest-made')));
    await assertSucceeds(
      getDocs(query(collection(db, 'bookings'), where('customerUid', '==', 'cust1'), orderBy('createdAt', 'desc'))),
    );
    await assertFails(getDocs(collection(db, 'bookings')));
  });

  test('an admin reads everything', async () => {
    await seedBooking('b1');
    await assertSucceeds(getDocs(query(collection(admin(), 'bookings'), orderBy('createdAt', 'desc'))));
  });
});

describe('bookings — admin workflow', () => {
  const stamp = (extra) => ({ ...extra, updatedAt: serverTimestamp(), updatedBy: 'admin1' });

  test('an admin confirms, assigns a driver and completes, with a timeline entry each time', async () => {
    await seedBooking('b1');
    const db = admin();
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', 'b1'), stamp({ status: 'confirmed' }));
    batch.set(doc(collection(db, 'bookings', 'b1', 'events')), {
      type: 'status',
      from: 'new',
      to: 'confirmed',
      note: '',
      by: 'owner@example.com',
      at: serverTimestamp(),
    });
    await assertSucceeds(batch.commit());

    await assertSucceeds(
      updateDoc(
        doc(db, 'bookings', 'b1'),
        stamp({ status: 'assigned', assignedDriver: { id: 'd1', name: 'Suresh Verma', phone: '9893302783' } }),
      ),
    );
    await assertSucceeds(updateDoc(doc(db, 'bookings', 'b1'), stamp({ status: 'completed' })));
  });

  test('even an admin cannot rewrite the customer, the reference or an unknown status', async () => {
    await seedBooking('b1');
    const db = admin();
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ phone: '9000000000' })));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ ref: 'DB-1' })));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ status: 'paid' })));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), { status: 'confirmed', updatedAt: serverTimestamp(), updatedBy: 'someone-else' }));
    // Internal notes go to the admin-only timeline, never onto the booking the customer can read.
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ adminNote: 'difficult customer' })));
    await assertFails(deleteDoc(doc(db, 'bookings', 'b1')));
  });

  const agreed = (extra = {}) => ({
    amount: 3 * 1550 + 1200 + 650, dayRate: 1550, days: 3, returnHours: 11, returnHourRate: 120, returnCharge: 1200, extraHours: 0, extraHourRate: 120, ticket: 650,
    at: serverTimestamp(), ...extra,
  });

  test('an admin saves the agreed price; the cost and profit go only in the timeline', async () => {
    await seedBooking('b1', { package: 'one-way-drop', customerUid: 'cust1' });
    const db = admin();
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', 'b1'), stamp({ quote: agreed() }));
    batch.set(doc(collection(db, 'bookings', 'b1', 'events')), {
      type: 'quote', from: null, to: null, note: 'Driver cost and profit here', by: 'owner@example.com', at: serverTimestamp(),
    });
    await assertSucceeds(batch.commit());
    // A later status change leaves the quote alone.
    await assertSucceeds(updateDoc(doc(db, 'bookings', 'b1'), stamp({ status: 'confirmed' })));
    // The customer sees the price.
    const seen = await getDoc(doc(customer('cust1'), 'bookings', 'b1'));
    if (seen.data().quote.amount !== 6500) throw new Error('customer should see the agreed amount');
  });

  test('a quote cannot hide a cost, add up wrong or be backdated', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: agreed({ driverCost: 1300 }) })));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: agreed({ amount: 9999 }) })));
    // The daily maximum can lower the return charge, never raise it above hours × rate.
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: agreed({ returnCharge: 2000, amount: 3 * 1550 + 2000 + 650 }) })));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: agreed({ at: new Date(2020, 0, 1) }) })));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 'b1'), { quote: agreed() }));
  });

  test('the way home: more than 6 h left over is a full day — allowed; more than a day per 24 h is not', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    // 8 h home = a full day, ₹1,200 (more than 8 × ₹120).
    await assertSucceeds(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: agreed({ returnHours: 8, returnCharge: 1200, amount: 3 * 1550 + 1200 + 650 }) })));
    // 8 h can never cost two days.
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: agreed({ returnHours: 8, returnCharge: 2400, amount: 3 * 1550 + 2400 + 650 }) })));
  });

  test('a drive shorter than a day: 0 full days, the driving hours priced by the hour', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    // Raipur → Nagpur: 6 driving hours + 6 hours home, ₹120 each.
    const short = agreed({ days: 0, extraHours: 6, returnHours: 6, returnCharge: 720, ticket: 0, amount: 6 * 120 + 720 });
    await assertSucceeds(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: short })));
    // But not nothing at all.
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: { ...short, extraHours: 0, amount: 720 } })));
  });

  test('a drive shorter than a day at the short-drive price: ₹600 for 3 h, then ₹120 an hour (29 Oct 2026)', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    const save = (q) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: q }));
    // Raipur → Nagpur: 6 h of driving = ₹600 + 3 × ₹120 = ₹960, plus 6 h home (₹720).
    const short = agreed({ days: 0, extraHours: 6, extraCharge: 960, returnHours: 6, returnCharge: 720, ticket: 0, amount: 960 + 720 });
    await assertSucceeds(save(short));
    // The amount must use that charge, not hours × rate…
    await assertFails(save({ ...short, amount: 6 * 120 + 720 }));
    // …never more than a day…
    await assertFails(save({ ...short, extraCharge: 1600, amount: 1600 + 720 }));
    // …and with full days, the extra hours stay hours × rate.
    await assertFails(save(agreed({ extraHours: 2, extraCharge: 600, amount: 3 * 1550 + 1200 + 600 + 650 })));
  });

  test('a route price: one day at the price, his way home included (1 Nov 2026)', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    const save = (q) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: q }));
    // Raipur → Delhi: ₹5,800 for 1,214 km, about 60 h away; the ticket on top.
    const route = agreed({
      days: 1, dayRate: 5800, returnHours: 0, returnCharge: 0, extraHours: 0, awayHours: 60, km: 1214,
      ticket: 0, amount: 5800,
    });
    await assertSucceeds(save(route));
    await assertSucceeds(save({ ...route, ticket: 1200, amount: 5800 + 1200 }));
    // Nothing else may be charged on top, and it must add up.
    await assertFails(save({ ...route, returnHours: 24, returnCharge: 1200, amount: 7000 }));
    await assertFails(save({ ...route, days: 3, amount: 3 * 5800 }));
    await assertFails(save({ ...route, extraHours: 2, amount: 5800 + 240 }));
    await assertFails(save({ ...route, amount: 6000 }));
    await assertFails(save({ ...route, awayHours: 0 }));
    await assertFails(save({ ...route, km: -5 }));
  });

  test('a long one-way drop agreed under v2: driving days, then his way home by the hour, at most a day each 24 h (still accepted)', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    const save = (q) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: q }));
    // Raipur → Ranchi: 1 driving day × ₹1,600 + home in about 10 h 41 m → 11 h × ₹160, at most ₹1,600.
    const ranchi = agreed({
      dayRate: 1600, days: 1, returnHours: 11, returnHourRate: 160, returnCharge: 1600,
      extraHours: 0, extraHourRate: 0, extraCharge: 0, km: 616, ticket: 0, amount: 3200,
    });
    await assertSucceeds(save(ranchi));
    await assertSucceeds(save({ ...ranchi, ticket: 650, amount: 3200 + 650 }));
    // Raipur → Bengaluru: 3 driving days + home 35 h (a day + 11 h, at most a day) = 4,800 + 3,200.
    await assertSucceeds(save({ ...ranchi, days: 3, returnHours: 35, returnCharge: 3200, km: 1370, amount: 8000 }));
    // Never more than a day for the 11 hours left over, and it must add up.
    await assertFails(save({ ...ranchi, returnCharge: 2400, amount: 1600 + 2400 }));
    await assertFails(save({ ...ranchi, amount: 3000 }));
  });

  test('a long one-way drop by the km (24 Nov 2026, v3): the drive, his way home by the hour, the round-off or the minimum', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    const save = (q) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: q }));
    // Raipur → Ranchi: 616 km × ₹3 = ₹1,848 + home 11 h × ₹100 = ₹1,100 → ₹2,948, to the nearest ₹50: +2 → ₹2,950.
    const ranchi = agreed({
      dayRate: 1848, days: 1, returnHours: 11, returnHourRate: 100, returnCharge: 1100,
      extraHours: 0, extraHourRate: 0, extraCharge: 0, km: 616, kmRate: 3, minimum: 1500, adjust: 2, ticket: 0, amount: 2950,
    });
    await assertSucceeds(save(ranchi));
    await assertSucceeds(save({ ...ranchi, ticket: 650, amount: 2950 + 650 }));
    // Raipur → Ambikapur: 334 km × ₹3 = ₹1,002 + 9 h × ₹100 = ₹1,902 → −2 → ₹1,900.
    await assertSucceeds(save({ ...ranchi, dayRate: 1002, km: 334, returnHours: 9, returnCharge: 900, adjust: -2, amount: 1900 }));
    // Raipur → Bengaluru: 4,110 + home 35 h (₹1,500 + 11 × ₹100) = 6,710 → −10 → ₹6,700 (more than 10 hours' worth a day: by the km, each hour at most).
    await assertSucceeds(save({ ...ranchi, dayRate: 4110, km: 1370, returnHours: 35, returnCharge: 2600, adjust: -10, amount: 6700 }));
    // The minimum: 170 km × ₹3 = ₹510 + 3 h = ₹300 → ₹810, topped up to ₹1,500.
    const small = { ...ranchi, dayRate: 510, km: 170, returnHours: 3, returnCharge: 300, adjust: 690, amount: 1500 };
    await assertSucceeds(save(small));
    await assertSucceeds(save({ ...small, ticket: 400, amount: 1900 }));
    // A top-up must land exactly on the minimum; a big "adjust" otherwise is refused.
    await assertFails(save({ ...small, adjust: 790, amount: 1600 }));
    await assertFails(save({ ...ranchi, adjust: 302, amount: 3250 }));
    // The way home never more than each hour at the rate; the drive exactly km × kmRate; one "day"; it must add up.
    await assertFails(save({ ...ranchi, returnCharge: 1200, adjust: -98, amount: 2950 }));
    await assertFails(save({ ...ranchi, dayRate: 1900, adjust: -50, amount: 2950 }));
    await assertFails(save({ ...ranchi, days: 2, amount: 1848 * 2 + 1100 + 2 }));
    await assertFails(save({ ...ranchi, amount: 3000 }));
    await assertFails(save({ ...ranchi, extraHours: 2, extraHourRate: 100, extraCharge: 200, amount: 3150 }));
    await assertFails(save({ ...ranchi, awayHours: 30 }));
    // minimum and adjust only with a price a km; and not without them.
    const { kmRate: _k, ...noRate } = ranchi;
    await assertFails(save(noRate));
    const { minimum: _m, ...noMinimum } = ranchi;
    await assertFails(save(noMinimum));
    const { adjust: _a, ...noAdjust } = ranchi;
    await assertFails(save({ ...noAdjust, amount: 2948 }));
  });

  test('a long one-way drop, v4 (24 Nov 2026): the drive, the nights, his wait for the train, the round-off or the minimum', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    const db = admin();
    const save = (q) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ quote: q }));
    // Raipur → Ranchi: drive 2,627 + wait about 10¾ h → 7 h × ₹100 = ₹700 → 3,327, to the nearest ₹50: +23 → ₹3,350.
    const ranchi = agreed({
      dayRate: 2627, days: 1, returnHours: 0, returnHourRate: 0, returnCharge: 0, extraHours: 0, extraHourRate: 0, extraCharge: 0,
      km: 616, nights: 0, nightRate: 300, waitHours: 7, waitHourRate: 100, waitCharge: 700, minimum: 1500, adjust: 23, ticket: 0, amount: 3350,
    });
    await assertSucceeds(save(ranchi));
    await assertSucceeds(save({ ...ranchi, ticket: 650, amount: 3350 + 650 }));
    // Raipur → Bengaluru: drive 5,078 (5,077.50) + 2 nights × ₹300 + 5 h wait = 6,178 → +22 → ₹6,200.
    await assertSucceeds(save({ ...ranchi, dayRate: 5078, km: 1370, nights: 2, waitHours: 5, waitCharge: 500, adjust: 22, amount: 6200 }));
    // His wait at its most: 12 h × ₹100 = ₹1,200 (and 20 h waited still ₹1,200).
    await assertSucceeds(save({ ...ranchi, waitHours: 20, waitCharge: 1200, adjust: -27, amount: 2627 + 1200 - 27 }));
    // The minimum: a drive of 1,502.50 (201 km) → 1,503 − 3 = ₹1,500.
    await assertSucceeds(save({ ...ranchi, dayRate: 1503, km: 201, waitHours: 0, waitCharge: 0, adjust: -3, amount: 1500 }));
    // Never more for the wait than its hours at the rate; no stops on a quote; no way home or extra hours; it must add up.
    await assertFails(save({ ...ranchi, waitCharge: 800, adjust: -77, amount: 3350 }));
    await assertFails(save({ ...ranchi, stopsHours: 1, stopsHourRate: 100, stopsCharge: 100, adjust: -77, amount: 3350 }));
    await assertFails(save({ ...ranchi, returnHours: 1, returnHourRate: 100, returnCharge: 100, adjust: -77, amount: 3350 }));
    await assertFails(save({ ...ranchi, extraHours: 1, extraHourRate: 100, extraCharge: 100, adjust: -77, amount: 3350 }));
    await assertFails(save({ ...ranchi, days: 2, amount: 2627 * 2 + 700 + 23 }));
    await assertFails(save({ ...ranchi, amount: 3400 }));
    await assertFails(save({ ...ranchi, adjust: 223, amount: 3550 }));
    await assertFails(save({ ...ranchi, nights: 1.5 }));
    // The fields go together: nightRate says v4; v4 is not also v3.
    const { nightRate: _n, ...noRate } = ranchi;
    await assertFails(save({ ...noRate, amount: 3350 }));
    const { waitHours: _w, ...noWait } = ranchi;
    await assertFails(save(noWait));
    await assertFails(save({ ...ranchi, kmRate: 3 }));
  });

  test('customers and guests cannot change a booking', async () => {
    await seedBooking('b1', { customerUid: 'cust1' });
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 'b1'), { status: 'cancelled' }));
    await assertFails(updateDoc(doc(guest(), 'bookings', 'b1'), { status: 'cancelled' }));
  });

  test('the timeline is append-only and admin-only', async () => {
    await seedBooking('b1');
    const event = { type: 'note', from: null, to: null, note: 'Called, no answer', by: 'owner@example.com', at: serverTimestamp() };
    await assertSucceeds(setDoc(doc(admin(), 'bookings', 'b1', 'events', 'e1'), event));
    await assertFails(updateDoc(doc(admin(), 'bookings', 'b1', 'events', 'e1'), { note: 'edited' }));
    await assertFails(setDoc(doc(customer(), 'bookings', 'b1', 'events', 'e2'), { ...event, by: 'x' }));
  });
});

describe('trip links and the final bill', () => {
  const KEY = 'Ab3dEf6hJk9mNp2qRs5tUv8wXy';
  const stamp = (extra) => ({ ...extra, updatedAt: serverTimestamp(), updatedBy: 'admin1' });
  const link = (extra = {}) => ({
    bookingId: 'b1', ref: 'DB-1001', to: 'Bengaluru', kind: 'one-way', nonstop: true, driverName: 'Suresh Verma',
    closed: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), by: 'admin1', ...extra,
  });
  const tap = (step, extra = {}) => ({
    [`${step}At`]: serverTimestamp(), [`${step}Phone`]: new Date(), updatedAt: serverTimestamp(), ...extra,
  });
  async function seedLink(extra = {}) {
    await seedBooking('b1', { package: 'one-way-drop', customerUid: 'cust1', status: 'assigned' });
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), 'tripLinks', KEY), { ...link(), createdAt: new Date(), updatedAt: new Date(), ...extra }),
    );
  }

  test('only an admin makes a link, for a real booking, with a long random key', async () => {
    await seedBooking('b1', { package: 'one-way-drop' });
    await assertFails(setDoc(doc(guest(), 'tripLinks', KEY), link({ by: 'x' })));
    await assertFails(setDoc(doc(notAdmin(), 'tripLinks', KEY), link({ by: 'google1' })));
    await assertFails(setDoc(doc(admin(), 'tripLinks', 'short1'), link()));
    await assertFails(setDoc(doc(admin(), 'tripLinks', KEY), link({ bookingId: 'nope' })));
    await assertFails(setDoc(doc(admin(), 'tripLinks', KEY), link({ startAt: serverTimestamp() })));
    await assertSucceeds(setDoc(doc(admin(), 'tripLinks', KEY), link()));
  });

  test('anyone with the key can open it; nobody but an admin can list them', async () => {
    await seedLink();
    await assertSucceeds(getDoc(doc(guest(), 'tripLinks', KEY)));
    await assertFails(getDocs(collection(guest(), 'tripLinks')));
    await assertFails(getDocs(query(collection(customer('cust1'), 'tripLinks'), where('bookingId', '==', 'b1'))));
    await assertSucceeds(getDocs(query(collection(admin(), 'tripLinks'), where('bookingId', '==', 'b1'))));
  });

  test('the driver taps start → drop → home, each once, in order, at the server time', async () => {
    await seedLink();
    const ref = doc(guest(), 'tripLinks', KEY);
    await assertFails(updateDoc(ref, tap('drop')));
    await assertFails(updateDoc(ref, tap('home')));
    await assertSucceeds(updateDoc(ref, tap('start', { startLoc: { lat: 21.25, lng: 81.63, acc: 20 } })));
    await assertFails(updateDoc(ref, tap('start')));
    await assertFails(updateDoc(ref, tap('home')));
    await assertSucceeds(updateDoc(ref, tap('drop')));
    await assertSucceeds(updateDoc(ref, tap('home')));
    await assertFails(updateDoc(ref, tap('home')));
  });

  test('one-way: Boarded the train between Car dropped and Home — once, after the drop, never after home', async () => {
    await seedLink();
    const ref = doc(guest(), 'tripLinks', KEY);
    await assertSucceeds(updateDoc(ref, tap('start')));
    await assertFails(updateDoc(ref, tap('board')));
    await assertSucceeds(updateDoc(ref, tap('drop')));
    await assertSucceeds(updateDoc(ref, tap('board', { boardLoc: { lat: 23.35, lng: 85.33, acc: 30 } })));
    await assertFails(updateDoc(ref, tap('board')));
    await assertSucceeds(updateDoc(ref, tap('home')));
    // By bus: Home without Boarded, and no Boarded after Home.
    await seedLink();
    await assertSucceeds(updateDoc(ref, tap('start')));
    await assertSucceeds(updateDoc(ref, tap('drop')));
    await assertSucceeds(updateDoc(ref, tap('home')));
    await assertFails(updateDoc(ref, tap('board')));
    // A round trip has no train home to board.
    await seedLink({ kind: 'round' });
    await assertSucceeds(updateDoc(ref, tap('start')));
    await assertFails(updateDoc(ref, tap('board')));
    // The office corrects Boarded in order.
    await seedLink();
    const fix = (extra) => updateDoc(doc(admin(), 'tripLinks', KEY), { ...extra, updatedAt: serverTimestamp(), by: 'admin1' });
    const at = (h) => new Date(Date.UTC(2026, 10, 25, 2) + h * 3600_000);
    await assertSucceeds(fix({ startAt: at(0), dropAt: at(12), boardAt: at(14), homeAt: at(24) }));
    await assertFails(fix({ boardAt: at(11) }));
    await assertFails(fix({ boardAt: at(30) }));
  });

  test('a round trip has no drop: start → home', async () => {
    await seedLink({ kind: 'round' });
    const ref = doc(guest(), 'tripLinks', KEY);
    await assertSucceeds(updateDoc(ref, tap('start')));
    await assertFails(updateDoc(ref, tap('drop')));
    await assertSucceeds(updateDoc(ref, tap('home')));
  });

  test('a tap cannot pick its own time, change the trip or carry anything else', async () => {
    await seedLink();
    const ref = doc(guest(), 'tripLinks', KEY);
    await assertFails(updateDoc(ref, { ...tap('start'), startAt: new Date(Date.now() - 3600_000) }));
    await assertFails(updateDoc(ref, { ...tap('start'), startPhone: new Date(Date.now() + 3600_000) }));
    await assertFails(updateDoc(ref, { ...tap('start'), startPhone: new Date(Date.now() - 2 * 86_400_000) }));
    await assertFails(updateDoc(ref, { startAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, tap('start', { nonstop: false })));
    await assertFails(updateDoc(ref, tap('start', { closed: true })));
    await assertFails(updateDoc(ref, tap('start', { startLoc: { lat: 500, lng: 81, acc: 1 } })));
    await assertFails(updateDoc(ref, tap('start', { note: 'hi' })));
    await assertFails(deleteDoc(ref));
  });

  test('a closed link takes no more taps', async () => {
    await seedLink({ closed: true });
    await assertFails(updateDoc(doc(guest(), 'tripLinks', KEY), tap('start')));
  });

  test('an admin corrects a time, switches day and night and closes the link — in order, never null', async () => {
    await seedLink();
    const ref = doc(admin(), 'tripLinks', KEY);
    const at = (h) => new Date(Date.UTC(2026, 9, 29, 2) + h * 3600_000);
    const fix = (extra) => ({ ...extra, updatedAt: serverTimestamp(), by: 'admin1' });
    await assertSucceeds(updateDoc(ref, fix({ startAt: at(0), dropAt: at(29), homeAt: at(67), nonstop: false })));
    await assertFails(updateDoc(ref, fix({ dropAt: at(70) })));
    await assertFails(updateDoc(ref, fix({ homeAt: null })));
    await assertFails(updateDoc(ref, fix({ bookingId: 'b2' })));
    await assertFails(updateDoc(ref, { startAt: at(1), updatedAt: serverTimestamp(), by: 'someone-else' }));
    await assertFails(updateDoc(doc(notAdmin(), 'tripLinks', KEY), fix({ startAt: at(1), by: 'google1' })));
    await assertSucceeds(updateDoc(ref, fix({ closed: true })));
  });

  const finalBill = (extra = {}) => ({
    amount: 2 * 1600 + 600 + 2400, dayRate: 1600, days: 2, extraHours: 5, extraHourRate: 120, extraCharge: 600,
    returnHours: 38, returnHourRate: 120, returnCharge: 2400, ticket: 0, nonstop: true, at: serverTimestamp(), ...extra,
  });
  const clock = () => ({ startAt: new Date(Date.UTC(2026, 9, 29, 2, 15)), dropAt: new Date(Date.UTC(2026, 9, 30, 7, 10)), homeAt: new Date(Date.UTC(2026, 9, 31, 20, 50)) });

  test('an admin saves the final bill and the times; the customer sees them', async () => {
    await seedLink();
    const db = admin();
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', 'b1'), stamp({ bill: finalBill(), clock: clock() }));
    batch.set(doc(collection(db, 'bookings', 'b1', 'events')), {
      type: 'bill', from: null, to: null, note: 'Driver pay and profit here', by: 'owner@example.com', at: serverTimestamp(),
    });
    batch.update(doc(db, 'tripLinks', KEY), { closed: true, updatedAt: serverTimestamp(), by: 'admin1' });
    await assertSucceeds(batch.commit());
    const seen = await getDoc(doc(customer('cust1'), 'bookings', 'b1'));
    if (seen.data().bill.amount !== 6200) throw new Error('customer should see the final bill');
  });

  test('a bill cannot add up wrong, overcharge extra hours, hide a cost or be backdated', async () => {
    await seedLink();
    const db = admin();
    const save = (b) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ bill: b }));
    await assertFails(save(finalBill({ amount: 9999 })));
    await assertFails(save(finalBill({ extraCharge: 700, amount: 3200 + 700 + 2400 })));
    // A one-way drive shorter than a day is priced in steps: 3 h = ₹600 (more than 3 × ₹120).
    await assertSucceeds(save(finalBill({ days: 0, dayRate: 1300, extraHours: 3, extraCharge: 600, returnHours: 3, returnCharge: 360, amount: 600 + 360 })));
    await assertFails(save(finalBill({ days: 0, dayRate: 1300, extraHours: 3, extraCharge: 1400, returnHours: 3, returnCharge: 360, amount: 1400 + 360 })));
    await assertFails(save(finalBill({ extraHours: 20, extraCharge: 2400, amount: 3200 + 2400 + 2400 })));
    await assertFails(save(finalBill({ returnCharge: 5000, amount: 3200 + 600 + 5000 })));
    // A route price: the price, and the hours he was home late at the hourly rate.
    const route = { days: 1, dayRate: 5800, returnHours: 0, returnCharge: 0, awayHours: 60, km: 1214 };
    await assertSucceeds(save(finalBill({ ...route, extraHours: 0, extraCharge: 0, amount: 5800 })));
    await assertSucceeds(save(finalBill({ ...route, extraHours: 4, extraCharge: 480, amount: 5800 + 480 })));
    await assertFails(save(finalBill({ ...route, extraHours: 4, extraCharge: 480, amount: 5800 })));
    await assertFails(save(finalBill({ ...route, days: 2, extraHours: 0, extraCharge: 0, amount: 11600 })));
    await assertFails(save(finalBill({ ...route, returnHours: 24, returnCharge: 1200, extraHours: 0, extraCharge: 0, amount: 7000 })));
    await assertFails(save(finalBill({ driverPay: 4000 })));
    await assertFails(save(finalBill({ at: new Date(2020, 0, 1) })));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ clock: { startAt: new Date(2026, 9, 30), homeAt: new Date(2026, 9, 29) } })));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 'b1'), { bill: finalBill() }));
    await assertFails(updateDoc(doc(guest(), 'bookings', 'b1'), { clock: clock() }));
  });

  test('a long one-way drop’s final bill: start → drop driving days, drop → home his way home (24 Nov 2026)', async () => {
    await seedLink();
    const db = admin();
    const save = (b) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ bill: b }));
    const ranchi = finalBill({
      dayRate: 1600, days: 1, extraHours: 0, extraHourRate: 0, extraCharge: 0, returnHours: 11, returnHourRate: 160,
      returnCharge: 1600, km: 616, ticket: 0, nonstop: false, amount: 3200,
    });
    await assertSucceeds(save(ranchi));
    // 27 h home: a day + 3 h.
    await assertSucceeds(save({ ...ranchi, days: 2, returnHours: 27, returnCharge: 1600 + 480, km: 1200, amount: 3200 + 2080 }));
    await assertFails(save({ ...ranchi, returnCharge: 2400, amount: 1600 + 2400 }));
  });

  test('a long one-way drop’s final bill, v4: his wait drop → Boarded, the stops the customer asked for; the clock with Boarded', async () => {
    await seedLink();
    const db = admin();
    const save = (b) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ bill: b }));
    const ranchi = finalBill({
      dayRate: 2627, days: 1, extraHours: 0, extraHourRate: 0, extraCharge: 0, returnHours: 0, returnHourRate: 0, returnCharge: 0,
      km: 616, nights: 0, nightRate: 300, waitHours: 0, waitHourRate: 100, waitCharge: 0, stopsHours: 0, stopsHourRate: 100, stopsCharge: 0,
      minimum: 1500, adjust: 23, ticket: 0, nonstop: false, amount: 2650,
    });
    await assertSucceeds(save(ranchi));
    // Stops the customer asked for: 3 h × ₹100; a missed train: the most for his wait.
    await assertSucceeds(save({ ...ranchi, stopsHours: 3, stopsCharge: 300, waitHours: 12, waitCharge: 1200, adjust: 23, amount: 2627 + 300 + 1200 + 23 }));
    await assertFails(save({ ...ranchi, stopsHours: 1, stopsCharge: 300, adjust: -277, amount: 2650 }));
    await assertFails(save({ ...ranchi, amount: 2700 }));
    // The clock may carry his Boarded tap — after the drop, before home.
    const t = (h) => new Date(Date.UTC(2026, 10, 25, 1, 30) + h * 3600_000);
    const clock = (extra) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ clock: { startAt: t(0), dropAt: t(12), homeAt: t(24), ...extra } }));
    await assertSucceeds(clock({ boardAt: t(14) }));
    await assertFails(clock({ boardAt: t(11) }));
    await assertFails(clock({ boardAt: t(25) }));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), stamp({ clock: { startAt: t(0), boardAt: t(14), homeAt: t(24) } })));
  });

  test('a long one-way drop’s final bill by the km (24 Nov 2026, v3): the drive fixed, drop → home his way home', async () => {
    await seedLink();
    const db = admin();
    const save = (b) => updateDoc(doc(db, 'bookings', 'b1'), stamp({ bill: b }));
    const ranchi = finalBill({
      dayRate: 1848, days: 1, extraHours: 0, extraHourRate: 0, extraCharge: 0, returnHours: 11, returnHourRate: 100,
      returnCharge: 1100, km: 616, kmRate: 3, minimum: 1500, adjust: 2, ticket: 0, nonstop: false, amount: 2950,
    });
    await assertSucceeds(save(ranchi));
    // 27 h home: a day (₹1,500) + 3 h → 1,848 + 1,800 = 3,648 → ₹3,650.
    await assertSucceeds(save({ ...ranchi, returnHours: 27, returnCharge: 1800, adjust: 2, amount: 3650 }));
    // The minimum.
    await assertSucceeds(save({ ...ranchi, dayRate: 510, km: 170, returnHours: 3, returnCharge: 300, adjust: 690, amount: 1500 }));
    await assertFails(save({ ...ranchi, returnCharge: 1200, adjust: -98, amount: 2950 }));
    await assertFails(save({ ...ranchi, amount: 2948 }));
    await assertFails(save({ ...ranchi, adjust: 500, amount: 3448 }));
  });
});

describe('drivers', () => {
  test('anyone can apply; only an admin can read or change status', async () => {
    const ref = await assertSucceeds(addDoc(collection(guest(), 'drivers'), driverApp()));
    await assertFails(getDoc(doc(guest(), 'drivers', ref.id)));
    await assertFails(getDoc(doc(customer(), 'drivers', ref.id)));
    await assertSucceeds(getDoc(doc(admin(), 'drivers', ref.id)));
    await assertSucceeds(
      updateDoc(doc(admin(), 'drivers', ref.id), {
        status: 'active',
        updatedAt: serverTimestamp(),
        updatedBy: 'admin1',
      }),
    );
    await assertFails(
      updateDoc(doc(admin(), 'drivers', ref.id), { phone: '9000000000', updatedAt: serverTimestamp(), updatedBy: 'admin1' }),
    );
  });
});

describe('users and customers', () => {
  const profile = (extra = {}) => ({
    name: 'Ramesh Sahu',
    phone: '9111473929',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...extra,
  });

  test('a customer creates and edits only their own profile', async () => {
    await assertSucceeds(setDoc(doc(customer('cust1'), 'users', 'cust1'), profile()));
    await assertSucceeds(updateDoc(doc(customer('cust1'), 'users', 'cust1'), { name: 'Ramesh K Sahu', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(customer('cust1'), 'users', 'cust2'), profile()));
    await assertFails(getDoc(doc(customer('cust2'), 'users', 'cust1')));
    await assertFails(setDoc(doc(customer('cust3'), 'users', 'cust3'), profile({ role: 'admin' })));
  });

  test('a customer can delete their own account profile, and only their own', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'users', 'cust1'), { name: 'Ramesh' }));
    await assertFails(deleteDoc(doc(customer('cust2'), 'users', 'cust1')));
    await assertFails(deleteDoc(doc(guest(), 'users', 'cust1')));
    await assertSucceeds(deleteDoc(doc(customer('cust1'), 'users', 'cust1')));
  });

  test('a customer registers only their own phones for notifications, in a fixed shape', async () => {
    const device = (extra = {}) => ({
      token: 'ExponentPushToken[abcdEFGH1234_-]',
      platform: 'android',
      language: 'hi',
      updatedAt: serverTimestamp(),
      ...extra,
    });
    const mine = doc(customer('cust1'), 'users', 'cust1', 'devices', 'ExponentPushToken_abcdEFGH1234_-_');
    await assertSucceeds(setDoc(mine, device()));
    await assertSucceeds(setDoc(mine, device({ language: 'en' }))); // language change on the same phone
    await assertSucceeds(getDoc(mine));
    await assertSucceeds(deleteDoc(mine)); // logout
    await assertFails(setDoc(doc(customer('cust2'), 'users', 'cust1', 'devices', 'x'), device()));
    await assertFails(setDoc(doc(guest(), 'users', 'cust1', 'devices', 'x'), device()));
    await assertFails(setDoc(doc(customer('cust1'), 'users', 'cust1', 'devices', 'x'), device({ token: 'not-a-token' })));
    await assertFails(setDoc(doc(customer('cust1'), 'users', 'cust1', 'devices', 'x'), device({ platform: 'web' })));
    await assertFails(setDoc(doc(customer('cust1'), 'users', 'cust1', 'devices', 'x'), device({ extra: true })));
    await assertFails(getDoc(doc(customer('cust2'), 'users', 'cust1', 'devices', 'ExponentPushToken_abcdEFGH1234_-_')));
  });

  test('customer records are admin-read-only', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'customers', '9111473929'), { bookingsCount: 1 }));
    await assertSucceeds(getDoc(doc(admin(), 'customers', '9111473929')));
    await assertFails(getDoc(doc(customer(), 'customers', '9111473929')));
    await assertFails(setDoc(doc(admin(), 'customers', '9111473929'), { bookingsCount: 99 }));
  });

  test('only you can see your own admin entry, and nobody can make themselves admin', async () => {
    await assertSucceeds(getDoc(doc(admin(), 'admins', 'owner@example.com')));
    await assertFails(getDoc(doc(notAdmin(), 'admins', 'owner@example.com')));
    await assertFails(setDoc(doc(notAdmin(), 'admins', 'someone@example.com'), { email: 'someone@example.com' }));
    const unverified = env.authenticatedContext('x', { email: 'owner@example.com', email_verified: false }).firestore();
    await assertFails(getDocs(collection(unverified, 'bookings')));
  });

  test('counters and unknown collections are closed to everyone', async () => {
    await assertFails(getDoc(doc(admin(), 'meta', 'counters')));
    await assertFails(setDoc(doc(admin(), 'anything', 'x'), { a: 1 }));
  });
});

describe('driver app — jobs and live tracking', () => {
  const RAJU = '9893302783';
  // Raju is d1; any other number is another driver (d9) — drivers are known by id first (25 Nov 2026).
  const idOf = (phone) => (phone === RAJU ? 'd1' : 'd9');
  const driver = (phone = RAJU, extra = {}) =>
    env.authenticatedContext(`driver-${phone}`, { role: 'driver', driverPhone: phone, driverId: idOf(phone), ...extra }).firestore();
  // Confirmed by the office for d1 (the driver() login's id) unless said otherwise.
  const assigned = (phone = RAJU, confirmedFor = 'd1') => ({
    status: 'assigned', assignedDriver: { id: idOf(phone), name: 'Raju Sahu', phone }, customerUid: 'cust1',
    ...(confirmedFor ? { driverConfirmed: { at: new Date(), by: 'telegram', driverId: confirmedFor } } : {}),
  });
  const myJobs = (db, driverId = 'd1') =>
    query(collection(db, 'bookings'), where('assignedDriver.phone', '==', RAJU), where('status', '==', 'assigned'), where('driverConfirmed.driverId', '==', driverId));
  const point = (extra = {}) => ({
    lat: 21.25, lng: 81.63, acc: 12, heading: 90, speed: 8.5, active: true,
    at: serverTimestamp(), phoneAt: new Date(), driverPhone: RAJU, driverName: 'Raju Sahu', ...extra,
  });

  test('a driver reads and lists only the bookings assigned to his number right now, once confirmed', async () => {
    await seedBooking('mine', assigned());
    await seedBooking('other', assigned('9111111111'));
    await seedBooking('done', { ...assigned(), status: 'completed' });
    await seedBooking('free', { status: 'confirmed' });

    await assertSucceeds(getDoc(doc(driver(), 'bookings', 'mine')));
    await assertFails(getDoc(doc(driver(), 'bookings', 'other')));
    await assertFails(getDoc(doc(driver(), 'bookings', 'done')));
    await assertFails(getDoc(doc(driver(), 'bookings', 'free')));

    // The Driver app's query: his number, assigned, confirmed for him.
    const snap = await assertSucceeds(getDocs(myJobs(driver())));
    assert.deepEqual(snap.docs.map((d) => d.id), ['mine']);
    // Without the confirmation filter the rules cannot be sure: refused.
    await assertFails(getDocs(query(collection(driver(), 'bookings'), where('assignedDriver.phone', '==', RAJU), where('status', '==', 'assigned'))));
    await assertFails(getDocs(myJobs(driver(), 'd2'))); // someone else's confirmations
    await assertFails(getDocs(query(collection(driver(), 'bookings'), where('status', '==', 'assigned'))));
    await assertFails(getDocs(collection(driver(), 'bookings')));
  });

  test('before the office confirms him he has the job but not the customer’s details', async () => {
    await seedBooking('mine', assigned(RAJU, null));
    await assertFails(getDoc(doc(driver(), 'bookings', 'mine')));
    const before = await assertSucceeds(getDocs(myJobs(driver())));
    assert.equal(before.size, 0, 'his list is empty until then');
    // Another driver's confirmation (an earlier driver on this booking) does not count for him.
    await seedBooking('mine', assigned(RAJU, 'd2'));
    await assertFails(getDoc(doc(driver(), 'bookings', 'mine')));
    // A confirmation that is not a map (or null) is no confirmation.
    await seedBooking('mine', { ...assigned(RAJU, null), driverConfirmed: null });
    await assertFails(getDoc(doc(driver(), 'bookings', 'mine')));
    // Confirmed: he sees it, and it is in his list.
    await seedBooking('mine', assigned(RAJU, 'd1'));
    await assertSucceeds(getDoc(doc(driver(), 'bookings', 'mine')));
    const after = await assertSucceeds(getDocs(myJobs(driver())));
    assert.deepEqual(after.docs.map((d) => d.id), ['mine']);
  });

  test('no live location before he is confirmed', async () => {
    await seedBooking('mine', assigned(RAJU, null));
    await assertFails(setDoc(doc(driver(), 'tracking', 'mine'), point()));
    await seedBooking('mine', assigned(RAJU, 'd2'));
    await assertFails(setDoc(doc(driver(), 'tracking', 'mine'), point()));
    await seedBooking('mine', assigned(RAJU, 'd1'));
    await assertSucceeds(setDoc(doc(driver(), 'tracking', 'mine'), point()));
    // Confirmed for someone else after that (the office changed drivers): no more updates.
    await seedBooking('mine', assigned(RAJU, 'd2'));
    await assertFails(setDoc(doc(driver(), 'tracking', 'mine'), point({ lat: 21.26 })));
  });

  test('a driver cannot change a booking, and a customer token with a phone number is not a driver', async () => {
    await seedBooking('mine', assigned());
    await assertFails(updateDoc(doc(driver(), 'bookings', 'mine'), { status: 'completed' }));
    const fake = env.authenticatedContext('cust9', { phone_number: `+91${RAJU}` }).firestore();
    await assertFails(getDoc(doc(fake, 'bookings', 'mine')));
    const noRole = env.authenticatedContext('x', { driverPhone: RAJU }).firestore();
    await assertFails(getDoc(doc(noRole, 'bookings', 'mine')));
  });

  test('the assigned driver shares his location; the customer and admin see it; nobody else', async () => {
    await seedBooking('mine', assigned());
    const t = doc(driver(), 'tracking', 'mine');
    await assertSucceeds(setDoc(t, point()));
    await assertSucceeds(setDoc(t, point({ lat: 21.26, active: false })));

    await assertSucceeds(getDoc(doc(customer('cust1'), 'tracking', 'mine')));
    await assertSucceeds(getDoc(doc(admin(), 'tracking', 'mine')));
    await assertSucceeds(getDoc(doc(driver(), 'tracking', 'mine')));
    await assertFails(getDoc(doc(customer('cust2'), 'tracking', 'mine')));
    await assertFails(getDoc(doc(guest(), 'tracking', 'mine')));
    await assertFails(getDoc(doc(driver('9111111111'), 'tracking', 'mine')));
    await assertFails(deleteDoc(t));
  });

  test('tracking: only on his own current job, in the exact shape, with the server time', async () => {
    await seedBooking('other', assigned('9111111111'));
    await seedBooking('done', { ...assigned(), status: 'completed' });
    await seedBooking('mine', assigned());
    await assertFails(setDoc(doc(driver(), 'tracking', 'other'), point()));
    await assertFails(setDoc(doc(driver(), 'tracking', 'done'), point()));
    await assertFails(setDoc(doc(driver(), 'tracking', 'nobooking'), point()));
    await assertFails(setDoc(doc(customer('cust1'), 'tracking', 'mine'), point()));
    const t = doc(driver(), 'tracking', 'mine');
    await assertFails(setDoc(t, point({ at: new Date(Date.now() - 60000) })));
    await assertFails(setDoc(t, point({ driverPhone: '9111111111' })));
    await assertFails(setDoc(t, point({ lat: 51.5, lng: -0.12 }))); // outside India
    await assertFails(setDoc(t, point({ phoneAt: new Date(Date.now() + 3600e3) })));
    await assertFails(setDoc(t, point({ extra: 1 })));
    await assertFails(setDoc(t, point({ active: 'yes' })));
    const { heading, speed, driverName, ...bare } = point();
    await assertSucceeds(setDoc(t, bare));
  });
});

describe('the driver by id, never his number to customers (25 Nov 2026)', () => {
  const RAJU = { id: 'd1', name: 'Raju Sahu', phone: '9893302783' };
  const SONU = { id: 'd2', name: 'Sonu Verma', phone: '9425212345' };
  const ID = { id: 'd1', name: 'Raju Sahu' }; // the booking as customers may read it
  const drv = (d) => env.authenticatedContext(`driver-${d.phone}`, { role: 'driver', driverPhone: d.phone, driverId: d.id }).firestore();
  const ok = (id = 'd1') => ({ driverConfirmed: { at: new Date(), by: 'office', driverId: id } });
  const point = (extra = {}) => ({ lat: 21.25, lng: 81.63, acc: 12, active: true, at: serverTimestamp(), phoneAt: new Date(), driverId: 'd1', driverName: 'Raju Sahu', ...extra });
  const seed = () =>
    env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'drivers', 'd1'), { ...RAJU, city: 'Raipur', status: 'active' });
      await setDoc(doc(ctx.firestore(), 'drivers', 'd2'), { ...SONU, city: 'Raipur', status: 'active' });
    });
  beforeEach(seed);

  test('a booking without his number: he finds it by his id (the new app’s query), nobody else does', async () => {
    await seedBooking('mine', { status: 'assigned', assignedDriver: ID, customerUid: 'cust1', ...ok() });
    await assertSucceeds(getDoc(doc(drv(RAJU), 'bookings', 'mine')));
    await assertFails(getDoc(doc(drv(SONU), 'bookings', 'mine')));
    const q = (d) => query(collection(drv(d), 'bookings'), where('assignedDriver.id', '==', d.id), where('status', '==', 'assigned'), where('driverConfirmed.driverId', '==', d.id));
    const snap = await assertSucceeds(getDocs(q(RAJU)));
    assert.deepEqual(snap.docs.map((d) => d.id), ['mine']);
    await assertFails(getDocs(query(collection(drv(SONU), 'bookings'), where('assignedDriver.id', '==', 'd1'), where('status', '==', 'assigned'), where('driverConfirmed.driverId', '==', 'd1'))));
    // The older app's query by his number still works on bookings that carry it.
    await seedBooking('old', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1', ...ok() });
    const old = await assertSucceeds(getDocs(query(collection(drv(RAJU), 'bookings'), where('assignedDriver.phone', '==', RAJU.phone), where('status', '==', 'assigned'), where('driverConfirmed.driverId', '==', 'd1'))));
    assert.deepEqual(old.docs.map((d) => d.id), ['old']);
  });

  test('his taps and his live map on a booking without his number; the map by driverId, never another’s', async () => {
    await seedBooking('mine', { status: 'assigned', assignedDriver: ID, customerUid: 'cust1', ...ok() });
    await assertSucceeds(setDoc(doc(drv(RAJU), 'tripTaps', 'mine'), { driverPhone: RAJU.phone, leftAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(drv(RAJU), 'tripTaps', 'mine'), { arrivedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(drv(RAJU), 'tripTaps', 'mine'), { doneAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(drv(RAJU), 'tripTaps', 'mine'), { paidBy: 'cash', paidAt: serverTimestamp() }));
    const t = doc(drv(RAJU), 'tracking', 'mine');
    await assertSucceeds(setDoc(t, point()));
    await assertFails(setDoc(t, point({ driverId: 'd2' })));
    await assertFails(setDoc(doc(drv(SONU), 'tracking', 'mine'), point({ driverId: 'd2' })));
    const { driverId, ...neither } = point();
    await assertFails(setDoc(t, neither), 'who is driving must be said');
    await assertSucceeds(setDoc(t, point({ driverPhone: RAJU.phone })), 'an older app’s number, while it lasts');
    await assertFails(setDoc(t, point({ driverPhone: SONU.phone })));
    await assertSucceeds(getDoc(doc(customer('cust1'), 'tracking', 'mine')));
  });

  test('taking an offer and giving it back with { id, name } (the new app) — or with his number (the old one)', async () => {
    const offer = { bookingId: 'b1', ref: 'DB-1042', city: 'Raipur', package: '3-hours-600', when: '', area: 'Shankar Nagar', to: '', price: 600, cutPercent: 25, driverPay: 450, status: 'open', takenBy: null, takenAt: null, done: false, paid: false, paidAt: null, createdAt: new Date(), updatedAt: new Date(), by: 'robot', cities: ['Raipur'] };
    const take = (db, who) => runTransaction(db, async (tx) => {
      const ref = doc(db, 'offers', 'b1');
      await tx.get(ref);
      tx.update(ref, { status: 'taken', takenBy: who, takenAt: serverTimestamp(), updatedAt: serverTimestamp() });
      tx.update(doc(db, 'bookings', 'b1'), { status: 'assigned', assignedDriver: who, updatedAt: serverTimestamp(), updatedBy: `driver-${RAJU.phone}` });
    });
    await seedBooking('b1', { status: 'confirmed' });
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'offers', 'b1'), offer));
    await assertFails(take(drv(RAJU), { id: 'd1', name: 'Raju S' }), 'exactly his record');
    await assertFails(take(drv(RAJU), { id: 'd2', name: 'Raju Sahu' }));
    await assertSucceeds(take(drv(RAJU), ID));
    await assertSucceeds(getDocs(query(collection(drv(RAJU), 'offers'), where('takenBy.id', '==', 'd1'))));
    const giveBack = (db) => runTransaction(db, async (tx) => {
      const ref = doc(db, 'offers', 'b1');
      await tx.get(ref);
      tx.update(ref, { status: 'released', updatedAt: serverTimestamp() });
      tx.update(doc(db, 'bookings', 'b1'), { status: 'confirmed', assignedDriver: null, updatedAt: serverTimestamp(), updatedBy: `driver-${RAJU.phone}` });
    });
    await assertFails(giveBack(drv(SONU)));
    await assertSucceeds(giveBack(drv(RAJU)));
    // The older app's ref, with his number.
    await seedBooking('b1', { status: 'confirmed' });
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'offers', 'b1'), offer));
    await assertSucceeds(take(drv(RAJU), RAJU));
  });

  test('/admin assigns { id, name } (after HIDE_DRIVER_PHONE) or with his number; never a bad number or no id', async () => {
    await seedBooking('b1', { status: 'confirmed' });
    const assign = (d) => updateDoc(doc(admin(), 'bookings', 'b1'), { status: 'assigned', assignedDriver: d, driverConfirmed: { at: serverTimestamp(), by: 'office', driverId: 'd1' }, updatedAt: serverTimestamp(), updatedBy: 'admin1' });
    await assertSucceeds(assign(ID));
    await assertSucceeds(assign(RAJU));
    await assertFails(assign({ ...ID, phone: '12345' }));
    await assertFails(assign({ name: 'Raju Sahu', phone: RAJU.phone }));
    await assertFails(assign({ ...ID, address: 'x' }));
  });

  test('nobody but the robot writes driverCard, driverChanges or changedDrivers; the customer reads the card', async () => {
    await seedBooking('b1', { status: 'assigned', assignedDriver: ID, customerUid: 'cust1', ...ok(), driverCard: { name: 'Raju Sahu', trips: 3 } });
    const stamp = { updatedAt: serverTimestamp(), updatedBy: 'admin1' };
    for (const field of [{ driverCard: { name: 'X' } }, { driverChanges: 0 }, { changedDrivers: [] }]) {
      await assertFails(updateDoc(doc(admin(), 'bookings', 'b1'), { ...field, ...stamp }));
      await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 'b1'), field));
      await assertFails(updateDoc(doc(drv(RAJU), 'bookings', 'b1'), field));
    }
    const seen = await assertSucceeds(getDoc(doc(customer('cust1'), 'bookings', 'b1')));
    assert.equal(seen.data().driverCard.trips, 3);
  });
});

describe('Change driver — the customer, twice at most, before Start (25 Nov 2026)', () => {
  const ask = (db, extra = {}) => updateDoc(doc(db, 'bookings', 'b1'), { driverChangeRequest: { at: serverTimestamp(), reason: 'Not picking up', ...extra } });
  const base = { status: 'assigned', assignedDriver: { id: 'd1', name: 'Raju Sahu' }, customerUid: 'cust1', driverConfirmed: { at: new Date(), by: 'office', driverId: 'd1' } };

  test('the customer who owns the booking asks, with an optional reason', async () => {
    await seedBooking('b1', base);
    await assertSucceeds(ask(customer('cust1')));
    await assertFails(ask(customer('cust1')), 'one request at a time');
    await seedBooking('b1', { ...base, driverChanges: 1 });
    await assertSucceeds(ask(customer('cust1'), { reason: '' }));
  });

  test('nobody else; not before a driver, after Start, twice already, or in another shape', async () => {
    await seedBooking('b1', base);
    await assertFails(ask(customer('cust2')));
    await assertFails(ask(guest()));
    await assertFails(ask(admin()));
    await assertFails(ask(customer('cust1'), { at: new Date(Date.now() - 60000) }));
    await assertFails(ask(customer('cust1'), { reason: 'x'.repeat(201) }));
    await assertFails(ask(customer('cust1'), { reason: 3 }));
    await assertFails(ask(customer('cust1'), { note: 'x' }));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 'b1'), { driverChangeRequest: { at: serverTimestamp() } }));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 'b1'), { driverChangeRequest: { at: serverTimestamp(), reason: '' }, driverChanges: 0 }));
    for (const status of ['new', 'confirmed', 'completed', 'cancelled']) {
      await seedBooking('b1', { ...base, status });
      await assertFails(ask(customer('cust1')), status);
    }
    await seedBooking('b1', { ...base, driverChanges: 2 });
    await assertFails(ask(customer('cust1')), 'twice is the most');
    await seedBooking('b1', { ...base, clock: { startAt: new Date() } });
    await assertFails(ask(customer('cust1')), 'the meter has started');
    await seedBooking('b1', { ...base, clock: null });
    await assertSucceeds(ask(customer('cust1')));
    await seedBooking('b1', base);
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'tripTaps', 'b1'), { driverPhone: '9893302783', leftAt: new Date() }));
    await assertFails(ask(customer('cust1')), 'he tapped Start');
  });
});

describe('alert tests and the robot’s flags (25 Nov 2026)', () => {
  const RAJU = { id: 'd1', name: 'Raju Sahu', phone: '9893302783' };
  const SONU = { id: 'd2', name: 'Sonu Verma', phone: '9425212345' };
  const drv = (d) => env.authenticatedContext(`driver-${d.phone}`, { role: 'driver', driverPhone: d.phone, driverId: d.id }).firestore();
  const ask = (db, id = 'd1', extra = {}) => setDoc(doc(db, 'alertTests', id), { at: serverTimestamp(), ...extra });

  test('an admin, or the driver himself, asks for a test alert — at the server time, nothing else', async () => {
    await assertSucceeds(ask(admin(), 'd2'));
    await assertSucceeds(ask(drv(RAJU)));
    await assertSucceeds(getDoc(doc(drv(RAJU), 'alertTests', 'd1')));
    await assertSucceeds(getDoc(doc(admin(), 'alertTests', 'd1')));
    await assertFails(getDoc(doc(drv(SONU), 'alertTests', 'd1')));
    await assertFails(ask(drv(SONU), 'd1'));
    await assertFails(ask(customer('cust1')));
    await assertFails(ask(guest()));
    await assertFails(ask(admin(), 'd3', { at: new Date(Date.now() - 60000) }));
    await assertFails(ask(admin(), 'd3', { result: { ok: true } }), 'the result is the robot’s');
    await assertFails(deleteDoc(doc(admin(), 'alertTests', 'd1')));
  });

  test('again only after a minute (a new ask replaces the result)', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'alertTests', 'd1'), { at: new Date(Date.now() - 30_000), result: { at: new Date(), ok: true, error: null } }));
    await assertFails(ask(drv(RAJU)));
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'alertTests', 'd1'), { at: new Date(Date.now() - 61_000), result: { at: new Date(), ok: true, error: null } }));
    await assertSucceeds(ask(drv(RAJU)));
  });

  test('lastAlert on his record is the robot’s; he and the office read it', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'drivers', 'd1'), { ...RAJU, city: 'Raipur', status: 'active', lastAlert: { at: new Date(), ok: false, error: 'InvalidCredentials' } }));
    await assertSucceeds(getDoc(doc(drv(RAJU), 'drivers', 'd1')));
    await assertFails(updateDoc(doc(drv(RAJU), 'drivers', 'd1'), { lastAlert: { at: new Date(), ok: true, error: null } }));
    await assertFails(updateDoc(doc(admin(), 'drivers', 'd1'), { lastAlert: null, updatedAt: serverTimestamp(), updatedBy: 'admin1' }));
  });

  test('meta/flags: /admin reads the robot’s switches; nobody writes them; meta/counters stays closed', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'meta', 'flags'), { hideDriverPhone: true, at: new Date() });
      await setDoc(doc(ctx.firestore(), 'meta', 'counters'), { bookings: 3 });
    });
    await assertSucceeds(getDoc(doc(admin(), 'meta', 'flags')));
    await assertFails(getDoc(doc(customer('cust1'), 'meta', 'flags')));
    await assertFails(getDoc(doc(drv(RAJU), 'meta', 'flags')));
    await assertFails(setDoc(doc(admin(), 'meta', 'flags'), { hideDriverPhone: false, at: new Date() }));
    await assertFails(getDoc(doc(admin(), 'meta', 'counters')));
  });
});

describe('drivers — an admin adding one directly', () => {
  const added = (extra = {}) => ({
    name: 'Raju Sahu', phone: '9893302783', city: 'Raipur', experienceYears: 8, licence: 'lmv',
    about: '', adminNote: 'Licence and police check seen', status: 'active', source: 'admin',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(), updatedBy: 'admin1', ...extra,
  });

  test('an admin can add a driver as Active or Verified', async () => {
    await assertSucceeds(addDoc(collection(admin(), 'drivers'), added()));
    await assertSucceeds(addDoc(collection(admin(), 'drivers'), added({ status: 'verified' })));
  });

  test('nobody else can, and not in any other shape', async () => {
    await assertFails(addDoc(collection(guest(), 'drivers'), added()));
    await assertFails(addDoc(collection(notAdmin(), 'drivers'), added({ updatedBy: 'google1' })));
    await assertFails(addDoc(collection(admin(), 'drivers'), added({ status: 'rejected' })));
    await assertFails(addDoc(collection(admin(), 'drivers'), added({ source: 'website' })));
    await assertFails(addDoc(collection(admin(), 'drivers'), added({ experienceYears: 3 })));
    await assertFails(addDoc(collection(admin(), 'drivers'), added({ updatedBy: 'someone-else' })));
    await assertFails(addDoc(collection(admin(), 'drivers'), added({ createdAt: new Date(Date.now() - 60000) })));
    await assertFails(addDoc(collection(admin(), 'drivers'), added({ extra: 1 })));
    // A guest can still apply as before, only as "new".
    await assertFails(addDoc(collection(guest(), 'drivers'), { ...driverApp(), status: 'active' }));
    await assertSucceeds(addDoc(collection(guest(), 'drivers'), driverApp()));
  });
});

describe('job offers — admin posts, an Active driver in that city takes it', () => {
  const RAJU = { id: 'd1', name: 'Raju Sahu', phone: '9893302783' };
  const SONU = { id: 'd2', name: 'Sonu Verma', phone: '9425212345' };
  const drv = (d) => env.authenticatedContext(`driver-${d.phone}`, { role: 'driver', driverPhone: d.phone, driverId: d.id }).firestore();
  const offer = (extra = {}) => ({
    bookingId: 'b1', ref: 'DB-1042', city: 'Raipur', package: '3-hours-600', when: '', area: 'Shankar Nagar',
    to: '', price: 600, cutPercent: 25, driverPay: 450, status: 'open', takenBy: null, takenAt: null,
    done: false, paid: false, paidAt: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), by: 'admin1', ...extra,
  });
  const seedDrivers = () =>
    env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'drivers', 'd1'), { ...RAJU, city: 'Raipur', status: 'active' });
      await setDoc(doc(db, 'drivers', 'd2'), { ...SONU, city: 'Bhilai', status: 'active' });
      await setDoc(doc(db, 'drivers', 'd3'), { name: 'Old Driver', phone: '9111111111', city: 'Raipur', status: 'inactive' });
    });
  const take = (db, who) =>
    runTransaction(db, async (tx) => {
      const ref = doc(db, 'offers', 'b1');
      const snap = await tx.get(ref);
      if (snap.data()?.status !== 'open') throw new Error('gone');
      tx.update(ref, { status: 'taken', takenBy: who, takenAt: serverTimestamp(), updatedAt: serverTimestamp() });
      tx.update(doc(db, 'bookings', 'b1'), { status: 'assigned', assignedDriver: who, updatedAt: serverTimestamp(), updatedBy: `driver-${who.phone}` });
    });

  beforeEach(async () => {
    await seedDrivers();
    await seedBooking('b1', { status: 'confirmed', customerUid: 'cust1' });
  });

  test('an admin posts an offer; customers and guests cannot see it', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'offers', 'b1'), offer()));
    await assertFails(getDoc(doc(customer('cust1'), 'offers', 'b1')));
    await assertFails(getDoc(doc(guest(), 'offers', 'b1')));
    await assertFails(setDoc(doc(admin(), 'offers', 'nobooking'), offer({ bookingId: 'nobooking' })));
    await assertFails(setDoc(doc(admin(), 'offers', 'b1'), offer({ cutPercent: 10 })));
    await assertFails(setDoc(doc(admin(), 'offers', 'b1'), offer({ status: 'taken', takenBy: RAJU })));
    await assertFails(setDoc(doc(drv(RAJU), 'offers', 'b1'), offer()));
  });

  test('Active drivers of that city see open offers; others do not', async () => {
    await setDoc(doc(admin(), 'offers', 'b1'), offer());
    const open = (db, city) => getDocs(query(collection(db, 'offers'), where('status', '==', 'open'), where('city', '==', city)));
    await assertSucceeds(open(drv(RAJU), 'Raipur'));
    await assertSucceeds(getDoc(doc(drv(RAJU), 'offers', 'b1')));
    await assertFails(open(drv(SONU), 'Raipur')); // Bhilai driver
    await assertFails(getDoc(doc(drv({ id: 'd3', name: 'Old Driver', phone: '9111111111' }), 'offers', 'b1'))); // inactive
    await assertFails(getDoc(doc(drv({ id: 'd1', name: 'Raju Sahu', phone: '9000000000' }), 'offers', 'b1'))); // wrong number for d1
    await assertSucceeds(getDoc(doc(drv(RAJU), 'drivers', 'd1')));
    await assertFails(getDoc(doc(drv(RAJU), 'drivers', 'd2')));
  });

  test('the first driver to accept gets the job and the booking; the second cannot', async () => {
    await setDoc(doc(admin(), 'offers', 'b1'), offer());
    await assertSucceeds(take(drv(RAJU), RAJU));
    // withSecurityRulesDisabled resolves to nothing: read into a variable.
    let b;
    await env.withSecurityRulesDisabled(async (ctx) => {
      b = (await getDoc(doc(ctx.firestore(), 'bookings', 'b1'))).data();
    });
    assert.equal(b.status, 'assigned');
    assert.deepEqual(b.assignedDriver, RAJU);
    // He sees his offer as earnings at once; the job's details once the office has confirmed him.
    await assertFails(getDoc(doc(drv(RAJU), 'bookings', 'b1')));
    await assertSucceeds(
      updateDoc(doc(admin(), 'bookings', 'b1'), {
        driverConfirmed: { at: serverTimestamp(), by: 'admin', driverId: 'd1' }, updatedAt: serverTimestamp(), updatedBy: 'admin1',
      }),
    );
    await assertSucceeds(getDoc(doc(drv(RAJU), 'bookings', 'b1')));
    await assertSucceeds(getDocs(query(collection(drv(RAJU), 'offers'), where('takenBy.phone', '==', RAJU.phone))));
    // A second Raipur driver is too late.
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'drivers', 'd4'), { name: 'Vijay', phone: '9300000000', city: 'Raipur', status: 'active' }));
    const VIJAY = { id: 'd4', name: 'Vijay', phone: '9300000000' };
    await assertFails(take(drv(VIJAY), VIJAY));
  });

  test('a driver can only take it for himself, only in his city, and only with the offer', async () => {
    await setDoc(doc(admin(), 'offers', 'b1'), offer());
    // Booking alone, without the offer: refused.
    await assertFails(updateDoc(doc(drv(RAJU), 'bookings', 'b1'), { status: 'assigned', assignedDriver: RAJU, updatedAt: serverTimestamp(), updatedBy: `driver-${RAJU.phone}` }));
    // For someone else: refused.
    await assertFails(take(drv(RAJU), SONU));
    // Another city: refused.
    await assertFails(take(drv(SONU), SONU));
    // A withdrawn offer: refused.
    await updateDoc(doc(admin(), 'offers', 'b1'), { status: 'withdrawn', updatedAt: serverTimestamp(), by: 'admin1' });
    await assertFails(take(drv(RAJU), RAJU));
  });

  test('an admin marks the job done and the driver paid; a driver cannot', async () => {
    await setDoc(doc(admin(), 'offers', 'b1'), offer());
    await take(drv(RAJU), RAJU);
    await assertFails(updateDoc(doc(drv(RAJU), 'offers', 'b1'), { paid: true, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(admin(), 'offers', 'b1'), { done: true, updatedAt: serverTimestamp(), by: 'admin1' }));
    await assertSucceeds(updateDoc(doc(admin(), 'offers', 'b1'), { paid: true, paidAt: serverTimestamp(), updatedAt: serverTimestamp(), by: 'admin1' }));
    await assertFails(deleteDoc(doc(admin(), 'offers', 'b1')));
  });
});

describe('availability — Online in the Driver app', () => {
  const RAJU = { id: 'd1', name: 'Raju Sahu', phone: '9893302783' };
  const drv = (d) => env.authenticatedContext(`driver-${d.phone}`, { role: 'driver', driverPhone: d.phone, driverId: d.id }).firestore();
  const on = (extra = {}) => ({ online: true, city: 'Raipur', name: 'Raju Sahu', phone: '9893302783', lat: 21.25, lng: 81.63, acc: 20, pushToken: 'ExponentPushToken[abc]', at: serverTimestamp(), ...extra });

  beforeEach(() =>
    env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'drivers', 'd1'), { ...RAJU, city: 'Raipur', status: 'active' });
      await setDoc(doc(ctx.firestore(), 'drivers', 'd3'), { name: 'Old Driver', phone: '9111111111', city: 'Raipur', status: 'inactive' });
    }),
  );

  test('an Active driver goes online and offline on his own document', async () => {
    await assertSucceeds(setDoc(doc(drv(RAJU), 'availability', 'd1'), on()));
    const { lat, lng, acc, ...bare } = on({ online: false });
    await assertSucceeds(setDoc(doc(drv(RAJU), 'availability', 'd1'), bare));
    await assertSucceeds(getDoc(doc(drv(RAJU), 'availability', 'd1')));
    await assertSucceeds(getDoc(doc(admin(), 'availability', 'd1')));
  });

  test('not for someone else, another city, an inactive driver, or a customer', async () => {
    await assertFails(setDoc(doc(drv(RAJU), 'availability', 'd3'), on()));
    await assertFails(setDoc(doc(drv(RAJU), 'availability', 'd1'), on({ city: 'Bhilai' })));
    await assertFails(setDoc(doc(drv(RAJU), 'availability', 'd1'), on({ at: new Date(Date.now() - 60000) })));
    await assertFails(setDoc(doc(drv(RAJU), 'availability', 'd1'), on({ lat: 51.5 })));
    await assertFails(setDoc(doc(drv({ id: 'd3', name: 'Old Driver', phone: '9111111111' }), 'availability', 'd3'), on({ city: 'Raipur', name: 'Old Driver', phone: '9111111111' })));
    await assertFails(getDoc(doc(customer(), 'availability', 'd1')));
    await assertFails(setDoc(doc(customer(), 'availability', 'd1'), on()));
  });
});

/* ---------------------------------------------- automation (spec items 2–12) */

const RAJU = { id: 'd1', name: 'Raju Sahu', phone: '9893302783' };
const SONU = { id: 'd2', name: 'Sonu Verma', phone: '9425212345' };
const drvDb = (d) => env.authenticatedContext(`driver-${d.phone}`, { role: 'driver', driverPhone: d.phone, driverId: d.id }).firestore();
const seedDriversRB = () =>
  env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'drivers', 'd1'), { ...RAJU, city: 'Raipur', status: 'active' });
    await setDoc(doc(db, 'drivers', 'd2'), { ...SONU, city: 'Bhilai', status: 'active' });
  });
const seedAs = (path, data) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), ...path.split('/')), data));
const offerDoc = (extra = {}) => ({
  bookingId: 'b1', ref: 'DB-1042', city: 'Raipur', package: '3-hours-600', when: '', area: 'Shankar Nagar',
  to: '', price: 600, cutPercent: 25, driverPay: 450, status: 'open', takenBy: null, takenAt: null,
  done: false, paid: false, paidAt: null, createdAt: new Date(), updatedAt: new Date(), by: 'robot', ...extra,
});

describe('bookings — the customer accepts the trip price (2)', () => {
  const trip = { to: 'Nagpur', destId: 'nagpur', kind: 'one-way', km: 284, days: 1, returnHours: 6, estFrom: 1440, estTo: 1600 };
  const accept = (db, extra = {}) => updateDoc(doc(db, 'bookings', 't1'), { acceptedPrice: { amount: 1600, at: serverTimestamp(), ...extra } });

  beforeEach(() => seedBooking('t1', { package: 'one-way-drop', trip, customerUid: 'cust1' }));

  test('the customer who made it accepts the estimate once, at the server time', async () => {
    await assertSucceeds(accept(customer('cust1')));
    // Only once.
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 't1'), { acceptedPrice: { amount: 1600, at: serverTimestamp() } }));
  });

  test('also while confirmed; not once a driver is on it, completed or cancelled', async () => {
    await seedBooking('t1', { package: 'one-way-drop', trip, customerUid: 'cust1', status: 'confirmed' });
    await assertSucceeds(accept(customer('cust1')));
    for (const status of ['assigned', 'completed', 'cancelled']) {
      await seedBooking('t1', { package: 'one-way-drop', trip, customerUid: 'cust1', status });
      await assertFails(accept(customer('cust1')));
    }
  });

  test('nobody else, no other amount, nothing else with it', async () => {
    await assertFails(accept(customer('cust2')));
    await assertFails(accept(guest()));
    await assertFails(accept(admin())); // the office saves a quote instead
    await assertFails(accept(drvDb(RAJU)));
    await assertFails(accept(customer('cust1'), { amount: 1440 })); // only the estimate shown
    await assertFails(accept(customer('cust1'), { amount: '1600' }));
    await assertFails(accept(customer('cust1'), { at: new Date(Date.now() - 60000) }));
    await assertFails(accept(customer('cust1'), { note: 'ok' }));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 't1'), { acceptedPrice: { amount: 1600 } }));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 't1'), { acceptedPrice: { amount: 1600, at: serverTimestamp() }, status: 'confirmed' }));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 't1'), { acceptedPrice: 1600 }));
  });

  test('only a booking with an estimate', async () => {
    await seedBooking('t1', { customerUid: 'cust1' }); // 3 hours: no trip
    await assertFails(accept(customer('cust1')));
    await seedBooking('t1', { package: 'one-way-drop', trip: { ...trip, estFrom: 0, estTo: 0 }, customerUid: 'cust1' });
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 't1'), { acceptedPrice: { amount: 0, at: serverTimestamp() } }));
  });
});

describe("driver app — can't make it (3)", () => {
  const giveBack = (db, who, { booking = {}, offer = {} } = {}) =>
    runTransaction(db, async (tx) => {
      const ref = doc(db, 'offers', 'b1');
      await tx.get(ref);
      tx.update(ref, { status: 'released', updatedAt: serverTimestamp(), ...offer });
      tx.update(doc(db, 'bookings', 'b1'), { status: 'confirmed', assignedDriver: null, updatedAt: serverTimestamp(), updatedBy: `driver-${who.phone}`, ...booking });
    });

  beforeEach(async () => {
    await seedDriversRB();
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1' });
    await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date() }));
  });

  test('the driver who took it gives it back before Start: offer released, booking back to confirmed', async () => {
    await assertSucceeds(giveBack(drvDb(RAJU), RAJU));
    const after = {};
    await env.withSecurityRulesDisabled(async (ctx) => {
      after.b = (await getDoc(doc(ctx.firestore(), 'bookings', 'b1'))).data();
      after.o = (await getDoc(doc(ctx.firestore(), 'offers', 'b1'))).data();
    });
    assert.equal(after.b.status, 'confirmed');
    assert.equal(after.b.assignedDriver, null);
    assert.equal(after.o.status, 'released');
  });

  test('also with Start not yet tapped but the taps document missing fields', async () => {
    await seedAs('tripTaps/b1', { driverPhone: RAJU.phone });
    await assertSucceeds(giveBack(drvDb(RAJU), RAJU));
  });

  test('not after he tapped Start', async () => {
    await seedAs('tripTaps/b1', { driverPhone: RAJU.phone, leftAt: new Date() });
    await assertFails(giveBack(drvDb(RAJU), RAJU));
  });

  test('not for someone else, and only both halves together', async () => {
    await assertFails(giveBack(drvDb(SONU), SONU));
    await assertFails(giveBack(customer('cust1'), { phone: 'cust1' }));
    const db = drvDb(RAJU);
    await assertFails(updateDoc(doc(db, 'offers', 'b1'), { status: 'released', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db, 'bookings', 'b1'), { status: 'confirmed', assignedDriver: null, updatedAt: serverTimestamp(), updatedBy: `driver-${RAJU.phone}` }));
    // Back to "new", to someone else, or with anything else changed: refused.
    await assertFails(giveBack(db, RAJU, { booking: { status: 'new' } }));
    await assertFails(giveBack(db, RAJU, { booking: { assignedDriver: SONU } }));
    await assertFails(giveBack(db, RAJU, { offer: { takenBy: null } }));
    await assertFails(giveBack(db, RAJU, { offer: { status: 'withdrawn' } }));
  });

  test('a job already marked done cannot be given back', async () => {
    await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date(), done: true }));
    await assertFails(giveBack(drvDb(RAJU), RAJU));
  });

  test('an admin can still post the released offer again (status released is a valid offer)', async () => {
    await giveBack(drvDb(RAJU), RAJU);
    await assertSucceeds(updateDoc(doc(admin(), 'offers', 'b1'), { status: 'open', takenBy: null, takenAt: null, cities: ['Raipur'], updatedAt: serverTimestamp(), by: 'admin1' }));
  });
});

describe('trip taps — Start, Arrived, Job done, Reached home (5)', () => {
  const ref = (db, id = 'b1') => doc(db, 'tripTaps', id);
  const start = (db, id = 'b1', extra = {}) => setDoc(ref(db, id), { driverPhone: RAJU.phone, leftAt: serverTimestamp(), ...extra });
  const tap = (db, field, id = 'b1') => updateDoc(ref(db, id), { [field]: serverTimestamp() });
  // The office has confirmed this driver on the job (Start needs it).
  const ok = (d) => ({ driverConfirmed: { at: new Date(), by: 'office', driverId: d.id } });

  beforeEach(async () => {
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1', ...ok(RAJU) });
    await seedBooking('t1', { status: 'assigned', assignedDriver: RAJU, package: 'one-way-drop', ...ok(RAJU) });
  });

  test('the assigned driver taps each step once, in order, at the server time', async () => {
    const db = drvDb(RAJU);
    await assertSucceeds(start(db));
    await assertFails(tap(db, 'leftAt')); // once
    await assertFails(tap(db, 'doneAt')); // Arrived first
    await assertSucceeds(tap(db, 'arrivedAt'));
    await assertFails(tap(db, 'arrivedAt'));
    await assertSucceeds(tap(db, 'doneAt'));
    await assertFails(tap(db, 'homeAt')); // only one-way drops get home
    await assertSucceeds(getDoc(ref(db)));
  });

  test('no Start before the office has confirmed him on the job', async () => {
    const db = drvDb(RAJU);
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1' });
    await assertFails(start(db));
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1', ...ok(SONU) }); // someone else's
    await assertFails(start(db));
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1', ...ok(RAJU) });
    await assertSucceeds(start(db));
  });

  test('a one-way drop: Boarded the train after Job done, once, never after Reached home; not on a local job', async () => {
    const db = drvDb(RAJU);
    await assertSucceeds(start(db, 't1'));
    await assertSucceeds(tap(db, 'arrivedAt', 't1'));
    await assertFails(tap(db, 'boardAt', 't1'));
    await assertSucceeds(tap(db, 'doneAt', 't1'));
    await assertSucceeds(tap(db, 'boardAt', 't1'));
    await assertFails(tap(db, 'boardAt', 't1'));
    await assertSucceeds(tap(db, 'homeAt', 't1'));
    await assertSucceeds(start(db));
    await assertSucceeds(tap(db, 'arrivedAt'));
    await assertSucceeds(tap(db, 'doneAt'));
    await assertFails(tap(db, 'boardAt'), 'not a one-way drop');
  });

  test('Boarded cannot come after Reached home', async () => {
    const db = drvDb(RAJU);
    await assertSucceeds(start(db, 't1'));
    await assertSucceeds(tap(db, 'arrivedAt', 't1'));
    await assertSucceeds(tap(db, 'doneAt', 't1'));
    await assertSucceeds(tap(db, 'homeAt', 't1'));
    await assertFails(tap(db, 'boardAt', 't1'));
  });

  test('a one-way drop ends with Reached home', async () => {
    const db = drvDb(RAJU);
    await assertSucceeds(start(db, 't1'));
    await assertFails(tap(db, 'homeAt', 't1'));
    await assertSucceeds(tap(db, 'arrivedAt', 't1'));
    await assertSucceeds(tap(db, 'doneAt', 't1'));
    await assertSucceeds(tap(db, 'homeAt', 't1'));
    await assertFails(tap(db, 'homeAt', 't1'));
  });

  // A client time a minute old: "now" could equal the server time to the millisecond on a fast machine.
  test('no picking his own time, no other shape, no two steps at once', async () => {
    const db = drvDb(RAJU);
    await assertFails(start(db, 'b1', { leftAt: new Date(Date.now() - 60000) }));
    await assertFails(start(db, 'b1', { driverPhone: SONU.phone }));
    await assertFails(start(db, 'b1', { arrivedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db), { driverPhone: RAJU.phone, arrivedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db), { leftAt: serverTimestamp() }));
    await start(db);
    await assertFails(updateDoc(ref(db), { arrivedAt: new Date(Date.now() - 60000) }));
    await assertFails(updateDoc(ref(db), { arrivedAt: serverTimestamp(), doneAt: serverTimestamp() }));
    await assertFails(updateDoc(ref(db), { arrivedAt: serverTimestamp(), note: 'x' }));
    await assertFails(updateDoc(ref(db), { driverPhone: SONU.phone }));
    await assertFails(deleteDoc(ref(db)));
  });

  test('only on his current job; nobody else taps; customers and other drivers cannot read it', async () => {
    await seedBooking('other', { status: 'assigned', assignedDriver: SONU, ...ok(SONU) });
    await seedBooking('done', { status: 'completed', assignedDriver: RAJU, ...ok(RAJU) });
    const db = drvDb(RAJU);
    await assertFails(start(db, 'other'));
    await assertFails(start(db, 'done'));
    await assertFails(start(db, 'nobooking'));
    await assertFails(start(customer('cust1')));
    await assertFails(start(admin()));
    await start(db);
    await assertSucceeds(getDoc(ref(admin())));
    await assertFails(getDoc(ref(customer('cust1'))));
    await assertFails(getDoc(ref(drvDb(SONU))));
    await assertFails(getDoc(ref(guest())));
    // He can look before his first tap (nothing there yet).
    await assertSucceeds(getDoc(ref(db, 't1')));
  });

  test('after the job is completed he still sees his taps, but taps no more', async () => {
    const db = drvDb(RAJU);
    await start(db);
    await tap(db, 'arrivedAt');
    await seedBooking('b1', { status: 'completed', assignedDriver: RAJU, customerUid: 'cust1', ...ok(RAJU) });
    await assertSucceeds(getDoc(ref(db)));
    await assertFails(tap(db, 'doneAt'));
  });

  test('the office gives the job to another driver: it clears the old taps, he starts afresh', async () => {
    await start(drvDb(RAJU));
    await assertFails(deleteDoc(ref(drvDb(RAJU))));
    await assertSucceeds(deleteDoc(ref(admin())));
    await seedBooking('b1', { status: 'assigned', assignedDriver: SONU, customerUid: 'cust1', ...ok(SONU) });
    await assertSucceeds(setDoc(ref(drvDb(SONU)), { driverPhone: SONU.phone, leftAt: serverTimestamp() }));
  });
});

describe('trip taps — "payment received" (UPI spec 4)', () => {
  const ref = (db, id = 'b1') => doc(db, 'tripTaps', id);
  const paid = (db, paidBy = 'upi', extra = {}, id = 'b1') => updateDoc(ref(db, id), { paidBy, paidAt: serverTimestamp(), ...extra });
  const done = (extra = {}) => ({
    driverPhone: RAJU.phone, leftAt: new Date(Date.now() - 4 * 3600_000), arrivedAt: new Date(Date.now() - 3 * 3600_000),
    doneAt: new Date(Date.now() - 60_000), ...extra,
  });

  beforeEach(async () => {
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1' });
  });

  test('after Job done, even once the robot completed the booking: he still reads his taps and taps paid', async () => {
    await seedBooking('b1', { status: 'completed', assignedDriver: RAJU, customerUid: 'cust1', localBill: { amount: 750 } });
    await seedAs('tripTaps/b1', done());
    const db = drvDb(RAJU);
    await assertSucceeds(getDoc(ref(db)));
    await assertFails(getDoc(doc(db, 'bookings', 'b1'))); // the completed booking (and its price) he no longer reads
    await assertSucceeds(paid(db, 'upi'));
    let t;
    await env.withSecurityRulesDisabled(async (ctx) => {
      t = (await getDoc(doc(ctx.firestore(), 'tripTaps', 'b1'))).data();
    });
    assert.equal(t.paidBy, 'upi');
    assert.ok(t.paidAt);
  });

  test('in cash, while the booking is still assigned (a trip waiting for its bill)', async () => {
    await seedAs('tripTaps/b1', done());
    await assertSucceeds(paid(drvDb(RAJU), 'cash'));
  });

  test('not before Job done', async () => {
    await seedAs('tripTaps/b1', { driverPhone: RAJU.phone, leftAt: new Date(), arrivedAt: new Date() });
    await assertFails(paid(drvDb(RAJU), 'upi'));
  });

  test('once: no second tap, no changing his answer', async () => {
    await seedAs('tripTaps/b1', done());
    const db = drvDb(RAJU);
    await assertSucceeds(paid(db, 'cash'));
    await assertFails(paid(db, 'cash'));
    await assertFails(paid(db, 'upi'));
    await assertFails(updateDoc(ref(db), { paidBy: 'upi' }));
  });

  test('only "upi" or "cash", at the server time, exactly those two fields', async () => {
    await seedAs('tripTaps/b1', done());
    const db = drvDb(RAJU);
    await assertFails(paid(db, 'card'));
    await assertFails(paid(db, true));
    await assertFails(paid(db, 'UPI'));
    await assertFails(updateDoc(ref(db), { paidBy: 'upi', paidAt: new Date(Date.now() - 60000) })); // his own clock
    await assertFails(updateDoc(ref(db), { paidBy: 'upi' })); // no time
    await assertFails(updateDoc(ref(db), { paidAt: serverTimestamp() })); // no method
    await assertFails(paid(db, 'cash', { amount: 1 })); // no amount on his taps
    await assertFails(paid(db, 'cash', { note: 'paid' }));
    await assertFails(paid(db, 'cash', { homeAt: serverTimestamp() }));
    await assertFails(updateDoc(ref(db), { amount: 1 }));
    await assertSucceeds(paid(db, 'cash'));
  });

  test('nobody else: another driver, the customer, an admin, a guest; not on a job given to someone else or cancelled', async () => {
    await seedDriversRB();
    await seedAs('tripTaps/b1', done());
    await assertFails(paid(drvDb(SONU), 'upi'));
    await assertFails(paid(customer('cust1'), 'upi'));
    await assertFails(paid(admin(), 'upi'));
    await assertFails(paid(guest(), 'upi'));
    // Sonu's own taps, but the booking is Raju's: refused too.
    await seedAs('tripTaps/b1', done({ driverPhone: SONU.phone }));
    await assertFails(paid(drvDb(SONU), 'upi'));
    // The office gave the job to Sonu: Raju's old taps take no payment.
    await seedAs('tripTaps/b1', done());
    await seedBooking('b1', { status: 'assigned', assignedDriver: SONU, customerUid: 'cust1' });
    await assertFails(paid(drvDb(RAJU), 'upi'));
    await seedBooking('b1', { status: 'cancelled', assignedDriver: RAJU, customerUid: 'cust1' });
    await assertFails(paid(drvDb(RAJU), 'upi'));
    // No booking at all.
    await seedAs('tripTaps/nobooking', done());
    await assertFails(paid(drvDb(RAJU), 'upi', {}, 'nobooking'));
  });
});

describe('offers — cash the driver kept (UPI spec 7)', () => {
  const adminEdit = (fields) => updateDoc(doc(admin(), 'offers', 'b1'), { ...fields, updatedAt: serverTimestamp(), by: 'admin1' });

  beforeEach(async () => {
    await seedDriversRB();
    await seedBooking('b1', { status: 'completed', assignedDriver: RAJU, customerUid: 'cust1' });
  });

  test('an admin can still mark such an offer paid or undo it; the driver still sees it as earnings', async () => {
    await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date(), done: true, cashCollected: 750 }));
    await assertSucceeds(adminEdit({ paid: true, paidAt: serverTimestamp() }));
    await assertSucceeds(adminEdit({ paid: false, paidAt: null }));
    const snap = await assertSucceeds(getDoc(doc(drvDb(RAJU), 'offers', 'b1')));
    assert.equal(snap.data().cashCollected, 750);
  });

  test('zero is a valid amount; the cash itself is the robot’s — an admin cannot change, add or remove it', async () => {
    await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date(), done: true, cashCollected: 0 }));
    await assertSucceeds(adminEdit({ paid: true, paidAt: serverTimestamp() }));
    await assertFails(adminEdit({ cashCollected: 750 }));
    await assertFails(adminEdit({ cashCollected: deleteField() }));
    await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date(), done: true }));
    await assertFails(adminEdit({ cashCollected: 0 }));
    await assertSucceeds(adminEdit({ paid: true, paidAt: serverTimestamp() }));
  });

  test('a stored amount that is not a whole number of rupees ≥ 0 is not an offer shape', async () => {
    for (const bad of [-5, 2.5, '750', null]) {
      await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date(), done: true, cashCollected: bad }));
      await assertFails(adminEdit({ paid: true, paidAt: serverTimestamp() }));
    }
  });

  test('an admin cannot post an offer with cash on it; a driver cannot write it', async () => {
    await seedBooking('b2', { status: 'confirmed' });
    const post = (extra) => setDoc(doc(admin(), 'offers', 'b2'), offerDoc({ bookingId: 'b2', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), by: 'admin1', ...extra }));
    await assertFails(post({ cashCollected: 0 }));
    await assertSucceeds(post({}));
    await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date(), done: true }));
    await assertFails(updateDoc(doc(drvDb(RAJU), 'offers', 'b1'), { cashCollected: 0, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(drvDb(RAJU), 'offers', 'b1'), { cashCollected: 750, updatedAt: serverTimestamp() }));
  });
});

describe('bookings — driverConfirmed: the customer’s details for the confirmed driver only', () => {
  const confirmed = { at: new Date(), by: 'telegram', driverId: 'd1' };
  const giveBack = (db, who) =>
    runTransaction(db, async (tx) => {
      const ref = doc(db, 'offers', 'b1');
      await tx.get(ref);
      tx.update(ref, { status: 'released', updatedAt: serverTimestamp() });
      tx.update(doc(db, 'bookings', 'b1'), { status: 'confirmed', assignedDriver: null, updatedAt: serverTimestamp(), updatedBy: `driver-${who.phone}` });
    });
  const stamped = (fields) => ({ ...fields, updatedAt: serverTimestamp(), updatedBy: 'admin1' });
  const event = (db, id, note, from = 'assigned', to = 'assigned') => [
    doc(collection(db, 'bookings', id, 'events')),
    { type: 'driver', from, to, note, by: 'owner@example.com', at: serverTimestamp() },
  ];

  beforeEach(async () => {
    await seedDriversRB();
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1', driverConfirmed: confirmed });
    await seedAs('offers/b1', offerDoc({ status: 'taken', takenBy: RAJU, takenAt: new Date() }));
  });

  test('"Confirm driver ✓" in /admin: by admin, for the booking’s driver, at the server time, with its timeline entry', async () => {
    await seedBooking('b2', { status: 'assigned', assignedDriver: RAJU });
    const db = admin();
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', 'b2'), stamped({ driverConfirmed: { at: serverTimestamp(), by: 'admin', driverId: 'd1' } }));
    batch.set(...event(db, 'b2', 'Driver confirmed: Raju Sahu'));
    await assertSucceeds(batch.commit());
    await assertSucceeds(getDoc(doc(drvDb(RAJU), 'bookings', 'b2'))); // now he sees it
  });

  test('an admin confirms only in that shape', async () => {
    await seedBooking('b2', { status: 'assigned', assignedDriver: RAJU });
    const confirm = (c) => updateDoc(doc(admin(), 'bookings', 'b2'), stamped({ driverConfirmed: c }));
    await assertFails(confirm({ at: serverTimestamp(), by: 'telegram', driverId: 'd1' })); // the robot's kinds
    await assertFails(confirm({ at: serverTimestamp(), by: 'auto', driverId: 'd1' }));
    await assertFails(confirm({ at: new Date(Date.now() - 60000), by: 'admin', driverId: 'd1' })); // his own clock
    await assertFails(confirm({ at: serverTimestamp(), by: 'admin', driverId: 'd2' })); // not the booking's driver
    await assertFails(confirm({ at: serverTimestamp(), by: 'admin' }));
    await assertFails(confirm({ at: serverTimestamp(), by: 'admin', driverId: 'd1', note: 'x' }));
    await assertFails(confirm('yes'));
    await assertFails(updateDoc(doc(admin(), 'bookings', 'b2'), { driverConfirmed: { at: serverTimestamp(), by: 'admin', driverId: 'd1' } })); // not stamped
    // A booking with no driver has nobody to confirm.
    await seedBooking('b3', { status: 'confirmed' });
    await assertFails(updateDoc(doc(admin(), 'bookings', 'b3'), stamped({ driverConfirmed: { at: serverTimestamp(), by: 'admin', driverId: 'd1' } })));
    // Clearing it is allowed (the office takes the driver off).
    await assertSucceeds(updateDoc(doc(admin(), 'bookings', 'b1'), stamped({ driverConfirmed: null })));
    await assertSucceeds(updateDoc(doc(admin(), 'bookings', 'b1'), stamped({ driverConfirmed: deleteField() })));
  });

  test('the office assigns a driver itself: confirmed by the office in the same batch, for that driver', async () => {
    await seedBooking('b3', { status: 'confirmed' });
    const assign = (driverConfirmed) => {
      const db = admin();
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', 'b3'), stamped({ status: 'assigned', assignedDriver: SONU, driverConfirmed }));
      batch.set(...event(db, 'b3', 'Driver: Sonu Verma', 'confirmed', 'assigned'));
      return batch.commit();
    };
    await assertFails(assign({ at: serverTimestamp(), by: 'office', driverId: 'd1' })); // the old driver, not Sonu
    await assertSucceeds(assign({ at: serverTimestamp(), by: 'office', driverId: 'd2' }));
    await assertSucceeds(getDoc(doc(drvDb(SONU), 'bookings', 'b3')));
    // Changing drivers again: the confirmation follows, or is cleared.
    await assertSucceeds(updateDoc(doc(admin(), 'bookings', 'b3'), stamped({ assignedDriver: RAJU, driverConfirmed: { at: serverTimestamp(), by: 'office', driverId: 'd1' } })));
    await assertFails(getDoc(doc(drvDb(SONU), 'bookings', 'b3')));
    await assertSucceeds(updateDoc(doc(admin(), 'bookings', 'b3'), stamped({ status: 'confirmed', assignedDriver: null, driverConfirmed: null })));
  });

  test('no other browser writes it: not the driver, the customer, nor a new booking', async () => {
    const mine = { at: serverTimestamp(), by: 'admin', driverId: 'd1' };
    await seedBooking('b2', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1' });
    await assertFails(updateDoc(doc(drvDb(RAJU), 'bookings', 'b2'), { driverConfirmed: mine }));
    await assertFails(updateDoc(doc(drvDb(RAJU), 'bookings', 'b2'), stamped({ driverConfirmed: mine, updatedBy: `driver-${RAJU.phone}` })));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 'b2'), { driverConfirmed: mine }));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ driverConfirmed: { by: 'telegram', driverId: 'd1' } })));
  });

  test('"Can’t make it" works before he is confirmed (the app updates the booking without reading it)', async () => {
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1' });
    await assertFails(getDoc(doc(drvDb(RAJU), 'bookings', 'b1')));
    await assertSucceeds(giveBack(drvDb(RAJU), RAJU));
  });

  test('a booking that has it still takes the usual admin and driver changes', async () => {
    await assertSucceeds(getDoc(doc(drvDb(RAJU), 'bookings', 'b1'))); // he can see he was confirmed
    await assertSucceeds(giveBack(drvDb(RAJU), RAJU));
    await seedBooking('b1', { status: 'assigned', assignedDriver: RAJU, customerUid: 'cust1', driverConfirmed: confirmed });
    await assertSucceeds(updateDoc(doc(admin(), 'bookings', 'b1'), { status: 'completed', updatedAt: serverTimestamp(), updatedBy: 'admin1' }));
  });
});

describe('ratings (7)', () => {
  const rating = (extra = {}) => ({ stars: 5, comment: 'Very polite', driverId: 'd1', customerUid: 'cust1', at: serverTimestamp(), ...extra });
  const rate = (db, extra) => setDoc(doc(db, 'ratings', 'b1'), rating(extra));

  beforeEach(() => seedBooking('b1', { status: 'completed', assignedDriver: RAJU, customerUid: 'cust1' }));

  test('the customer rates the driver of a completed job, once; never changed or deleted', async () => {
    await assertSucceeds(rate(customer('cust1')));
    await assertFails(rate(customer('cust1'), { stars: 1 }));
    await assertFails(updateDoc(doc(customer('cust1'), 'ratings', 'b1'), { stars: 1 }));
    await assertFails(deleteDoc(doc(customer('cust1'), 'ratings', 'b1')));
    await assertFails(deleteDoc(doc(admin(), 'ratings', 'b1')));
    await assertSucceeds(getDoc(doc(admin(), 'ratings', 'b1')));
    await assertSucceeds(getDoc(doc(customer('cust1'), 'ratings', 'b1')));
    await assertFails(getDoc(doc(customer('cust2'), 'ratings', 'b1')));
    await assertFails(getDoc(doc(drvDb(RAJU), 'ratings', 'b1')));
    await assertFails(getDoc(doc(guest(), 'ratings', 'b1')));
  });

  test('a comment is optional, up to 300 characters', async () => {
    await assertSucceeds(rate(customer('cust1'), { stars: 3, comment: '' }));
  });

  test('1 to 5 whole stars, his own name, the right driver, the server time, nothing else', async () => {
    const db = customer('cust1');
    for (const stars of [0, 6, 4.5, '5']) await assertFails(rate(db, { stars }));
    await assertFails(rate(db, { comment: 'x'.repeat(301) }));
    await assertFails(rate(db, { driverId: 'd2' }));
    await assertFails(rate(db, { customerUid: 'cust2' }));
    await assertFails(rate(db, { at: new Date(Date.now() - 60000) }));
    await assertFails(rate(db, { tip: 50 }));
    const { comment, ...noComment } = rating();
    await assertFails(setDoc(doc(db, 'ratings', 'b1'), noComment));
  });

  test('not by anyone else, not before the job is completed', async () => {
    await assertFails(rate(customer('cust2'), { customerUid: 'cust2' }));
    await assertFails(rate(guest()));
    await assertFails(rate(admin(), { customerUid: 'admin1' }));
    for (const status of ['confirmed', 'assigned', 'cancelled']) {
      await seedBooking('b1', { status, assignedDriver: RAJU, customerUid: 'cust1' });
      await assertFails(rate(customer('cust1')));
    }
    await seedBooking('b1', { status: 'completed', customerUid: 'cust1' }); // no driver on it
    await assertFails(rate(customer('cust1')));
    await assertFails(setDoc(doc(customer('cust1'), 'ratings', 'nobooking'), rating()));
  });
});

describe('drivers — his UPI ID; ratings and strikes are the robot’s (8, 10)', () => {
  const upi = (db, value, extra = {}) => updateDoc(doc(db, 'drivers', 'd1'), { upi: value, ...extra });

  beforeEach(seedDriversRB);

  test('the driver sets and changes his own UPI ID', async () => {
    const db = drvDb(RAJU);
    await assertSucceeds(upi(db, 'raju@okaxis'));
    await assertSucceeds(upi(db, 'raju.sahu-91_x@ybl'));
    await assertSucceeds(upi(db, '9893302783@paytm', { updatedAt: serverTimestamp() }));
  });

  test('only a UPI-shaped ID, only his own record, nothing else on it', async () => {
    const db = drvDb(RAJU);
    for (const bad of ['raju', 'raju@', '@okaxis', 'r@okaxis', 'raju@ok1', 'raju@okaxis.com', 'raju sahu@okaxis', 'raju@o', 42, ''])
      await assertFails(upi(db, bad));
    await assertFails(upi(db, 'raju@okaxis', { updatedAt: new Date(Date.now() - 60000) }));
    await assertFails(upi(db, 'raju@okaxis', { name: 'Raju S' }));
    await assertFails(upi(db, 'raju@okaxis', { status: 'inactive' }));
    await assertFails(upi(db, 'raju@okaxis', { strikes: 0 }));
    await assertFails(updateDoc(doc(drvDb(SONU), 'drivers', 'd1'), { upi: 'sonu@okaxis' }));
    await assertFails(upi(customer(), 'raju@okaxis'));
    // His login must match his record's number.
    const wrongPhone = env.authenticatedContext('driver-9000000000', { role: 'driver', driverPhone: '9000000000', driverId: 'd1' }).firestore();
    await assertFails(upi(wrongPhone, 'raju@okaxis'));
  });

  test('nobody but the robot writes ratingAvg, ratingCount or strikes — not the driver, not an admin', async () => {
    const db = drvDb(RAJU);
    await assertFails(updateDoc(doc(db, 'drivers', 'd1'), { ratingAvg: 5 }));
    await assertFails(updateDoc(doc(db, 'drivers', 'd1'), { strikes: 0 }));
    const stamp = { updatedAt: serverTimestamp(), updatedBy: 'admin1' };
    await assertFails(updateDoc(doc(admin(), 'drivers', 'd1'), { ratingAvg: 5, ratingCount: 1, ...stamp }));
    await assertFails(updateDoc(doc(admin(), 'drivers', 'd1'), { strikes: 0, ...stamp }));
    await assertSucceeds(updateDoc(doc(admin(), 'drivers', 'd1'), { status: 'inactive', ...stamp }));
  });
});

describe('offers — paid from the rate card (payBy)', () => {
  const adminEdit = (fields) => updateDoc(doc(admin(), 'offers', 'b1'), { ...fields, updatedAt: serverTimestamp(), by: 'admin1' });
  const rateOffer = (extra = {}) => offerDoc({ price: 1200, driverPay: 500, cutPercent: 58, payBy: 'rates', cities: ['Raipur', 'Bhilai', 'Durg'], ...extra });
  const take = (db, who) =>
    runTransaction(db, async (tx) => {
      const ref = doc(db, 'offers', 'b1');
      await tx.get(ref);
      tx.update(ref, { status: 'taken', takenBy: who, takenAt: serverTimestamp(), updatedAt: serverTimestamp() });
      tx.update(doc(db, 'bookings', 'b1'), { status: 'assigned', assignedDriver: who, updatedAt: serverTimestamp(), updatedBy: `driver-${who.phone}` });
    });

  beforeEach(async () => {
    await seedDriversRB();
    await seedBooking('b1', { status: 'confirmed', customerUid: 'cust1' });
  });

  test('a rate-card offer (DriveBuddy keeps more than 30%) is a valid offer: drivers see and take it, an admin edits it', async () => {
    await seedAs('offers/b1', rateOffer());
    await assertSucceeds(getDoc(doc(drvDb(RAJU), 'offers', 'b1')));
    await assertSucceeds(take(drvDb(RAJU), RAJU));
    await assertSucceeds(adminEdit({ done: true }));
    await assertSucceeds(adminEdit({ paid: true, paidAt: serverTimestamp() }));
  });

  test('its share stays 0–80% in whole numbers; payBy is rates or cut', async () => {
    for (const bad of [{ cutPercent: 81 }, { cutPercent: -1 }, { cutPercent: 45.5 }, { payBy: 'x' }, { payBy: true }]) {
      await seedAs('offers/b1', rateOffer(bad));
      await assertFails(adminEdit({ area: 'Telibandha' }));
    }
    await seedAs('offers/b1', rateOffer({ cutPercent: 0, driverPay: 1190 }));
    await assertSucceeds(adminEdit({ area: 'Telibandha' }));
  });

  test('an admin never changes how it is paid, and keeps a cut offer in the 20–30% band', async () => {
    await seedAs('offers/b1', rateOffer());
    await assertFails(adminEdit({ payBy: 'cut' }));
    await assertFails(adminEdit({ payBy: deleteField() }));
    await assertSucceeds(adminEdit({ cutPercent: 45, driverPay: 660 })); // a rate-card offer keeps its own share
    await seedAs('offers/b1', offerDoc({ payBy: 'cut' }));
    await assertFails(adminEdit({ payBy: 'rates' }));
    await assertFails(adminEdit({ cutPercent: 45, driverPay: 330 }));
    await assertSucceeds(adminEdit({ cutPercent: 20, driverPay: 480 }));
    await seedAs('offers/b1', offerDoc());
    await assertFails(adminEdit({ payBy: 'rates', cutPercent: 58, driverPay: 250 }));
    await assertFails(adminEdit({ cutPercent: 10, driverPay: 540 }));
  });

  test('an admin posts by the cut only: 20–30%, never payBy rates', async () => {
    const post = (extra) => setDoc(doc(admin(), 'offers', 'b1'), offerDoc({ createdAt: serverTimestamp(), updatedAt: serverTimestamp(), by: 'admin1', ...extra }));
    await assertFails(post({ payBy: 'rates', cutPercent: 58, driverPay: 250 }));
    await assertFails(post({ cutPercent: 45, driverPay: 330 }));
    await assertFails(post({ cutPercent: 10, driverPay: 540 }));
    await assertSucceeds(post({ payBy: 'cut' }));
  });
});

describe('offers — nearby cities (12)', () => {
  const take = (db, who) =>
    runTransaction(db, async (tx) => {
      const ref = doc(db, 'offers', 'b1');
      const snap = await tx.get(ref);
      if (snap.data()?.status !== 'open') throw new Error('gone');
      tx.update(ref, { status: 'taken', takenBy: who, takenAt: serverTimestamp(), updatedAt: serverTimestamp() });
      tx.update(doc(db, 'bookings', 'b1'), { status: 'assigned', assignedDriver: who, updatedAt: serverTimestamp(), updatedBy: `driver-${who.phone}` });
    });
  const adminOffer = (extra = {}) => offerDoc({ createdAt: serverTimestamp(), updatedAt: serverTimestamp(), by: 'admin1', ...extra });
  const byCities = (db, city) => getDocs(query(collection(db, 'offers'), where('status', '==', 'open'), where('cities', 'array-contains', city)));

  beforeEach(async () => {
    await seedDriversRB();
    await seedBooking('b1', { status: 'confirmed', customerUid: 'cust1' });
  });

  test('widened by the robot: a Bhilai driver sees it (the app asks by cities) and can take it', async () => {
    await seedAs('offers/b1', offerDoc({ cities: ['Raipur', 'Bhilai', 'Durg'] }));
    const snap = await assertSucceeds(byCities(drvDb(SONU), 'Bhilai'));
    assert.deepEqual(snap.docs.map((d) => d.id), ['b1']);
    await assertSucceeds(getDoc(doc(drvDb(SONU), 'offers', 'b1')));
    await assertSucceeds(byCities(drvDb(RAJU), 'Raipur'));
    await assertSucceeds(take(drvDb(SONU), SONU));
  });

  test('its own city only: a Bhilai driver neither sees nor takes it', async () => {
    await seedAs('offers/b1', offerDoc({ cities: ['Raipur'] }));
    // His own city's list is allowed — and does not have it.
    const mine = await assertSucceeds(byCities(drvDb(SONU), 'Bhilai'));
    assert.equal(mine.size, 0);
    await assertFails(getDoc(doc(drvDb(SONU), 'offers', 'b1')));
    await assertFails(take(drvDb(SONU), SONU));
    // Asking for another city's offers is refused, too.
    await assertFails(byCities(drvDb(SONU), 'Raipur'));
    await assertSucceeds(take(drvDb(RAJU), RAJU));
  });

  test('an older offer without cities still works by its city', async () => {
    await seedAs('offers/b1', offerDoc());
    await assertSucceeds(getDocs(query(collection(drvDb(RAJU), 'offers'), where('status', '==', 'open'), where('city', '==', 'Raipur'))));
    await assertFails(getDoc(doc(drvDb(SONU), 'offers', 'b1')));
    await assertSucceeds(take(drvDb(RAJU), RAJU));
  });

  test('an admin posts to its zone (Raipur, Bhilai, Durg; Bilaspur alone), its own city among them', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'offers', 'b1'), adminOffer({ cities: ['Raipur', 'Bhilai', 'Durg'] })));
    for (const id of ['b2', 'b3', 'b4', 'b5']) await seedBooking(id, { status: 'confirmed' });
    const post = (id, extra) => setDoc(doc(admin(), 'offers', id), adminOffer({ bookingId: id, ...extra }));
    await assertFails(post('b2', { cities: ['Raipur', 'Bilaspur'] })); // another zone
    await assertFails(post('b2', { cities: ['Bhilai', 'Durg'] })); // its own city missing
    await assertFails(post('b2', { cities: 'Raipur' }));
    await assertFails(post('b2', { cities: ['Raipur', 'Mumbai'] }));
    await assertFails(post('b2', { cities: [] }));
    await assertSucceeds(post('b2', {}));
    await assertSucceeds(post('b3', { city: 'Bhilai', cities: ['Bhilai', 'Raipur', 'Durg'] }));
    await assertSucceeds(post('b4', { cities: ['Raipur'] })); // part of the zone is fine
    await assertFails(post('b5', { city: 'Bilaspur', cities: ['Bilaspur', 'Raipur'] }));
    await assertSucceeds(post('b5', { city: 'Bilaspur', cities: ['Bilaspur'] }));
    // A Bhilai driver sees the Raipur zone offer and can take it.
    const snap = await assertSucceeds(byCities(drvDb(SONU), 'Bhilai'));
    assert.ok(snap.docs.map((d) => d.id).includes('b1'));
    await assertSucceeds(take(drvDb(SONU), SONU));
    const patch = (cities) => updateDoc(doc(admin(), 'offers', 'b2'), { cities, updatedAt: serverTimestamp(), by: 'admin1' });
    await assertSucceeds(patch(['Raipur', 'Durg']));
    await assertFails(patch(['Durg']));
    await assertFails(patch(['Raipur', 'Mumbai']));
    await assertFails(patch([]));
    await assertFails(patch(['Raipur', 'Bhilai', 'Durg', 'Bilaspur', 'Raipur']));
  });

  test('a driver cannot widen an offer himself', async () => {
    await seedAs('offers/b1', offerDoc({ cities: ['Raipur'] }));
    await assertFails(updateDoc(doc(drvDb(RAJU), 'offers', 'b1'), { cities: ['Raipur', 'Bhilai'], updatedAt: serverTimestamp() }));
  });
});

describe("the robot's own notes", () => {
  test('offerAlerts and reminders are closed to every browser', async () => {
    await seedAs('reminders/b1', { remindedAt: new Date() });
    await seedAs('offerAlerts/b1', { stage: 1 });
    for (const db of [admin(), customer(), drvDb(RAJU), guest()]) {
      await assertFails(getDoc(doc(db, 'reminders', 'b1')));
      await assertFails(getDoc(doc(db, 'offerAlerts', 'b1')));
      await assertFails(setDoc(doc(db, 'reminders', 'b2'), { remindedAt: new Date() }));
    }
  });
});

describe('the train check at the drop (24 Nov 2026): returnCheck and returnPrice are the robot’s; returnChoice', () => {
  const dep = new Date(Date.UTC(2026, 10, 25, 16, 10));
  const check = {
    at: new Date(), dropAt: new Date(Date.UTC(2026, 10, 25, 14)), bus: false, failed: false,
    options: [
      { train: '18452', name: 'Tapaswini Exp', from: 'RNC', dep, arr: new Date(Date.UTC(2026, 10, 26, 1, 40)), change: null, waitMin: 130, waitCharge: 0, price: 2650 },
      { train: '12874', name: 'Ranchi Durg Exp', from: 'HTE', dep: new Date(Date.UTC(2026, 10, 26, 0, 30)), arr: new Date(Date.UTC(2026, 10, 26, 11)), change: null, waitMin: 630, waitCharge: 700, price: 3350 },
    ],
  };
  const choose = (db, train = '18452', extra = {}) =>
    updateDoc(doc(db, 'bookings', 't1'), { returnChoice: { train, dep, at: serverTimestamp(), ...extra } });
  const seed = (extra = {}) => seedBooking('t1', { package: 'one-way-drop', customerUid: 'cust1', status: 'assigned', returnCheck: check, ...extra });

  test('the customer picks one of the trains offered, once, while the booking is open', async () => {
    await seed();
    await assertFails(choose(customer('cust1'), '11111'), 'not one of the trains offered');
    await assertFails(choose(customer('cust2')), 'not their booking');
    await assertFails(choose(guest()));
    await assertFails(choose(customer('cust1'), '18452', { at: new Date(Date.now() - 60000) }), 'the server’s time');
    await assertFails(choose(customer('cust1'), '18452', { note: 'x' }));
    await assertSucceeds(choose(customer('cust1'), '12874'));
    await assertFails(choose(customer('cust1'), '18452'), 'once');
  });

  test('not before the robot offered trains, nor once the booking is done or cancelled', async () => {
    await seed({ returnCheck: null });
    await assertFails(choose(customer('cust1')));
    await seed({ status: 'completed' });
    await assertFails(choose(customer('cust1')));
    await seed({ status: 'cancelled' });
    await assertFails(choose(customer('cust1')));
  });

  test('the office sets any train or clears it; nobody writes the robot’s check or price', async () => {
    await seed();
    const stamp = (extra) => ({ ...extra, updatedAt: serverTimestamp(), updatedBy: 'admin1' });
    await assertSucceeds(updateDoc(doc(admin(), 'bookings', 't1'), stamp({ returnChoice: { train: '22843', dep, at: serverTimestamp() } })));
    await assertSucceeds(updateDoc(doc(admin(), 'bookings', 't1'), stamp({ returnChoice: null })));
    await assertSucceeds(choose(customer('cust1')), 'cleared: the customer can pick again');
    await assertFails(updateDoc(doc(admin(), 'bookings', 't1'), stamp({ returnChoice: { train: 'abc', dep, at: serverTimestamp() } })));
    await assertFails(updateDoc(doc(admin(), 'bookings', 't1'), stamp({ returnCheck: { ...check, failed: true } })));
    await assertFails(updateDoc(doc(admin(), 'bookings', 't1'), stamp({ returnPrice: { price: 1, waitCharge: 0, train: '18452', at: serverTimestamp() } })));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 't1'), { returnPrice: { price: 1, waitCharge: 0, train: '18452', at: serverTimestamp() } }));
    await assertFails(updateDoc(doc(customer('cust1'), 'bookings', 't1'), { returnCheck: null }));
    await assertFails(addDoc(collection(guest(), 'bookings'), booking({ returnCheck: check })));
    // The customer reads them on their booking.
    await assertSucceeds(getDoc(doc(customer('cust1'), 'bookings', 't1')));
  });
});

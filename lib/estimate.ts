/**
 * A booking's price estimate from the site's own pricing: the price a job
 * goes to drivers at by itself (the alerts robot, apps-script/Code.js
 * estimateOf — the same rules; scripts/automation.test.mjs checks both give
 * the same answer), and what the admin panel suggests when nobody has
 * quoted yet. Pure, so it is tested without Firebase.
 */

import type { BookingAcceptedPrice, BookingQuote, BookingTrip } from './bookings.ts';
import { LOCAL_BASE_HOURS } from './local-bill.ts';
import { istStamp } from './when.ts';

/** Where the estimate comes from; '' = no estimate (the office prices it on the call). */
export type EstimateBasis = 'quote' | 'accepted' | 'fixed' | 'fullDay' | 'night' | 'trip' | '';

/** `nightExtra`: the night charge inside `amount`, when there is one. */
export type Estimate = { amount: number; basis: EstimateBasis; nightExtra?: number };

/** The site's prices the estimate reads (site-settings.ts prices). */
export type EstimatePrices = {
  oneHour?: number;
  threeHours?: number;
  twelveHours?: number;
  fullDay?: { from?: number; to?: number };
  nightFrom?: number;
  nightExtra?: number;
};

export type EstimateBooking = {
  package: string;
  /** India time, "2026-12-27T19:00"; '' = as soon as possible: then from when it was booked. */
  preferredTime?: string;
  createdAt?: Date | null;
  quote?: Pick<BookingQuote, 'amount'> | null;
  acceptedPrice?: Pick<BookingAcceptedPrice, 'amount'> | null;
  trip?: Pick<BookingTrip, 'estTo'> | null;
};

/**
 * Where an estimate comes from, in words for the admin panel ("full day (top
 * of the ₹1,000–1,200 range)"). The range formatter is passed in
 * (lib/settings.ts rupeeRange), so no figure is typed here.
 */
export function estimateBasisText(
  e: Estimate,
  prices: EstimatePrices,
  range: (from: number, to: number) => string,
): string {
  if (e.nightExtra) {
    const { nightExtra, ...day } = e;
    return `${estimateBasisText(day, prices, range)} + ${range(nightExtra, nightExtra)} for the night`;
  }
  switch (e.basis) {
    case 'quote':
      return 'the price agreed on the call';
    case 'accepted':
      return 'the trip price the customer accepted in the app';
    case 'fixed':
      return 'fixed package price';
    case 'fullDay': {
      const { from = e.amount, to = e.amount } = prices.fullDay ?? {};
      return `full day (top of the ${range(from, to)} range)`;
    }
    case 'night':
      return 'night driver from-price';
    case 'trip':
      return 'the trip estimate the customer saw';
    default:
      return '';
  }
}

/** Whole rupees from 100 to 500000, else 0 (passed over). */
function whole(v: unknown): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 100 && n <= 500000 ? n : 0;
}

/** Is any of the booked time (its start, India time, and the package's hours) between 12 AM and 5 AM? */
export function touchesNight(start: string, hours: number): boolean {
  if (start.length < 16) return false; // no time
  const from = Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16));
  return from < 5 * 60 || from + hours * 60 > 24 * 60;
}

/**
 * In this order: the price agreed on the call (quote) → the trip price the
 * customer accepted in the app (accepted) → 1 hour / 3 hours / 12 hours: the fixed price
 * (fixed) → local full day: the top of its range (fullDay) → night driver:
 * its from-price (night) → outstation / one-way drop: the trip estimate the
 * customer saw (trip). Anything else — hospital / emergency, monthly,
 * wedding / event, a trip without an estimate — has none. The site's price for
 * 1, 3, 8 or 12 hours gets nightExtra once when it touches the night; an agreed
 * or accepted price has it already.
 */
export function estimateOf(b: EstimateBooking, prices: EstimatePrices): Estimate {
  const steps: [EstimateBasis, unknown][] = [
    ['quote', b.quote?.amount],
    ['accepted', b.acceptedPrice?.amount],
  ];
  if (b.package === '1-hour-300') steps.push(['fixed', prices.oneHour]);
  if (b.package === '3-hours-600') steps.push(['fixed', prices.threeHours]);
  if (b.package === 'local-12-hours') steps.push(['fixed', prices.twelveHours]);
  if (b.package === 'local-full-day') steps.push(['fullDay', prices.fullDay?.to]);
  if (b.package === 'night-driver') steps.push(['night', prices.nightFrom]);
  if (b.package === 'outstation' || b.package === 'one-way-drop') steps.push(['trip', b.trip?.estTo]);
  for (const [basis, value] of steps) {
    const amount = whole(value);
    if (!amount) continue;
    const start = b.preferredTime || (b.createdAt ? istStamp(b.createdAt.getTime()) : '');
    const nightExtra =
      (basis === 'fixed' || basis === 'fullDay') && touchesNight(start, LOCAL_BASE_HOURS[b.package]!) ? whole(prices.nightExtra) : 0;
    return nightExtra ? { amount: amount + nightExtra, basis, nightExtra } : { amount, basis };
  }
  return { amount: 0, basis: '' };
}

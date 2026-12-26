/**
 * The checked settings, plus every price formatted the way the site shows it.
 *
 * Pages and content import from here, never from site-settings.ts directly, so
 * every value has been through `checkSettings` and every price is formatted the
 * same way everywhere: Indian digit grouping (₹16,000, ₹1,00,000) and an en dash
 * for ranges (₹1,000–1,200). No price is typed anywhere else in the code —
 * `scripts/check-prices.mjs` fails the build if one is.
 */

import { settings as raw } from '@/site-settings';
import type { TripRules } from './outstation';
import type { RailRules } from './rail';
import { checkSettings, type SiteSettings } from './settings-schema';

export const settings: SiteSettings = checkSettings(raw);

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** 16000 → "₹16,000" */
export const rupees = (n: number) => `₹${inr.format(n)}`;

const inrPaise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** A price a km with paise: 2.5 → "₹2.50", 3.25 → "₹3.25", 3 → "₹3". */
export const paise = (n: number) => `₹${Number.isInteger(n) ? inr.format(n) : inrPaise.format(n)}`;

/** (1000, 1200) → "₹1,000–1,200"; a range whose ends match collapses to one price. */
export const rupeeRange = (from: number, to: number) =>
  from === to ? rupees(from) : `₹${inr.format(from)}–${inr.format(to)}`;

const { prices: p, monthly: m } = settings;

/** "1 day" / "2 days". */
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

const joiningFee = {
  from: Math.round((m.basic.from * m.joiningFeePercent) / 100),
  to: Math.round((m.basic.to * m.joiningFeePercent) / 100),
};
const premiumJoiningFee = Math.round((m.premium * m.premiumJoiningFeePercent) / 100);

/** Every price as display text. Content, schema and the Hindi pages read these. */
export const priceText = {
  oneHour: rupees(p.oneHour),
  threeHours: rupees(p.threeHours),
  twelveHours: rupees(p.twelveHours),
  fullDay: rupeeRange(p.fullDay.from, p.fullDay.to),
  /** Per 24 h of the driver's time on an outstation trip or one-way drop farther than the nearby tiers. */
  outstation: rupeeRange(p.outstation.from, p.outstation.to),
  /** Per day of an outstation trip, nearest to farthest: "₹1,050–1,750". */
  outstationSpan: rupeeRange(Math.min(p.outstation.from, ...p.outstationNear.map((t) => t.from)), p.outstation.to),
  /** "₹1,050–1,350 a day up to 160 km away, ₹1,450–1,750 farther" */
  outstationByDistance: [
    ...p.outstationNear.map((t, i) => `${rupeeRange(t.from, t.to)}${i === 0 ? ' a day' : ''} up to ${t.upToKm} km${i === 0 ? ' away' : ''}`),
    `${rupeeRange(p.outstation.from, p.outstation.to)}${p.outstationNear.length ? ' farther' : ' a day'}`,
  ].join(', '),
  /** A same-day one-way drop (up to the first nearby tier): "₹1,050–1,350". */
  sameDayDrop: p.outstationNear[0] ? rupeeRange(p.outstationNear[0].from, p.outstationNear[0].to) : rupeeRange(p.outstation.from, p.outstation.to),
  /** "160 km" — he is home the same day up to this far. */
  sameDayKm: `${p.outstationNear[0]?.upToKm ?? 0} km`,
  /** Each hour past the 24-hour blocks (and of driving beyond the day on a round trip). */
  outstationExtraHour: rupees(settings.outstation.extraHour),
  /** Each hour a job in the city runs over its package. */
  localExtraHour: rupees(p.localExtraHour),
  /** A long one-way drop (outstation.oneWay, 24 Nov 2026 v4): the drive's bands, a night on the road, his wait, the least in all. */
  oneWayFirst: rupees(settings.outstation.oneWay.first),
  oneWayFirstKm: `${settings.outstation.oneWay.firstKm} km`,
  oneWayPerKm: paise(settings.outstation.oneWay.perKm),
  oneWayPerKmFarther: paise(settings.outstation.oneWay.perKmFarther),
  oneWayFartherKm: `${settings.outstation.oneWay.fartherFromKm} km`,
  oneWayNight: rupees(settings.outstation.oneWay.night),
  oneWayWaitKm: `${settings.outstation.oneWay.waitFromKm} km`,
  oneWayWaitHour: rupees(settings.outstation.oneWay.waitHour),
  oneWayWaitMax: rupees(settings.outstation.oneWay.waitMax),
  oneWayWaitFree: `${settings.outstation.oneWay.waitFreeHours} hours`,
  oneWayMinimum: rupees(settings.outstation.oneWay.minimum),
  /** One-way drops farther than the same-day distance, in a few words (24 Nov 2026, v4). */
  timeRule: (() => {
    const ow = settings.outstation.oneWay;
    return (
      `${rupees(ow.first)} for the first ${ow.firstKm} km, then ${paise(ow.perKm)} a km (${paise(ow.perKmFarther)} after ${ow.fartherFromKm} km), ` +
      `${rupees(ow.night)} a night on the road, and past ${ow.waitFromKm} km his wait for the train after ${ow.waitFreeHours} hours at ${rupees(ow.waitHour)} an hour`
    );
  })(),
  /** The whole one-way drop price: up to the same-day distance one price; farther, the drive, the nights and his wait. */
  get oneWayRule() {
    const ow = settings.outstation.oneWay;
    return (
      `Up to ${this.sameDayKm} he is home the same day: one price for the trip, ${this.sameDayDrop} by distance. ` +
      `Farther: the drive — ${rupees(ow.first)} for the first ${ow.firstKm} km, ${paise(ow.perKm)} a km up to ${ow.fartherFromKm} km, ${paise(ow.perKmFarther)} a km after that — ` +
      `plus ${rupees(ow.night)} for each night he stops on the road. Past ${ow.waitFromKm} km his wait for the train home counts too: ` +
      `the first ${ow.waitFreeHours} hours free, then ${rupees(ow.waitHour)} an hour, at most ${rupees(ow.waitMax)}. The train ride itself is never charged. ` +
      `The total to the nearest ${rupees(ow.roundTo)}, at least ${rupees(ow.minimum)}. You book and pay his ticket.`
    );
  },
  outstationHours: `${settings.outstation.hoursPerDay} hours`,
  mealAllowance: rupees(settings.outstation.mealAllowance),
  nightExtra: rupees(p.nightExtra),
  /** The lowest price on the site, for "from ₹300" lines. */
  startingFrom: rupees(Math.min(p.oneHour, p.threeHours, p.fullDay.from)),
  basic: rupeeRange(m.basic.from, m.basic.to),
  basicFrom: rupees(m.basic.from),
  premium: rupees(m.premium),
  joiningFee: rupeeRange(joiningFee.from, joiningFee.to),
  joiningFeePercent: `${m.joiningFeePercent}%`,
  premiumJoiningFee: rupees(premiumJoiningFee),
  premiumJoiningFeePercent: `${m.premiumJoiningFeePercent}%`,
  extraHour: rupees(m.extraHour),
  standIn: rupees(m.standInPerDay),
  replacement: `within ${days(m.replacementDays)}`,
  /** Partner program rewards (/partners/). */
  partnerMonthly: rupees(settings.partners.monthlyCustomer),
  partnerCommission: `${settings.partners.commissionPercent}%`,
  /** What the commission means on a driver-only full day, e.g. "₹100–120". */
  partnerCommissionFullDay: rupeeRange(
    Math.round((p.fullDay.from * settings.partners.commissionPercent) / 100),
    Math.round((p.fullDay.to * settings.partners.commissionPercent) / 100),
  ),
  partnerDiscount: rupees(settings.partners.joiningDiscount),
  /** Driving lesson courses (/driving-lessons/). */
  lessonsBasic: rupees(settings.lessons.basic),
  lessonsAdvanced: rupees(settings.lessons.advanced),
} as const;

/** Whole-rupee bounds of everything sold at a listed price, for JSON-LD priceRange/minPrice. */
export const priceBounds = {
  min: Math.min(p.oneHour, p.threeHours, p.twelveHours, p.fullDay.from, p.outstation.from, ...p.outstationNear.map((t) => t.from)),
  max: Math.max(p.oneHour, p.threeHours, p.twelveHours, p.fullDay.to, p.outstation.to),
};

export { joiningFee as joiningFeeAmount };

/** The train lookup's rules for lib/rail.ts, and where the robot answers ('' = no lookup). */
export const railRules: RailRules = {
  transferBufferMinutes: settings.trains.transferBufferMinutes,
  maxTransferHours: settings.trains.maxTransferHours,
  directWithinHours: settings.trains.directWithinHours,
  maxWaitHours: settings.trains.maxWaitHours,
  maxOptions: settings.trains.maxOptions,
};
export const railLookupUrl = (settings.trains.lookupUrl || settings.alerts.pingUrl).trim();

/** The trip rules for lib/outstation.ts, from the checked settings. */
export const tripRules: TripRules = {
  dayRate: { from: p.outstation.from, to: p.outstation.to },
  nearRates: p.outstationNear.map((t) => ({ upToKm: t.upToKm, from: t.from, to: t.to })),
  nearFromKm: settings.outstation.nearFromKm,
  dayTopFromKm: settings.outstation.dayTopFromKm,
  returnHour: settings.outstation.returnHour,
  returnMaxPerDay: settings.outstation.returnMaxPerDay,
  returnFullDayAfter: settings.outstation.returnFullDayAfterHours,
  extraFullDayAfter: settings.outstation.extraFullDayAfterHours,
  extraHour: settings.outstation.extraHour,
  hoursPerDay: settings.outstation.hoursPerDay,
  oneWay: { ...settings.outstation.oneWay },
  drive: { ...settings.outstation.drive },
  sameDayMaxHours: settings.outstation.sameDayMaxHours,
  kmPerDay: settings.outstation.kmPerDay,
  averageKmh: settings.outstation.averageKmh,
  busKmh: settings.outstation.busKmh,
  stationHours: settings.outstation.stationHours,
  localWithinKm: settings.outstation.localWithinKm,
};

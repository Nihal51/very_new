/**
 * The shape of site-settings.ts, and the checks that run on it at build time.
 *
 * The settings file is meant to be edited by hand in the GitHub web editor, so a
 * mistake there must never reach the live site. Two layers catch it:
 *   1. TypeScript, via `satisfies SiteSettings` — a word where a number belongs,
 *      or a misspelt or missing key, fails `npm run lint` with the line number.
 *   2. `checkSettings` below — values that type-check but make no sense (a
 *      9-digit phone, a range that runs backwards, a ₹0 price) fail the build
 *      with a message that says which setting and what is wrong with it.
 * The deploy workflow publishes only after both pass, so the site that is live
 * stays live until the file is fixed.
 */

type Range = { from: number; to: number };
/** A day price for trips up to `upToKm` away (one way, by road). */
export type NearRate = Range & { upToKm: number };

export type SiteSettings = {
  notice: { show: boolean; text: string };
  contact: { phone: string; phoneAlt: string; whatsapp: string; email: string };
  google: { profile: string; writeReview: string; cityReviews: Record<string, string> };
  login: { phoneOtp: boolean };
  /** The alerts robot's web-app URL; the website pings it after each booking so alerts go out in seconds. */
  alerts: { pingUrl: string };
  /** The live train lookup for the way home (lib/rail.ts). */
  trains: {
    lookupUrl: string;
    transferBufferMinutes: number;
    maxTransferHours: number;
    directWithinHours: number;
    maxWaitHours: number;
    maxOptions: number;
    /** The robot's train check at the drop: he can board this many minutes after he hands over the car. */
    toStationMinutes: number;
  };
  prices: {
    oneHour: number;
    threeHours: number;
    /** 12 hours in the city (package local-12-hours). */
    twelveHours: number;
    fullDay: Range;
    /** Per 24 h of the driver's time on an outstation trip or one-way drop, farther than the last nearby tier. */
    outstation: Range;
    /** Cheaper days for places closer by: one-way road km from the pickup city, nearest first (the first: same-day drops). */
    outstationNear: readonly NearRate[];
    /** Added once to a local package when any of its time is between 12 AM and 5 AM. */
    nightExtra: number;
    /** oneHour + nightExtra (checked). */
    nightFrom: number;
    /** Each hour a local job runs over its package (the automatic bill from the Driver app's taps). */
    localExtraHour: number;
  };
  /** Cash on jobs (the alerts robot and the Driver app read it from /app-config.json). */
  payments: {
    /** Rupees of DriveBuddy's cash a driver may hold before he gets no new job alerts (until he settles). */
    cashLimit: number;
  };
  /** Trip rules for the outstation estimate (lib/outstation.ts). */
  outstation: {
    /** The day price rises with the distance: from the first tier's `from` at nearFromKm … */
    nearFromKm: number;
    /** … to prices.outstation.to at dayTopFromKm (lib/outstation.ts dayRateFor). */
    dayTopFromKm: number;
    hoursPerDay: number;
    /**
     * One-way drops farther than the first nearby tier (customer prices, 24 Nov 2026 v4; lib/outstation.ts
     * longOneWayPrice): the drive by distance bands, each night on the road, his wait for the train home
     * (farther than waitFromKm), the final bill's stops, the least such a drop costs and the rounding.
     */
    oneWay: {
      firstKm: number;
      first: number;
      perKm: number;
      fartherFromKm: number;
      perKmFarther: number;
      night: number;
      waitFromKm: number;
      waitFreeHours: number;
      waitHour: number;
      waitMax: number;
      stopsFreeHours: number;
      stopsHour: number;
      minimum: number;
      roundTo: number;
    };
    /** One-way drops: the driving speed, a break after each full breakEveryHours of driving, the hours on the road a day. */
    drive: { kmh: number; breakEveryHours: number; breakMinutes: number; maxRoadHoursPerDay: number };
    /** A place not among our destinations: road km ≈ the straight line × this (lib/places.ts placeKm). */
    roadFactor: number;
    /** A round trip with up to this many hours of driving there and back is back within the 24 hours: one day. */
    sameDayMaxHours: number;
    /** Per hour past the 24-hour blocks of a one-way drop; per driving hour beyond hoursPerDay on a round trip. */
    extraHour: number;
    /** Round trips: driving hours left over after the full days — more than this count as a full day. */
    extraFullDayAfterHours: number;
    /** Quotes and bills from before 8 Nov 2026: per hour of his way home. */
    returnHour: number;
    /** The most return hours cost in any 24 hours. */
    returnMaxPerDay: number;
    /** Way home: the hours left over after full days — more than this counts as a full day. */
    returnFullDayAfterHours: number;
    /** Per day, if the customer does not give the driver his meals. */
    mealAllowance: number;
    kmPerDay: number;
    averageKmh: number;
    busKmh: number;
    stationHours: number;
    /** Final bill: minutes of an hour not charged (15: 4 h 15 m = 4 h). */
    graceMinutes: number;
    localWithinKm: number;
    /** Used only by the /admin quote calculator; not published to the app. */
    targetProfitPercent: number;
    minProfitPercent: number;
    maxProfitPercent: number;
    /** The build's profit guard (checkDriverCosts): no price may earn less than this on what drivers cost. */
    guardProfitPercent: number;
  };
  monthly: {
    basic: Range;
    joiningFeePercent: number;
    premium: number;
    premiumJoiningFeePercent: number;
    hoursPerDay: number;
    extraHour: number;
    daysOffPerMonth: number;
    standInPerDay: number;
    replacementDays: number;
  };
  /** Driving lessons in the customer's own car (/driving-lessons/). */
  lessons: {
    basic: number;
    basicDays: number;
    advanced: number;
    advancedDays: number;
    hoursPerLesson: number;
  };
  /** The DriveBuddy mobile app (Nihal51/drivebuddy-mobile), via /app-config.json. */
  app: {
    /** Installed apps older than this show "Please update". Format 1.0.0. */
    minVersion: string;
    playStoreUrl: string;
    appStoreUrl: string;
  };
  partners: {
    monthlyCustomer: number;
    /** % of each full-day, outstation, wedding or event booking a partner sends. */
    commissionPercent: number;
    joiningDiscount: number;
  };
};

/**
 * @param driverCosts optional, from the DRIVER_COSTS build secret (never in this
 *   public repo): what drivers cost, e.g. "outstation=1000-1100; fullDay=700".
 *   When set, a price that would earn less than outstation.guardProfitPercent on
 *   those costs fails the build — a typo like 1150 for 1450 never goes live.
 */
export function checkSettings(s: SiteSettings, driverCosts?: string): SiteSettings {
  const problems: string[] = [];
  const mobile = /^[6-9]\d{9}$/;

  const price = (name: string, n: number) => {
    if (!Number.isInteger(n) || n <= 0) problems.push(`${name} must be a whole number above 0 (it is ${n})`);
  };
  const range = (name: string, r: Range) => {
    price(`${name}.from`, r.from);
    price(`${name}.to`, r.to);
    if (r.from > r.to) problems.push(`${name}: "from" (${r.from}) is bigger than "to" (${r.to})`);
  };
  const count = (name: string, n: number, max: number) => {
    if (!Number.isInteger(n) || n < 0 || n > max)
      problems.push(`${name} must be a whole number from 0 to ${max} (it is ${n})`);
  };

  for (const key of ['phone', 'phoneAlt', 'whatsapp'] as const) {
    if (!mobile.test(s.contact[key]))
      problems.push(`contact.${key} must be a 10-digit mobile number without +91 or spaces (it is "${s.contact[key]}")`);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contact.email))
    problems.push(`contact.email does not look like an email address ("${s.contact.email}")`);

  /* Only Google's own addresses: these links go out under the business's name to
     customers who trust it, so a typo or a pasted tracking link must not be able to
     send them somewhere else. */
  const googleLink = (name: string, url: string) => {
    try {
      const u = new URL(url);
      const ok =
        u.protocol === 'https:' &&
        ['maps.app.goo.gl', 'g.page', 'goo.gl', 'g.co', 'maps.google.com', 'www.google.com', 'google.com', 'search.google.com'].includes(u.hostname);
      if (!ok) problems.push(`${name} must be an https link on a Google address (it is "${url}")`);
    } catch {
      problems.push(`${name} is not a web link ("${url}")`);
    }
  };
  googleLink('google.profile', s.google.profile);
  if (s.google.writeReview.trim()) googleLink('google.writeReview', s.google.writeReview);
  for (const [city, url] of Object.entries(s.google.cityReviews))
    if (url.trim()) googleLink(`google.cityReviews.${city}`, url);

  if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(s.app.minVersion))
    problems.push(`app.minVersion must look like 1.0.0 (it is "${s.app.minVersion}")`);
  /* Store links only: an "update" button must never send customers anywhere else. */
  const storeLink = (name: string, url: string, host: string) => {
    if (!url.trim()) return;
    try {
      const u = new URL(url);
      if (u.protocol !== 'https:' || u.hostname !== host)
        problems.push(`${name} must be an https link on ${host} (it is "${url}")`);
    } catch {
      problems.push(`${name} is not a web link ("${url}")`);
    }
  };
  storeLink('app.playStoreUrl', s.app.playStoreUrl, 'play.google.com');
  storeLink('app.appStoreUrl', s.app.appStoreUrl, 'apps.apple.com');

  if (s.notice.show && !s.notice.text.trim()) problems.push('notice.show is true but notice.text is empty');
  if (s.notice.text.length > 160)
    problems.push(`notice.text is ${s.notice.text.length} characters — keep it under 160 so it fits on a phone`);

  price('prices.oneHour', s.prices.oneHour);
  price('prices.threeHours', s.prices.threeHours);
  price('prices.twelveHours', s.prices.twelveHours);
  if (s.prices.twelveHours <= s.prices.threeHours)
    problems.push('prices.twelveHours (12 hours) should cost more than the 3-hour package');
  range('prices.fullDay', s.prices.fullDay);
  range('prices.outstation', s.prices.outstation);
  /* Nearby tiers: nearest first, each cheaper than (or the same as) the next, none above the long-trip price. */
  const near = Array.isArray(s.prices.outstationNear) ? s.prices.outstationNear : [];
  if (!Array.isArray(s.prices.outstationNear)) problems.push('prices.outstationNear must be a list [ … ] (it can be empty)');
  if (near.length > 6) problems.push('prices.outstationNear: at most 6 tiers');
  near.forEach((t, i) => {
    const name = `prices.outstationNear[${i + 1}]`;
    range(name, t);
    count(`${name}.upToKm`, t.upToKm, 1000);
    const before = near[i - 1];
    if (before && t.upToKm <= before.upToKm) problems.push(`${name}.upToKm (${t.upToKm}) must be farther than the tier before (${before.upToKm})`);
    if (before && (t.from < before.from || t.to < before.to)) problems.push(`${name} must not be cheaper than the nearer tier before it`);
    if (t.from > s.prices.outstation.from || t.to > s.prices.outstation.to)
      problems.push(`${name} (${t.from}–${t.to}) must not cost more than prices.outstation (${s.prices.outstation.from}–${s.prices.outstation.to})`);
  });
  price('prices.nightExtra', s.prices.nightExtra);
  if (s.prices.nightFrom !== s.prices.oneHour + s.prices.nightExtra)
    problems.push(`prices.nightFrom must be oneHour + nightExtra (${s.prices.oneHour + s.prices.nightExtra})`);
  price('prices.localExtraHour', s.prices.localExtraHour);
  if (s.prices.localExtraHour > s.prices.threeHours)
    problems.push('prices.localExtraHour (one hour over a package) should not cost more than the 3-hour package — is a 0 too many?');

  price('payments.cashLimit', s.payments.cashLimit);
  if (s.payments.cashLimit > 50000)
    problems.push(`payments.cashLimit (${s.payments.cashLimit}) is more than 50000 — is a 0 too many?`);

  const ow = s.outstation.oneWay;
  for (const k of ['first', 'night', 'waitHour', 'waitMax', 'stopsHour', 'minimum', 'roundTo'] as const) price(`outstation.oneWay.${k}`, ow[k]);
  for (const k of ['perKm', 'perKmFarther'] as const)
    if (!(Number.isFinite(ow[k]) && ow[k] > 0 && ow[k] <= 100 && Math.round(ow[k] * 100) === ow[k] * 100))
      problems.push(`outstation.oneWay.${k} (${ow[k]}) must be a price a km above 0, at most 100, in paise at the finest`);
  for (const k of ['firstKm', 'fartherFromKm', 'waitFromKm'] as const) count(`outstation.oneWay.${k}`, ow[k], 5000);
  if (!(ow.firstKm < ow.fartherFromKm))
    problems.push(`outstation.oneWay.firstKm (${ow.firstKm}) must be less than fartherFromKm (${ow.fartherFromKm})`);
  count('outstation.oneWay.waitFreeHours', ow.waitFreeHours, 24);
  count('outstation.oneWay.stopsFreeHours', ow.stopsFreeHours, 24);
  if (ow.roundTo > 500) problems.push(`outstation.oneWay.roundTo (${ow.roundTo}) must be at most 500`);
  // The saved quotes' and bills' check (firestore.rules isQuote / isBill): at most 1,000 an hour, 5,000 a night.
  if (ow.waitHour > 1000 || ow.stopsHour > 1000) problems.push('outstation.oneWay.waitHour and stopsHour must be at most 1000');
  if (ow.night > 5000) problems.push(`outstation.oneWay.night (${ow.night}) must be at most 5000`);
  if (ow.waitMax < ow.waitHour) problems.push(`outstation.oneWay.waitMax (${ow.waitMax}) must be at least waitHour (${ow.waitHour})`);
  const dr = s.outstation.drive;
  count('outstation.drive.kmh', dr.kmh, 100);
  if (dr.kmh < 20) problems.push('outstation.drive.kmh must be at least 20');
  count('outstation.drive.breakEveryHours', dr.breakEveryHours, 12);
  if (dr.breakEveryHours < 1) problems.push('outstation.drive.breakEveryHours must be at least 1');
  count('outstation.drive.breakMinutes', dr.breakMinutes, 120);
  count('outstation.drive.maxRoadHoursPerDay', dr.maxRoadHoursPerDay, 16);
  if (!(Number.isFinite(s.outstation.roadFactor) && s.outstation.roadFactor >= 1 && s.outstation.roadFactor <= 2))
    problems.push(`outstation.roadFactor (${s.outstation.roadFactor}) must be a number from 1 to 2 (roads are longer than the straight line)`);
  if (dr.maxRoadHoursPerDay < 6) problems.push('outstation.drive.maxRoadHoursPerDay must be at least 6');

  const o = s.outstation;
  count('outstation.hoursPerDay', o.hoursPerDay, 16);
  if (o.hoursPerDay < 8) problems.push('outstation.hoursPerDay must be at least 8');
  count('outstation.sameDayMaxHours', o.sameDayMaxHours, 20);
  if (o.sameDayMaxHours < o.hoursPerDay)
    problems.push('outstation.sameDayMaxHours must be at least hoursPerDay');
  price('outstation.extraHour', o.extraHour);
  price('outstation.returnHour', o.returnHour);
  price('outstation.returnMaxPerDay', o.returnMaxPerDay);
  count('outstation.returnFullDayAfterHours', o.returnFullDayAfterHours, 23);
  if (o.returnMaxPerDay < o.returnHour)
    problems.push('outstation.returnMaxPerDay must be at least one returnHour');
  price('outstation.mealAllowance', o.mealAllowance);
  count('outstation.kmPerDay', o.kmPerDay, 800);
  if (o.kmPerDay < 200) problems.push('outstation.kmPerDay must be at least 200');
  count('outstation.averageKmh', o.averageKmh, 80);
  if (o.averageKmh < 20) problems.push('outstation.averageKmh must be at least 20');
  count('outstation.busKmh', o.busKmh, 100);
  if (o.busKmh < 20) problems.push('outstation.busKmh must be at least 20');
  count('outstation.stationHours', o.stationHours, 6);
  count('outstation.graceMinutes', o.graceMinutes, 59);
  count('outstation.extraFullDayAfterHours', o.extraFullDayAfterHours, 23);
  count('outstation.nearFromKm', o.nearFromKm, 1000);
  count('outstation.dayTopFromKm', o.dayTopFromKm, 3000);
  const firstTier = near[0]?.upToKm ?? 0;
  if (near.length && o.nearFromKm >= firstTier)
    problems.push(`outstation.nearFromKm (${o.nearFromKm}) must be closer than the first prices.outstationNear tier (${firstTier} km)`);
  if (o.dayTopFromKm <= (near[near.length - 1]?.upToKm ?? 0))
    problems.push('outstation.dayTopFromKm must be farther than the last prices.outstationNear tier');
  if (o.extraFullDayAfterHours >= o.hoursPerDay)
    problems.push('outstation.extraFullDayAfterHours must be less than hoursPerDay');
  const tr = s.trains;
  if (tr.lookupUrl && !/^https:\/\/script\.google(usercontent)?\.com\//.test(tr.lookupUrl))
    problems.push('trains.lookupUrl must be the alerts robot’s web app address (https://script.google.com/…/exec) or empty');
  count('trains.transferBufferMinutes', tr.transferBufferMinutes, 600);
  if (tr.transferBufferMinutes < 30) problems.push('trains.transferBufferMinutes must be at least 30');
  count('trains.maxTransferHours', tr.maxTransferHours, 48);
  count('trains.directWithinHours', tr.directWithinHours, 96);
  count('trains.maxWaitHours', tr.maxWaitHours, 96);
  count('trains.maxOptions', tr.maxOptions, 10);
  if (tr.maxOptions < 1) problems.push('trains.maxOptions must be at least 1');
  count('trains.toStationMinutes', tr.toStationMinutes, 240);
  count('outstation.localWithinKm', o.localWithinKm, 150);
  count('outstation.targetProfitPercent', o.targetProfitPercent, 60);
  count('outstation.minProfitPercent', o.minProfitPercent, 60);
  count('outstation.maxProfitPercent', o.maxProfitPercent, 60);
  count('outstation.guardProfitPercent', o.guardProfitPercent, 60);
  if (!(o.minProfitPercent <= o.targetProfitPercent && o.targetProfitPercent <= o.maxProfitPercent))
    problems.push('outstation: minProfitPercent ≤ targetProfitPercent ≤ maxProfitPercent');
  if (o.extraHour * o.hoursPerDay > s.prices.outstation.to * 2)
    problems.push('outstation.extraHour looks too high for the day price — is a 0 too many?');
  if (o.returnMaxPerDay > s.prices.outstation.to)
    problems.push('outstation.returnMaxPerDay (a day of the driver travelling home) should not cost more than a driving day');

  problems.push(...checkDriverCosts(s, driverCosts));

  range('monthly.basic', s.monthly.basic);
  count('monthly.joiningFeePercent', s.monthly.joiningFeePercent, 100);
  price('monthly.premium', s.monthly.premium);
  count('monthly.premiumJoiningFeePercent', s.monthly.premiumJoiningFeePercent, 100);
  count('monthly.hoursPerDay', s.monthly.hoursPerDay, 24);
  price('monthly.extraHour', s.monthly.extraHour);
  count('monthly.daysOffPerMonth', s.monthly.daysOffPerMonth, 30);
  price('monthly.standInPerDay', s.monthly.standInPerDay);
  count('monthly.replacementDays', s.monthly.replacementDays, 30);
  if (s.monthly.replacementDays < 1) problems.push('monthly.replacementDays must be at least 1');

  price('lessons.basic', s.lessons.basic);
  price('lessons.advanced', s.lessons.advanced);
  count('lessons.basicDays', s.lessons.basicDays, 60);
  count('lessons.advancedDays', s.lessons.advancedDays, 60);
  count('lessons.hoursPerLesson', s.lessons.hoursPerLesson, 4);
  if (s.lessons.advancedDays <= s.lessons.basicDays)
    problems.push('lessons.advancedDays should be more days than lessons.basicDays');

  price('partners.monthlyCustomer', s.partners.monthlyCustomer);
  count('partners.commissionPercent', s.partners.commissionPercent, 30);
  if (s.partners.commissionPercent < 1) problems.push('partners.commissionPercent must be at least 1');
  price('partners.joiningDiscount', s.partners.joiningDiscount);
  if (s.partners.joiningDiscount >= Math.round((s.monthly.premium * s.monthly.premiumJoiningFeePercent) / 100) && s.monthly.premiumJoiningFeePercent > 0)
    problems.push('partners.joiningDiscount must be smaller than the Premium joining fee');

  if (problems.length) {
    throw new Error(
      `\n\nsite-settings.ts has ${problems.length === 1 ? 'a problem' : `${problems.length} problems`}:\n` +
        problems.map((p) => `  - ${p}`).join('\n') +
        '\n\nFix the line(s) in site-settings.ts and commit again. The live site has not changed.\n',
    );
  }
  return s;
}

/**
 * The optional profit guard (see checkSettings). Format, one price per part:
 *   outstation=1000-1100; outstationNear=700-800; fullDay=700-750; oneHour=200
 * A cost range checks both ends of a price range; a single cost checks the
 * lowest price. outstationNear checks each nearby tier (same-day drops pay
 * the driver for the trip, 8 Nov 2026). Unknown names and bad parts are
 * reported, never ignored.
 *
 * The repo is public and so are its build logs, so the messages never print a
 * cost — only which price is too low.
 */
export function checkDriverCosts(s: SiteSettings, driverCosts?: string): string[] {
  if (!driverCosts?.trim()) return [];
  const problems: string[] = [];
  const keep = 1 - s.outstation.guardProfitPercent / 100;
  const prices = s.prices as unknown as Record<string, number | Range>;
  const parts = driverCosts.split(/[;,\n]+/).map((p) => p.trim()).filter(Boolean);
  parts.forEach((part, i) => {
    const m = /^([a-zA-Z]+)\s*=\s*(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!m) {
      problems.push(`DRIVER_COSTS: part ${i + 1} cannot be read — write each part like outstation=1000-1100`);
      return;
    }
    const name = m[1] ?? '';
    const a = m[2] ?? '0';
    const b = m[3];
    const low = (price: number, cost: number) => price * keep < cost;
    const pct = `${s.outstation.guardProfitPercent}%`;
    // The nearby tiers (same-day drops): each must earn the margin on what a driver costs for the trip.
    if (name === 'outstationNear') {
      s.prices.outstationNear.forEach((t, j) => {
        if (low(t.from, Number(a)))
          problems.push(`prices.outstationNear[${j + 1}].from (${t.from}) earns less than ${pct} on what drivers cost (the DRIVER_COSTS secret) — raise it`);
        if (b !== undefined && low(t.to, Number(b)))
          problems.push(`prices.outstationNear[${j + 1}].to (${t.to}) earns less than ${pct} on what drivers cost (the DRIVER_COSTS secret) — raise it`);
      });
      return;
    }
    const sold = prices[name];
    if (sold === undefined || Array.isArray(sold)) {
      const names = Object.keys(prices).filter((k) => !Array.isArray(prices[k]));
      problems.push(`DRIVER_COSTS: part ${i + 1} names "${name}", which is not one of the prices (${names.join(', ')})`);
      return;
    }
    const at = typeof sold === 'number' ? { from: sold, to: sold } : sold;
    if (low(at.from, Number(a)))
      problems.push(`prices.${name}${typeof sold === 'number' ? '' : '.from'} (${at.from}) earns less than ${pct} on what drivers cost (the DRIVER_COSTS secret) — raise it`);
    if (b !== undefined && low(at.to, Number(b)))
      problems.push(`prices.${name}.to (${at.to}) earns less than ${pct} on what drivers cost (the DRIVER_COSTS secret) — raise it`);
  });
  return problems;
}

import { destinationTable } from '@/lib/outstation';
import { railLookupUrl, railRules, settings, tripRules } from '@/lib/settings';
import { site } from '@/lib/site';

/**
 * /app-config.json — prices, phone numbers and the notice bar for the
 * DriveBuddy mobile app (Nihal51/drivebuddy-mobile).
 *
 * Generated from site-settings.ts on every deploy, so a price changed on
 * GitHub reaches the website AND every installed app within minutes, with no
 * app update. The app checks every field (packages/shared/src/config.ts there)
 * and keeps its last good copy if this file is ever missing or malformed.
 *
 * Only public information — the same numbers every page already shows (the
 * minimum profit and driver costs are never published).
 * `schema` changes only if the shape changes in a way old apps cannot read;
 * new fields (like `outstation` and `destinations`) are added alongside.
 */
export const dynamic = 'force-static';

export function GET() {
  const { contact, notice, prices, monthly, google, alerts, app, outstation, payments } = settings;
  const body = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    contact: { phone: contact.phone, phoneAlt: contact.phoneAlt, whatsapp: contact.whatsapp, email: contact.email },
    notice: { show: notice.show, text: notice.text },
    prices: {
      oneHour: prices.oneHour,
      threeHours: prices.threeHours,
      /* 12 hours in the city (package local-12-hours). */
      twelveHours: prices.twelveHours,
      fullDay: { from: prices.fullDay.from, to: prices.fullDay.to },
      outstation: { from: prices.outstation.from, to: prices.outstation.to },
      /* Cheaper days for places closer by (one-way road km from the pickup city), nearest first. */
      outstationNear: prices.outstationNear.map((t) => ({ upToKm: t.upToKm, from: t.from, to: t.to })),
      nightFrom: prices.nightFrom,
      /* Added once to a local package when any of its time is between 12 AM and 5 AM (the robot's estimateOf). */
      nightExtra: prices.nightExtra,
      /* Each hour a local job runs over its package: the alerts robot bills it from the driver's taps. */
      localExtraHour: prices.localExtraHour,
    },
    monthly: {
      basic: { from: monthly.basic.from, to: monthly.basic.to },
      joiningFeePercent: monthly.joiningFeePercent,
      premium: monthly.premium,
      premiumJoiningFeePercent: monthly.premiumJoiningFeePercent,
      hoursPerDay: monthly.hoursPerDay,
      extraHour: monthly.extraHour,
      daysOffPerMonth: monthly.daysOffPerMonth,
      standInPerDay: monthly.standInPerDay,
      replacementDays: monthly.replacementDays,
    },
    /* The trip estimate (decided 8 Nov 2026 — the driver's TIME): rules, and
       for each destination its stations for the train lookup (no train times
       — those come from `trains.lookupUrl` for the date) and from each pickup
       city the km, the hours of driving, the average wait for his train and
       the average ride home (lib/outstation.ts destinationTable). The app
       redoes planTrip for the customer's start, then timePrice: from the
       start until he is home, each 24 hours at the day price for the distance
       (prices.outstationNear from nearFromKm, else prices.outstation up to
       dayTopFromKm — dayRateFor), the hours past the blocks extraHour each,
       never more than one more day; up to the first tier's upToKm he is home
       the same day: one price. Round trips: the days at the day price. The
       return* keys are for quotes from before 8 Nov 2026. */
    outstation: {
      nearFromKm: outstation.nearFromKm,
      dayTopFromKm: outstation.dayTopFromKm,
      hoursPerDay: outstation.hoursPerDay,
      /* One-way drops farther than prices.outstationNear[0].upToKm (24 Nov 2026, v4; lib/outstation.ts
         longOneWayPrice): price = max(minimum, toNearest(drive + nights × night + waitCharge, roundTo)),
         drive = first + perKm × clamp(km − firstKm, 0, fartherFromKm − firstKm) + perKmFarther × max(0, km − fartherFromKm),
         nights = the plan's calendar days − 1 (0 day and night), waitCharge (km > waitFromKm only) =
         min(waitMax, waitHour × ceil(max(0, W − waitFreeHours))), W = drop → boarding (the estimate: the route's
         usual wait). stopsFreeHours / stopsHour: the final bill's stops only. */
      oneWay: {
        firstKm: outstation.oneWay.firstKm,
        first: outstation.oneWay.first,
        perKm: outstation.oneWay.perKm,
        fartherFromKm: outstation.oneWay.fartherFromKm,
        perKmFarther: outstation.oneWay.perKmFarther,
        night: outstation.oneWay.night,
        waitFromKm: outstation.oneWay.waitFromKm,
        waitFreeHours: outstation.oneWay.waitFreeHours,
        waitHour: outstation.oneWay.waitHour,
        waitMax: outstation.oneWay.waitMax,
        stopsFreeHours: outstation.oneWay.stopsFreeHours,
        stopsHour: outstation.oneWay.stopsHour,
        minimum: outstation.oneWay.minimum,
        roundTo: outstation.oneWay.roundTo,
      },
      /* One-way timings (planTrip, roadTime): km / kmh of driving, a break of breakMinutes after each full
         breakEveryHours of driving; more than maxRoadHoursPerDay on the road (+ 1 h to finish that evening)
         and he rests the night, unless driven day and night. Round trips: averageKmh. */
      drive: {
        kmh: outstation.drive.kmh,
        breakEveryHours: outstation.drive.breakEveryHours,
        breakMinutes: outstation.drive.breakMinutes,
        maxRoadHoursPerDay: outstation.drive.maxRoadHoursPerDay,
      },
      /* A place not among `destinations` (any place in India, the list at site.url + /data/india-places.json):
         road km ≈ round(straight line from the pickup city × roadFactor) (lib/places.ts placeKm). */
      roadFactor: outstation.roadFactor,
      graceMinutes: outstation.graceMinutes,
      sameDayMaxHours: outstation.sameDayMaxHours,
      extraHour: outstation.extraHour,
      returnHour: outstation.returnHour,
      returnMaxPerDay: outstation.returnMaxPerDay,
      returnFullDayAfterHours: outstation.returnFullDayAfterHours,
      extraFullDayAfterHours: outstation.extraFullDayAfterHours,
      mealAllowance: outstation.mealAllowance,
      kmPerDay: outstation.kmPerDay,
      localWithinKm: outstation.localWithinKm,
      stationHours: outstation.stationHours,
      averageKmh: outstation.averageKmh,
    },
    destinations: destinationTable(tripRules),
    /* The live train lookup (lib/rail.ts): the alerts robot's address and
       the planning rules. The RailRadar key is never here — the robot has it. */
    trains: {
      lookupUrl: railLookupUrl,
      transferBufferMinutes: railRules.transferBufferMinutes,
      maxTransferHours: railRules.maxTransferHours,
      directWithinHours: railRules.directWithinHours,
      maxWaitHours: railRules.maxWaitHours,
      maxOptions: railRules.maxOptions,
      /* The train check at the drop (the robot, 24 Nov 2026): he can board this long after the drop. */
      toStationMinutes: settings.trains.toStationMinutes,
    },
    /* Cash a driver may hold before he gets no new jobs: the alerts robot
       enforces it, the Driver app's Earnings screen warns him. */
    payments: { cashLimit: payments.cashLimit },
    google: { profile: google.profile, writeReview: google.writeReview },
    alerts: { pingUrl: alerts.pingUrl },
    /* places: every place in India for the place box (lib/places.ts; GeoNames CC BY 4.0, datameet CC0). */
    site: { url: site.url, privacy: `${site.url}/privacy/`, terms: `${site.url}/terms/`, places: `${site.url}/data/india-places.json` },
    app: { minVersion: app.minVersion, playStoreUrl: app.playStoreUrl, appStoreUrl: app.appStoreUrl },
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

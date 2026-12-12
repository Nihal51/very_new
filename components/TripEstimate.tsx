import { useId, useState, type ReactNode } from 'react';

import { CalendarIcon } from '@/components/icons';
import type { ReturnTrains } from '@/components/useReturnTrains';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { dayRateFor } from '@/lib/outstation';
import { seatsLink, type ReturnOption } from '@/lib/rail';
import { priceText, rupeeRange, rupees, settings, tripRules } from '@/lib/settings';
import {
  baseCityOf,
  estimateLines,
  estimateNote,
  hmText,
  kmText,
  notIncluded,
  startText,
  tripDays,
  tripTimeline,
  whenText,
  type TripView,
} from '@/lib/trip';

/** Where anyone can check a train or book a ticket themselves. */
const NTES = 'https://enquiry.indianrail.gov.in/mntes/';
const IRCTC = 'https://www.irctc.co.in/nget/train-search';

/**
 * The live estimate under the destination picker on the booking form, for
 * outstation trips and one-way drops. The figures come from lib/outstation.ts
 * and site-settings.ts; the team confirms the exact price on the call.
 */
export function TripEstimate({
  view,
  city,
  elsewhere,
  onUseLocal,
  rail,
  dateField,
  className,
}: {
  view: TripView;
  city: string;
  /** "Somewhere else" was picked. */
  elsewhere: boolean;
  /** Switches the form to the Local Full Day package. */
  onUseLocal: () => void;
  /** The train lookup for a one-way drop (useReturnTrains); `view` already has the chosen train applied. */
  rail?: ReturnTrains;
  /** The name of the form's date & time field: the train box opens it when no date is picked yet. */
  dateField?: string;
  className?: string;
}) {
  const oneWay = view.kind === 'one-way';
  // The card shows the price first; the breakdown and the rules open on "See full details" (a short page to book).
  const [more, setMore] = useState(false);
  const moreId = useId();
  const dayRate = `${priceText.outstationSpan} a day, by distance`;
  // This trip's day price (nearer places cost less a day).
  const dayText = (({ from, to }) => rupeeRange(from, to))(dayRateFor(tripRules, view.plan?.km || view.km));

  let body: ReactNode;
  let details: ReactNode = null;
  if (!city) {
    body = <p className="text-fg-muted">Choose your city above to see the estimate.</p>;
  } else if (elsewhere || !baseCityOf(city)) {
    // A place not in the list, or a pickup at "Other place in Chhattisgarh": the team prices it on the call.
    body = (
      <p className="text-fg-muted">
        We work out the distance and call you with the price:{' '}
        {oneWay ? (
          <>
            up to {priceText.sameDayKm} {priceText.sameDayDrop} for the trip; farther, {priceText.timeRule}
          </>
        ) : (
          dayRate
        )}
        .
      </p>
    );
  } else if (!view.dest) {
    body = <p className="text-fg-muted">Choose where you are going to see the estimate.</p>;
  } else if (view.sameCity) {
    body = (
      <p className="text-fg-muted">
        That is your pickup city. For driving around {city}, a local package is the right one.{' '}
        <LocalButton onClick={onUseLocal} />
      </p>
    );
  } else if (view.est && view.plan) {
    const lines = estimateLines(view);
    const timeline = tripTimeline(view, city);
    body = (
      <>
        <p className="text-fg-subtle text-xs font-semibold tracking-wide uppercase">Estimated price</p>
        <p className="tabular font-display mt-1 text-2xl font-bold">{rupeeRange(view.est.from, view.est.to)}</p>
        <p className="text-fg-muted mt-1">
          {city} → {view.dest.name} · about {kmText(view.km)}
          {view.place ? ' by road (estimated from the map — the team confirms)' : ''} one way ·{' '}
          {view.est.time ? `the driver is away about ${view.est.time.hours} h` : tripDays(view)}
        </p>
        {baseCityOf(city) !== city && (
          <p className="text-fg-muted mt-1">
            Your driver comes from {baseCityOf(city)}: his travel to {city} is added on the call.
          </p>
        )}
        {view.plan.local && (
          <p className="bg-bg-subtle mt-3 rounded-lg p-3">
            {view.dest.name} is only about {kmText(view.km)} away. If the driver stays with you and comes back in
            your car, a local package can cost less: {priceText.threeHours} for 3 hours, or {priceText.fullDay} for a
            full day of 8 hours. <LocalButton onClick={onUseLocal} />
          </p>
        )}
      </>
    );
    details = (
      <>
        <ul className="border-border mt-3 flex flex-col gap-1.5 border-t pt-3">
          {lines.map((l) => (
            <li key={l.label} className="flex justify-between gap-4">
              <span className="text-fg-muted">{l.label}</span>
              <span className="tabular font-semibold whitespace-nowrap">{l.amount}</span>
            </li>
          ))}
        </ul>
        {estimateNote(view) && <p className="text-fg-muted mt-2 text-[0.8125rem]">{estimateNote(view)}</p>}
        {rail && rail.status !== 'off' && <TrainsHome rail={rail} view={view} city={baseCityOf(city) ?? city} dateField={dateField} />}
        <div className="border-border mt-3 border-t pt-3">
          <p className="text-fg-subtle text-xs font-semibold tracking-wide uppercase">Not in this price</p>
          <ul className="text-fg-muted mt-1 list-disc pl-5 text-[0.8125rem]">
            {notIncluded(view).map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
        {timeline.length > 0 && (
          <div className="border-border mt-3 border-t pt-3">
            <p className="text-fg-subtle text-xs font-semibold tracking-wide uppercase">
              The driver’s trip{view.startKnown ? '' : `, leaving at ${startText(view)}`}
            </p>
            <dl className="mt-2 grid gap-1 text-[0.8125rem]">
              {timeline.map((r) => (
                <div key={r.label} className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <dt className="text-fg-muted">{r.label}</dt>
                  <dd className="tabular ml-auto text-right font-medium">{r.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className={cn('border-border bg-bg rounded-xl border p-4 text-sm', className)}
      aria-live="polite"
      aria-atomic="true"
    >
      {body}
      <button
        type="button"
        aria-expanded={more}
        aria-controls={moreId}
        onClick={() => setMore((o) => !o)}
        className="text-accent-text mt-3 font-semibold underline underline-offset-4"
      >
        {more ? 'Hide details' : 'See full details'}
      </button>
      <div id={moreId} hidden={!more}>
      {details}
      <div className="bg-bg-subtle text-fg-muted mt-3 rounded-lg p-3 text-[0.8125rem] leading-relaxed">
        <p className="text-fg font-semibold">How the time is counted, in simple words</p>
        {oneWay ? (
          <ul className="mt-1 list-disc pl-5">
            <li>
              Up to {priceText.sameDayKm} he is home the same day: one price for the trip ({priceText.sameDayDrop}, by
              distance).
            </li>
            <li>
              Farther: the drive is {priceText.oneWayFirst} for the first {priceText.oneWayFirstKm}, then{' '}
              {priceText.oneWayPerKm} a km ({priceText.oneWayPerKmFarther} after {priceText.oneWayFartherKm}). He drives about{' '}
              {settings.outstation.drive.kmh} km an hour with a {settings.outstation.drive.breakMinutes}-minute break
              every {settings.outstation.drive.breakEveryHours} hours, and rests the night after about{' '}
              {settings.outstation.drive.maxRoadHoursPerDay} hours on the road — unless you want it driven day and night.
            </li>
            <li>
              Each night he stops on the road: {priceText.oneWayNight}. Past {priceText.oneWayWaitKm}, his wait for the
              train home: the first {priceText.oneWayWaitFree} free, then {priceText.oneWayWaitHour} an hour, at most{' '}
              {priceText.oneWayWaitMax}. The train ride itself is never charged. The total is rounded to the nearest{' '}
              {rupees(settings.outstation.oneWay.roundTo)}, at least {priceText.oneWayMinimum}.
            </li>
            <li>
              When he drops the car we send you the trains home — you book his ticket. The final bill counts his real
              wait, until he boards, and stops you ask for on the way: past the planned drive and{' '}
              {settings.outstation.oneWay.stopsFreeHours} h more, {rupees(settings.outstation.oneWay.stopsHour)} an hour.
            </li>
            <li>
              Until you pick the date, the wait and the ride home are the route’s average from the timetables; with the
              date and the train, yours. The final bill uses the real times: a late train adds hours, an early one
              saves them.
            </li>
          </ul>
        ) : (
          <ul className="mt-1 list-disc pl-5">
            <li>
              Your days are counted from the time the driver starts: each 24 hours is one day (
              {dayText}, up to {priceText.outstationHours} of driving). The day price depends on how far the place is:{' '}
              {priceText.outstationByDistance}.
            </li>
            <li>
              If he is back later than that time on the last day, each extra hour is{' '}
              {rupees(tripRules.extraHour)}. For example: he starts on 1 Oct at 7 AM and is back on 3 Oct at 10 AM —
              that is 2 days + 3 hours × {rupees(tripRules.extraHour)}.
            </li>
          </ul>
        )}
      </div>
      </div>
      <p className="text-fg-subtle mt-3 text-xs leading-relaxed">
        An estimate
        {oneWay && !view.startKnown ? ` for a driver leaving at ${startText(view)} — pick the date & time for yours` : ''}
        , and it may change: we confirm the exact price on the call, before the driver leaves. Fuel, tolls and parking
        are extra. Please give the driver his meals, or {rupees(settings.outstation.mealAllowance)} a day.
      </p>
    </div>
  );
}

function LocalButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-accent-text font-semibold underline underline-offset-4"
    >
      Switch to Local Full Day
    </button>
  );
}

/* --------------------------------------------------------- trains home -- */

const linkCls = 'text-accent-text font-semibold underline underline-offset-4';

function CheckLinks() {
  return (
    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
      <a href={NTES} target="_blank" rel="noopener noreferrer" className={linkCls}>
        Check trains on NTES (Indian Railways)
      </a>
      <a href={IRCTC} target="_blank" rel="noopener noreferrer" className={linkCls}>
        Book his ticket on IRCTC
      </a>
    </p>
  );
}

/** Scrolls to the form's date & time field, focuses it and opens its picker where the browser can. */
function openDateField(name: string) {
  const el = document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.focus({ preventScroll: true });
  try {
    el.showPicker?.();
  } catch {
    // Older browsers, or not allowed here: the field is focused, a tap opens it.
  }
}

/** "Direct" or "Change at Nagpur", and the trains: "12345 Some Express". */
function routeTitle(o: ReturnOption) {
  return o.legs.map((l) => `${l.train.number} ${l.train.name}`).join(' + ');
}

/**
 * The driver's train home for the drop: what the lookup found for that date
 * (scheduled times, or live ones when there are any — never one passed off as
 * the other), the routes to choose from, and plain warnings when it could not
 * check. Nothing here claims a seat or a ticket.
 */
function TrainsHome({
  rail,
  view,
  city,
  dateField,
}: {
  rail: ReturnTrains;
  view: TripView;
  city: string;
  dateField?: string;
}) {
  const lookup = rail.lookup;
  let body: ReactNode;
  if (rail.status === 'need-date') {
    // On a phone the date field is far above: a button here takes them to it and opens the picker.
    body = (
      <>
        <p className="text-fg-muted">
          The trains depend on the day. Pick the date and time he leaves to see the real trains home for that day.
          Until then the price uses the typical time home.
        </p>
        {dateField && (
          <Button variant="outline" size="sm" className="mt-3" onClick={() => openDateField(dateField)}>
            <CalendarIcon className="size-4" aria-hidden />
            Pick the date to see the trains
          </Button>
        )}
      </>
    );
  } else if (rail.status === 'not-set-up') {
    body = (
      <>
        <p className="text-fg-muted">
          The live train check is not switched on yet, so the price uses the typical time home — not a particular
          train. We confirm his train on the call.
        </p>
        <CheckLinks />
      </>
    );
  } else if (rail.status === 'loading') {
    body = (
      <p className="text-fg-muted flex items-center gap-2">
        <Spinner className="size-4" />{' '}
        {rail.retrying
          ? 'The train service is busy — trying again in a few seconds…'
          : 'Checking the trains home for that day…'}
      </p>
    );
  } else if (rail.status === 'error' || rail.status === 'none') {
    body = (
      <>
        <p className="bg-error-subtle text-fg rounded-lg p-2">
          {rail.status === 'none'
            ? `No train home found for that day, direct${view.dest?.rail?.hubs?.length ? ' or with one change' : ''}. `
            : (lookup?.problems ?? []).some((p) => p.error === 'busy' || p.error === 'rate-limited')
              ? 'The train check is too busy right now, so the trains were not checked. Try another time in a minute. '
              : 'We could not check the trains just now. '}
          The price uses the typical time home, which may be different — please check before you travel, and we
          confirm on the call.
        </p>
        <CheckLinks />
      </>
    );
  } else {
    const selected = rail.selected;
    const dropped = (lookup?.problems ?? []).reduce((n, p) => n + (p.dropped?.length ?? 0), 0);
    const failed = (lookup?.problems ?? []).filter((p) => p.error).length;
    body = (
      <>
        <fieldset>
          <legend className="sr-only">Choose the driver’s train home</legend>
          <p className="text-fg-muted mb-2 text-xs">
            Tickets can sell out — check seats before you book. If there’s no seat, he takes the next train; the final
            bill counts his real time.
          </p>
          <ul className="flex flex-col gap-2">
            {rail.options.map((o, i) => {
              const on = selected?.id === o.id;
              return (
                <li key={o.id}>
                  <label
                    className={cn(
                      'flex cursor-pointer gap-3 rounded-lg border p-2.5',
                      on ? 'border-accent bg-accent-subtle/40' : 'border-border',
                    )}
                  >
                    <input
                      type="radio"
                      name="train-home"
                      className="mt-1 size-4 shrink-0"
                      checked={on}
                      onChange={() => rail.select(o.id)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {i === 0 ? 'Recommended: ' : ''}
                        {routeTitle(o)}
                      </span>
                      {o.legs.map((l, j) => (
                        <span key={`${l.train.number}-${j}`} className="text-fg-muted block text-[0.8125rem]">
                          {l.from.name} {whenText(l.depart)} → {l.to.name} {whenText(l.arrive)}
                          {l.delayMinutes !== undefined ? ` · live: ${l.delayMinutes} min late` : ''}
                          {seatsLink(l.train.number) && (
                            <>
                              {' · '}
                              <a
                                href={seatsLink(l.train.number)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-accent-text font-semibold underline underline-offset-2"
                              >
                                Check seats ↗
                              </a>
                            </>
                          )}
                        </span>
                      ))}
                      <span className="text-fg-muted block text-[0.8125rem]">
                        {o.transfer
                          ? `Change at ${o.transfer.station.name}: waits ${hmText(o.transfer.minutes)} there for the next train · `
                          : 'Direct · '}
                        waits {hmText(o.waitMinutes)} after the drop · home {o.scheduled ? 'about ' : ''}
                        {whenText(o.expectedArrive)} · {hmText(o.totalMinutes)} in all, every wait counted
                      </span>
                      <span className="text-fg-subtle block text-xs">
                        {i === 0
                          ? 'Gets him home soonest after the drop.'
                          : o.transfer
                            ? 'Another way home with a change of train.'
                            : 'Another direct train.'}
                      </span>
                      {o.warnings.map((w) => (
                        <span key={w} className="text-error block text-xs">
                          {w}
                        </span>
                      ))}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
        <p className="text-fg-subtle mt-2 text-xs">
          {lookup?.live ? 'Includes live running status' : 'Scheduled timetable times, not live'} · from RailRadar
          {lookup?.checkedAt ? `, checked ${whenText(lookup.checkedAt)}` : ''}. Seats and tickets are not checked —
          you book his ticket. Trains can run late or be changed.
          {dropped ? ` ${dropped} train${dropped === 1 ? ' was' : 's were'} left out because the timetable data did not add up.` : ''}
          {failed ? ' Some searches could not be checked.' : ''}
        </p>
        <CheckLinks />
      </>
    );
  }
  return (
    <div className="border-border mt-3 border-t pt-3">
      <p className="text-fg-subtle text-xs font-semibold tracking-wide uppercase">
        The driver’s train home to {city}
      </p>
      <div className="mt-2 text-[0.8125rem]">{body}</div>
    </div>
  );
}

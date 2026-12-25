'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ElementType, type ReactNode } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button, ButtonAnchor } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Row, rowStyles } from '@/components/ui/Row';
import { ArrowLeftIcon, ChevronDownIcon, PhoneIcon, WhatsappIcon } from '@/components/icons';
import { PickupLocation } from '@/components/PickupLocation';
import { PlacePicker, findPlaceByLabel } from '@/components/PlacePicker';
import { TripEstimate } from '@/components/TripEstimate';
import { useReturnTrains } from '@/components/useReturnTrains';
import { currentUser, loadProfile, mightBeSignedIn } from '@/lib/auth';
import { areasOf, bookingCities, bookingText, cityLabel } from '@/lib/booking-text';
import { NONSTOP_NOTE, isTripPackage } from '@/lib/bookings';
import { cn } from '@/lib/cn';
import { bookingPackages, cities } from '@/lib/content';
import { estimateOf } from '@/lib/estimate';
import { submitDoc } from '@/lib/firebase';
import { mapsLink, nearestCity, type PickupGeo } from '@/lib/geo';
import { OTHER_PLACE } from '@/lib/local-seo';
import { findDestination } from '@/lib/outstation';
import { placeLabel, type Place } from '@/lib/places';
import { awayNote, waitNote } from '@/lib/rail';
import { rupeeRange, rupees, settings } from '@/lib/settings';
import { formatPhone, site, telHref, waHref } from '@/lib/site';
import { ELSEWHERE, PLACE, tripFor, tripRecord, tripSummary, whenText, type TripView } from '@/lib/trip';
import { firstErrorField, isClean, normalisePhone } from '@/lib/validate';
import { dayWords, istDay, istStamp, openTimes, shortDay, timeWords, type Lang } from '@/lib/when';

type Values = {
  /** The package as saved (firestore.rules), '' until one is tapped. */
  pkg: string;
  /** Monthly: '1' = the plan is chosen on the call (saved as Basic, with a note). */
  ask: string;
  /** Outside the city: a destination id, PLACE (from the list of all India), ELSEWHERE, or ''. */
  dest: string;
  destOther: string;
  days: string;
  /** '1' = drive day and night (only from the One-Way Drop page's link). */
  nonstop: string;
  /** '' | 'now' | 'today' | 'tomorrow' | 'date' — and then the date and the time. */
  day: string;
  date: string;
  time: string;
  city: string;
  pickup: string;
  phone: string;
  name: string;
  notes: string;
};
type Errors = Partial<Record<keyof Values, string>>;
type Status = 'idle' | 'submitting' | 'success' | 'error';
type Text = (typeof bookingText)['en'];

const EMPTY: Values = {
  pkg: '', ask: '', dest: '', destOther: '', days: '', nonstop: '',
  day: '', date: '', time: '', city: '', pickup: '', phone: '', name: '', notes: '',
};

/** One question a screen, in this order; what each one must have before the next. */
const FIELDS = {
  what: ['pkg'],
  dest: ['city', 'dest'],
  days: ['days'],
  day: ['day', 'date'],
  time: ['time'],
  place: ['city', 'pickup'],
  you: ['phone', 'name', 'notes'],
} as const satisfies Record<string, readonly (keyof Values)[]>;
type Step = keyof typeof FIELDS;

const TILES = ['1-hour-300', '3-hours-600', 'local-full-day', 'local-12-hours', 'outside', 'monthly'];
const isMonthly = (pkg: string) => pkg.startsWith('monthly-');
const tileOf = (pkg: string) => (isTripPackage(pkg) ? 'outside' : isMonthly(pkg) ? 'monthly' : pkg);
const stepsOf = (v: Values): Step[] => [
  'what',
  ...(isTripPackage(v.pkg) ? (['dest', 'days'] as const) : []),
  'day',
  ...(v.day === 'now' || isMonthly(v.pkg) ? [] : (['time'] as const)),
  'place',
  'you',
];
/** Night is a time, not a package: links to it (older ones) start at the hours. */
const known = (pkg: string) => (pkg !== 'night-driver' && bookingPackages.some((p) => p.value === pkg) ? pkg : '');

/** Saving longer than this: say so, and offer WhatsApp and a call (the save goes on). */
const SLOW_MS = 12_000;

/** The date chosen, "2026-12-27", or ''. */
const dateOf = (v: Values, now: number) =>
  v.day === 'today' ? istDay(now) : v.day === 'tomorrow' ? istDay(now, 1) : v.day === 'date' ? v.date : '';

/**
 * `preferredTime` as saved: '' = as soon as possible. A monthly driver has a
 * start day only; it is saved at 9 AM (a day without a time reads as "as soon
 * as possible" to the alerts robot), and the notes say so.
 */
function whenOf(v: Values, now: number): string {
  const date = dateOf(v, now);
  if (!date) return '';
  if (isMonthly(v.pkg)) return `${date}T09:00`;
  return v.time ? `${date}T${v.time}` : '';
}

/** "Tomorrow, Sunday 27 December, 9:00 AM" — read back to the customer; `short`: "Sun 27 Dec, 9:00 AM". */
function whenWords(v: Values, t: Text, lang: Lang, now: number, short = false): string {
  if (v.day === 'now') return t.whenChoices.now!;
  const date = dateOf(v, now);
  if (!date) return '';
  const day = short ? shortDay(date, lang) : dayWords(date, lang, now);
  return v.time && !isMonthly(v.pkg) ? `${day}, ${timeWords(v.time, lang)}` : day;
}

/** The rules need 6 letters: "Mowa" is saved as "Mowa Raipur"; a shared location alone says so. */
function pickupOf(v: Values, geo: PickupGeo | null): string {
  const typed = v.pickup.trim();
  const city = v.city === OTHER_PLACE ? site.region : v.city;
  if (!typed) return geo ? `Location on the map, ${city}` : '';
  return typed.length < 6 ? `${typed} ${city}` : typed;
}

function validateField(key: keyof Values, v: Values, geo: PickupGeo | null, t: Text, now: number): string | undefined {
  const e = t.errors;
  switch (key) {
    case 'pkg':
      return v.pkg ? undefined : e.pkg;
    case 'dest':
      if (!v.dest || (v.dest === ELSEWHERE && v.destOther.trim().length < 2)) return e.dest;
      return findDestination(v.dest)?.name === v.city ? e.sameCity : undefined;
    case 'city':
      return v.city ? undefined : e.city;
    case 'days':
      return v.pkg === 'outstation' && !v.days ? e.days : undefined;
    case 'day':
      return v.day ? undefined : e.when;
    case 'date':
      return v.day !== 'date' ? undefined : !v.date ? e.date : v.date < istDay(now) ? e.past : undefined;
    case 'time':
      return !v.time ? e.time : whenOf(v, now) < istStamp(now) ? e.past : undefined;
    case 'pickup':
      if (geo && v.city !== OTHER_PLACE && !v.pickup.trim()) return undefined;
      return v.pickup.trim().length < 3 || v.pickup.trim().length > 280 ? e.pickup : undefined;
    case 'phone': {
      const digits = normalisePhone(v.phone);
      return digits.length !== 10 ? e.phone(digits.length) : /^[6-9]/.test(digits) ? undefined : e.phoneWrong;
    }
    case 'name':
      return v.name.trim().length < 2 || v.name.trim().length > 60 ? e.name : undefined;
    case 'notes':
      return v.notes.trim().length > 400 ? e.notes : undefined;
    default:
      return undefined;
  }
}

/**
 * "Train home in the estimate: 12345 Some Express, Fri, 31 Oct, 11:40 pm
 * (timetable; not booked; he waits 3 h in all; he is away 35 h in all)." —
 * the hours away are what the price is for (the driver's time, start → home).
 */
function trainNote(view: TripView | null): string {
  const o = view?.ret;
  if (!o) return '';
  const legs = o.legs.map((l) => `${l.train.number} ${l.train.name} ${whenText(l.depart)}`).join(', then ');
  const away = view?.plan?.homeAt !== undefined ? `; ${awayNote(view.plan.homeAt)}` : '';
  return `Train home in the estimate: ${legs} (${o.scheduled ? 'timetable' : 'live'}; not booked; ${waitNote(o)}${away}).`;
}

/** What the team reads first in the notes, then the customer's own words. */
function notesOf(v: Values, train: string): string {
  return [
    v.nonstop && v.pkg === 'one-way-drop' ? NONSTOP_NOTE : '',
    isMonthly(v.pkg) && v.ask ? 'Plan not decided: tell him both on the call.' : '',
    isMonthly(v.pkg) && v.day !== 'now' ? 'Start day only, no time given.' : '',
    train,
    v.notes.trim(),
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 500);
}

/** The first question still open; the last screen when there is none. */
const openStep = (v: Values, geo: PickupGeo | null, t: Text, now: number): Step =>
  stepsOf(v).find((x) => FIELDS[x].some((k) => validateField(k, v, geo, t, now))) ?? 'you';

/** The four cities as buttons; "Other" opens the list of towns. */
function CityChoice({ value, lang, text: t, error, onPick }: { value: string; lang: Lang; text: Text; error?: string; onPick: (city: string) => void }) {
  const [other, setOther] = useState(false);
  const inList = cities.some((c) => c.name === value);
  const chip = (on: boolean) => cn(rowStyles(on), 'min-h-12! w-auto! px-4! text-base!');
  return (
    <div data-field="city">
      <div role="group" aria-label={t.city} className="flex flex-wrap gap-2">
        {cities.map((c) => (
          <button
            key={c.name}
            type="button"
            aria-pressed={value === c.name}
            className={chip(value === c.name)}
            onClick={() => {
              setOther(false);
              onPick(c.name);
            }}
          >
            {cityLabel(c.name, lang)}
          </button>
        ))}
        {!(other || (value && !inList)) && (
          <button type="button" className={chip(false)} onClick={() => setOther(true)}>
            {t.otherCity}
          </button>
        )}
      </div>
      {(other || (value && !inList)) && (
        <select name="city" aria-label={t.chooseTown} value={inList ? '' : value} onChange={(e) => onPick(e.target.value)} className={cn(rowStyles(Boolean(value) && !inList), selectEdge, 'mt-2')}>
          <option value="">{t.chooseTown}</option>
          {bookingCities.slice(cities.length).map((c) => (
            <option key={c} value={c}>
              {cityLabel(c, lang)}
            </option>
          ))}
        </select>
      )}
      <Problem>{error}</Problem>
    </div>
  );
}

/** Keeps a list's arrow off the edge. */
const selectEdge = 'border-r-16 border-r-transparent';

const Problem = ({ children }: { children?: ReactNode }) =>
  children ? (
    <p role="alert" className="text-error mt-2 font-semibold">
      {children}
    </p>
  ) : null;

/**
 * The booking form: one question on a screen, and a tap goes on to the next.
 * The black band asks and keeps what was chosen with its price; the white part
 * answers. The phone's Back button goes back one question. The request is saved
 * first; WhatsApp is only a copy.
 *
 * `page` (the booking pages): the form fills the phone's screen with Call and
 * WhatsApp at the bottom, and the choices are kept in the address so the हिंदी /
 * English link does not lose them. The name, the number and the pickup never
 * go into it.
 */
export function BookingForm({
  id = 'booking-form',
  className,
  headingLevel = 'h2',
  title,
  lang = 'en',
  city = '',
  pkg = '',
  page = false,
}: {
  id?: string;
  className?: string;
  headingLevel?: 'h1' | 'h2' | 'h3';
  title: string;
  lang?: Lang;
  /** The city and package this page is about; a link's ?city= and ?pkg= win. */
  city?: string;
  pkg?: string;
  page?: boolean;
}) {
  const Heading = headingLevel as ElementType;
  const t = bookingText[lang];

  const [values, setValues] = useState<Values>({ ...EMPTY, city, pkg: known(pkg), ...(isMonthly(pkg) && { ask: '1' }) });
  const [place, setPlace] = useState<Place | null>(null); // dest === PLACE
  const [geo, setGeo] = useState<PickupGeo | null>(null);
  /** The question on the screen; null = the first one still open. */
  const [at, setAt] = useState<Step | null>(null);
  /** 0 until the page runs in the browser: the built page must not show the day it was built. */
  const [now, setNow] = useState(0);
  /** A date or a time that is not in the list is typed. */
  const [typing, setTyping] = useState(false);
  /** After "Next" with something missing; the number already when he leaves it half done. */
  const [tried, setTried] = useState(false);
  const [phoneLeft, setPhoneLeft] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [slow, setSlow] = useState(false);
  /** What was sent, for the confirmation: the form itself is emptied. */
  const [sent, setSent] = useState<{ v: Values; service: string; price: string; when: string; pickup: string; message: string } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const troubleRef = useRef<HTMLDivElement>(null);
  const cityPicked = useRef(false);
  /** Set by a tap that changes the question: then the screen starts at its top. */
  const moved = useRef(false);
  /** For the location, which answers seconds later. */
  const latest = useRef(values);
  latest.current = values;

  /* Logged-in customers: fill in name and number, and tie the booking to their
     account so it shows under My account. The auth SDK is only fetched when this
     browser has logged in before — first-time visitors download none of it. */
  const [account, setAccount] = useState<{ uid: string; name: string } | null>(null);
  useEffect(() => {
    if (!mightBeSignedIn()) return;
    let alive = true;
    (async () => {
      const user = await currentUser().catch(() => null);
      if (!user || !alive) return;
      const profile = await loadProfile(user.uid).catch(() => null);
      if (!alive) return;
      setAccount({ uid: user.uid, name: profile?.name || user.displayName || '' });
      if (profile) setValues((v) => ({ ...v, name: v.name || profile.name, phone: v.phone || profile.phone }));
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* Links open the form with the choice made: /book/?pkg=one-way-drop&city=Raipur&to=nagpur&days=2&nonstop=1&when=2026-12-31T07:00
     (a place from the list of all India: to=place&place=Prayagraj, Uttar Pradesh), &plan=ask, &note=… for the notes. Unknown values are ignored.
     Before the first paint, so a tap on the home page never shows its question again. */
  useLayoutEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const get = (key: string) => q.get(key) ?? '';
    const when = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(get('when'));
    const linkCity = bookingCities.includes(get('city'));
    if (linkCity) cityPicked.current = true;
    const note = get('note').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200);
    const patch: Partial<Values> = {
      ...(known(get('pkg')) && { pkg: get('pkg') }),
      ...(linkCity && { city: get('city') }),
      ...((get('to') === ELSEWHERE || findDestination(get('to'))) && { dest: get('to') }),
      ...(/^[1-9]\d?$/.test(get('days')) && { days: get('days') }),
      ...(get('nonstop') === '1' && { nonstop: '1' }),
      ...(get('plan') === 'ask' && { ask: '1' }),
      ...(get('when') === 'now' && { day: 'now' }),
      ...(when && when[0] >= istStamp(Date.now()) && { day: 'date', date: when[1], time: when[2] }),
      ...(note && { notes: note }),
    };
    setNow(Date.now());
    if (Object.keys(patch).length) setValues((v) => ({ ...v, ...patch }));
    const label = get('place').trim().slice(0, 60);
    if (get('to') === PLACE && label)
      void findPlaceByLabel(label).then((p) => {
        if (!p) return;
        setPlace(p);
        setValues((v) => ({ ...v, dest: PLACE }));
      });
  }, []);

  const steps = stepsOf(values);
  const open = openStep(values, geo, t, now);
  const step = at && steps.includes(at) && steps.indexOf(at) <= steps.indexOf(open) ? at : open;

  // The question is in the history entry (Back), and on the booking pages the choices are in the address (never the name, number or pickup).
  useEffect(() => {
    if (!now) return; // the link has not been read yet
    let url: string | undefined;
    if (page) {
      const q = new URLSearchParams(window.location.search);
      const keep = (key: string, value: string) => (value ? q.set(key, value) : q.delete(key));
      const trip = isTripPackage(values.pkg);
      keep('pkg', values.pkg);
      keep('plan', isMonthly(values.pkg) && values.ask ? 'ask' : '');
      keep('city', values.city);
      keep('when', values.day === 'now' ? 'now' : whenOf(values, now));
      keep('to', trip ? values.dest : '');
      keep('place', trip && values.dest === PLACE && place ? placeLabel(place) : '');
      keep('days', trip ? values.days : '');
      keep('nonstop', trip ? values.nonstop : '');
      const search = q.toString();
      url = `${window.location.pathname}${search && `?${search}`}`;
    }
    window.history.replaceState({ dbStep: step, dbDepth: window.history.state?.dbDepth ?? 0 }, '', url);
  }, [page, values, place, step, now]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (!e.state?.dbStep) return;
      moved.current = true;
      setTried(false);
      setTyping(false);
      setStatus((x) => (x === 'success' ? 'idle' : x));
      setAt(e.state.dbStep);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // A new question: start at its top, and tell screen readers. The number box opens the keyboard at once.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const box = step === 'you' && !latest.current.phone ? formRef.current?.querySelector<HTMLElement>('[name="phone"]') : null;
    (box ?? questionRef.current)?.focus({ preventScroll: true });
    const top = rootRef.current?.getBoundingClientRect().top ?? 0;
    if (page || top < 0 || top > window.innerHeight / 3) rootRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [step, page]);

  // Move focus to the confirmation so screen reader and keyboard users land on it.
  useEffect(() => {
    if (status !== 'success') return;
    successRef.current?.focus({ preventScroll: true });
    rootRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [status]);

  useEffect(() => {
    if (status === 'error' || slow) troubleRef.current?.scrollIntoView({ block: 'center' });
  }, [status, slow]);

  const when = whenOf(values, now);
  const tile = tileOf(values.pkg);
  const baseTrip = useMemo(
    () =>
      isTripPackage(values.pkg)
        ? tripFor(values.pkg, values.city, values.dest, Number(values.days) || 0, when, Boolean(values.nonstop), place ?? undefined)
        : null,
    [values.pkg, values.city, values.dest, values.days, values.nonstop, when, place],
  );
  // The real trains home for the drop date (one-way drops); `trip` has the chosen one applied.
  const rail = useReturnTrains(baseTrip, values.city);
  const trip = rail.view;
  const tripRec = trip && values.dest ? tripRecord(trip, values.destOther) : null;
  const tripPrice = (r: { estFrom: number; estTo: number } | null) => (r && r.estFrom > 0 ? t.about(rupeeRange(r.estFrom, r.estTo)) : '');
  /** The same price the office and the robot work out, with the night charge once the time is known. */
  const est = estimateOf({ package: values.pkg, preferredTime: values.day === 'now' ? istStamp(now) : when }, settings.prices);

  /** What it costs, as shown on the screen and in the confirmation; '' = told on the call. */
  const price = trip
    ? tripPrice(tripRec)
    : est.nightExtra
      ? rupees(est.amount)
      : isMonthly(values.pkg) && !values.ask
        ? t.plans[values.pkg]![1]
        : (t.tiles[tile]?.[1] ?? '');
  const nightSum = est.nightExtra ? t.nightSum(rupees(est.amount - est.nightExtra), rupees(est.nightExtra)) : '';
  const service = trip ? (trip.kind === 'round' ? t.roundTrip : t.oneWay) : (t.tiles[tile]?.[0] ?? '');
  const where = [values.pickup.trim() || (geo ? t.located : ''), cityLabel(values.city, lang)].filter(Boolean).join(', ');
  const destName = findDestination(values.dest)?.[lang === 'hi' ? 'nameHi' : 'name'] ?? tripRec?.to ?? '';
  const whenShort = whenWords(values, t, lang, now, true);
  const passed = (x: Step) => steps.indexOf(step) > steps.indexOf(x);

  /** Something typed or changed on this screen: stay on it; a red line goes until the next try. */
  const update = (patch: Partial<Values>) => {
    setAt(step);
    setTried(false);
    setValues((v) => ({ ...v, ...patch }));
  };
  const show = (to: Step) => {
    moved.current = true;
    setTried(false);
    setTyping(false);
    setNow(Date.now());
    setAt(to);
  };
  /** An answer: on to the first question still open. */
  const answer = (patch: Partial<Values> = {}, spot = geo) => {
    const next = { ...latest.current, ...patch };
    setValues(next);
    const to = openStep(next, spot, t, Date.now());
    // Still something missing here: say what.
    if (to === step) {
      setAt(step);
      return setTried(true);
    }
    window.history.pushState({ dbStep: to, dbDepth: (window.history.state?.dbDepth ?? 0) + 1 }, '');
    show(to);
  };
  const goBack = () => {
    if (window.history.state?.dbDepth > 0) window.history.back();
    else show(steps[steps.indexOf(step) - 1] ?? 'what');
  };
  const setSpot = (g: PickupGeo | null) => {
    setGeo(g);
    if (!g) return;
    const near = !cityPicked.current && !isTripPackage(latest.current.pkg) ? nearestCity(g) : undefined;
    const patch = near ? { city: near } : {};
    // The phone's own location goes on; a pin placed by hand may still be moved ("Next" goes on).
    if (g.acc === undefined) update(patch);
    else answer(patch, g);
  };

  const errorsOf = (x: Step, v = values, ms = now): Errors => Object.fromEntries(FIELDS[x].map((k) => [k, validateField(k, v, geo, t, ms)]));
  const errors: Errors = tried ? errorsOf(step) : phoneLeft && values.phone ? { phone: validateField('phone', values, geo, t, now) } : {};

  /** What he has filled in, as one WhatsApp message: the copy after saving, or the request itself. */
  const message = (hello: string) =>
    [
      hello,
      ...[
        [t.tripRow, tripRec ? tripSummary(tripRec, values.city) : service],
        [t.price, nightSum ? `${price} (${nightSum})` : price],
        [t.whenRow, whenWords(values, t, lang, now)],
        [t.pickupRow, values.pickup.trim() || geo ? where : ''],
        [t.pin, geo ? mapsLink(geo) : ''],
        [t.mobileRow, normalisePhone(values.phone)],
        [t.nameRow, values.name.trim()],
        [t.notesRow, values.notes.trim()],
      ]
        .filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`),
    ].join('\n');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'submitting') return; // double-submit guard

    const found = errorsOf(step, values, Date.now());
    if (!isClean(found)) {
      update({});
      setTried(true);
      const first = firstErrorField(found, FIELDS[step]);
      const field = formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"], [name="${first}"]`);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
      return;
    }
    // Not the last question, or the time has passed while he was typing: on to what is open.
    if (step !== 'you' || openStep(values, geo, t, Date.now()) !== 'you') return answer();

    setStatus('submitting');
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    const result = await submitDoc('bookings', {
      name: values.name.trim(),
      phone: normalisePhone(values.phone),
      city: values.city,
      package: values.pkg,
      pickup: pickupOf(values, geo),
      ...(geo && { pickupGeo: geo }),
      preferredTime: whenOf(values, Date.now()),
      notes: notesOf(values, trainNote(trip)),
      ...(tripRec && { trip: tripRec }),
      ...(account && { customerUid: account.uid }),
    });
    clearTimeout(slowTimer);
    setSlow(false);

    if (result.ok) {
      setSent({
        v: values,
        service: trip ? `${destName}, ${service}` : service,
        price: nightSum ? `${price} (${nightSum})` : price,
        when: whenWords(values, t, lang, Date.now()),
        pickup: where,
        message: message(t.waSent),
      });
      setStatus('success');
      setValues({ ...EMPTY, city: values.city, ...(account && { name: values.name, phone: values.phone }) });
      setPlace(null);
      setGeo(null);
      setTried(false);
      setPhoneLeft(false);
    } else setStatus('error');
  }

  const root = (children: ReactNode) => (
    <div
      ref={rootRef}
      id={id}
      className={cn(
        'bg-bg scroll-mt-16 lg:scroll-mt-24',
        page
          ? 'min-h-[calc(100svh-4rem)] overflow-x-clip pb-20 lg:min-h-0 lg:overflow-hidden lg:rounded-2xl lg:pb-0 lg:shadow-md'
          : 'border-border overflow-hidden rounded-2xl border',
        className,
      )}
    >
      {children}
    </div>
  );

  /* ------------------------------------------------------------- success -- */

  if (status === 'success' && sent) {
    const callButton = (
      <ButtonAnchor key="call" href={telHref} variant={sent.v.day === 'now' ? 'primary' : 'outline'} size="lg" fullWidth>
        <PhoneIcon className="size-5" />
        {t.callUs}
      </ButtonAnchor>
    );
    const copyButton = (
      <div key="copy">
        <ButtonAnchor href={waHref(sent.message)} target="_blank" rel="noopener noreferrer" variant="outline" size="lg" fullWidth>
          <WhatsappIcon className="size-5" />
          {t.sendCopy}
        </ButtonAnchor>
        <p className="text-fg-subtle mt-1.5 text-center text-[0.9375rem]">{t.sendCopyNote}</p>
      </div>
    );
    return root(
      <div ref={successRef} tabIndex={-1} className="px-4 py-8 focus:outline-none sm:px-6">
        <span className="bg-success flex size-14 items-center justify-center rounded-full text-white">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-8">
            <path d="m5.5 12.5 4.5 4.5 8.5-9.5" pathLength={1} className="motion-safe:animate-draw" />
          </svg>
        </span>
        <Heading className="mt-5 text-[1.375rem] leading-snug font-bold">{t.success}</Heading>
        <p className="mt-2 text-lg font-semibold">{t.successCall(formatPhone(normalisePhone(sent.v.phone)))}</p>
        <p className="text-fg-muted mt-1">{t.successNote}</p>

        <dl className="border-border my-6 grid gap-2 border-y py-5">
          {[
            [t.tripRow, sent.service],
            [t.whenRow, sent.when],
            [t.pickupRow, sent.pickup],
            [t.price, !sent.price ? t.onCall : isMonthly(sent.v.pkg) ? sent.price : `${sent.price}, ${t.payAfter}`],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-fg-subtle shrink-0">{label}</dt>
              <dd className="tabular text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Needed now: the call is the quicker next step. Otherwise the copy on WhatsApp. */}
        <div className="flex flex-col gap-3">{sent.v.day === 'now' ? [callButton, copyButton] : [copyButton, callButton]}</div>

        <button
          type="button"
          onClick={() => {
            setStatus('idle');
            show('what');
          }}
          className="text-fg-muted hover:text-fg mt-3 min-h-12 w-full font-semibold"
        >
          {t.another}
        </button>
      </div>,
    );
  }

  /* ---------------------------------------------------------------- form -- */

  const submitting = status === 'submitting';
  const question = {
    what: t.tripTitle,
    dest: t.where,
    days: t.daysTitle,
    day: tile === 'monthly' ? t.startTitle : t.whenTitle,
    time: t.time,
    place: t.pickup,
    you: t.youTitle,
  }[step];
  // What was answered before this question, and its price.
  const soFar = [
    passed('dest') && trip ? destName : service,
    trip && passed('days') && (trip.kind === 'round' ? t.day(Number(values.days)) : t.oneWay),
    (passed('time') || (passed('day') && !steps.includes('time'))) && whenShort,
    passed('place') && where,
  ].filter(Boolean);
  const served = !values.city || cities.some((c) => c.name === values.city);
  const nextButton = (
    <Button type="submit" size="lg" fullWidth className="h-14! text-lg!">
      {t.next}
    </Button>
  );
  const contact = (
    <div className="mt-3 flex flex-wrap gap-2">
      <ButtonAnchor href={waHref(message(t.waNew))} target="_blank" rel="noopener noreferrer" size="sm">
        <WhatsappIcon className="size-4" />
        {t.whatsapp}
      </ButtonAnchor>
      <ButtonAnchor href={telHref} variant="outline" size="sm">
        <PhoneIcon className="size-4" />
        {formatPhone(site.phone)}
      </ButtonAnchor>
    </div>
  );

  const screens: Record<Step, () => ReactNode> = {
    what: () =>
      TILES.map((x) => (
        <Row
          key={x}
          title={t.tiles[x]![0]}
          value={t.tiles[x]![1]}
          on={tile === x}
          onClick={() => answer(x === 'outside' ? { pkg: 'outstation', days: '' } : x === 'monthly' ? { pkg: 'monthly-basic', ask: '1' } : { pkg: x })}
        />
      )),

    dest: () => (
      <>
        <p className="font-semibold">{t.from}</p>
        <CityChoice
          value={values.city}
          lang={lang}
          text={t}
          error={errors.city}
          onPick={(c) => {
            cityPicked.current = true;
            update({ city: c });
          }}
        />
        <Field label={t.to} name="dest" error={errors.dest} className="mt-3 [&>label]:text-base">
          {(p) => (
            <PlacePicker
              field={p}
              city={values.city}
              lang={lang}
              value={{ dest: values.dest, place, other: values.destOther }}
              placeholder={t.wherePlaceholder}
              onChange={(v) => {
                setPlace(v.place);
                // Farther may need more days than were chosen for the last place.
                const patch = { dest: v.dest, destOther: v.other, days: '' };
                if (v.dest) answer(patch);
                else update(patch);
              }}
            />
          )}
        </Field>
        <div className="mt-2">{nextButton}</div>
      </>
    ),

    days: () => {
      const cost = (pkg: 'outstation' | 'one-way-drop', days: number) =>
        tripPrice(tripRecord(tripFor(pkg, values.city, values.dest, days, '', false, place ?? undefined), values.destOther));
      const first = tripFor('outstation', values.city, values.dest, 0, '', false, place ?? undefined).minDays ?? 1;
      const round = trip?.kind === 'round' ? Number(values.days) : 0;
      return (
        <>
          {[first, first + 1, first + 2].map((n) => (
            <Row key={n} title={t.day(n)} value={cost('outstation', n)} on={round === n} onClick={() => answer({ pkg: 'outstation', days: String(n) })} />
          ))}
          <select
            name="days"
            aria-label={t.moreDays}
            value={round > first + 2 ? round : ''}
            onChange={(e) => e.target.value && answer({ pkg: 'outstation', days: e.target.value })}
            className={cn(rowStyles(round > first + 2), selectEdge)}
          >
            <option value="">{t.moreDays}</option>
            {Array.from({ length: 27 }, (_, i) => first + 3 + i).map((n) => (
              <option key={n} value={n}>
                {t.day(n)}
              </option>
            ))}
          </select>
          <Row title={t.oneWay} value={cost('one-way-drop', 0)} on={trip?.kind === 'one-way'} onClick={() => answer({ pkg: 'one-way-drop', days: '' })} />
        </>
      );
    },

    day: () =>
      Object.entries(t.whenChoices).map(([x, label]) =>
        x === 'date' && (typing || values.day === 'date') ? (
          <Field key={x} label={t.date} name="date" error={errors.date} className="mt-2 gap-2 [&>label]:text-base">
            {(p) => (
              <>
                <Input {...p} type="date" min={istDay(now)} value={values.date} className="h-14! text-lg!" onChange={(e) => update({ day: 'date', date: e.target.value })} />
                {nextButton}
              </>
            )}
          </Field>
        ) : (
          <Row
            key={x}
            title={label}
            sub={x === 'now' && !isMonthly(values.pkg) ? (served ? t.arrival : t.bookAhead) : undefined}
            value={now && x === 'today' ? shortDay(istDay(now), lang) : now && x === 'tomorrow' ? shortDay(istDay(now, 1), lang) : undefined}
            on={values.day === x}
            // "Today" chosen again after midnight, or a time that has passed: the time is asked again.
            onClick={() => (x === 'date' ? setTyping(true) : answer({ day: x, ...(x === 'today' && { time: '' }) }))}
          />
        ),
      ),

    time: () => (
      <>
        {!trip && est.amount > 0 && <p className="text-fg-muted mb-1">{t.nightNote}</p>}
        {openTimes(dateOf(values, now), now).map((g) => (
          <div key={g.id} role="group" aria-label={t.timeGroups[g.id]} className="grid grid-cols-[5.5rem_repeat(4,minmax(0,1fr))] items-center gap-2">
            <p className="row-span-full leading-tight font-semibold">
              {t.timeGroups[g.id]}
              {g.id === 'midnight' && <span className="text-fg-muted block text-[0.9375rem] font-normal">{shortDay(g.day, lang)}</span>}
            </p>
            {g.times.map(({ time, open: free }, i) => (
              <button
                key={time}
                type="button"
                disabled={!free}
                aria-label={timeWords(time, lang)}
                aria-pressed={when === `${g.day}T${time}`}
                className={cn(rowStyles(when === `${g.day}T${time}`), 'min-h-12! justify-center px-0! disabled:invisible', i === 4 && 'col-start-2')}
                onClick={() => answer({ ...(g.day !== dateOf(values, now) && { day: 'date', date: g.day }), time })}
              >
                {Number(time.slice(0, 2)) % 12 || 12}
              </button>
            ))}
          </div>
        ))}
        {typing || (values.time && !values.time.endsWith(':00')) ? (
          <Field label={t.otherTime} name="time" error={errors.time} className="mt-2 gap-2 [&>label]:text-base">
            {(p) => (
              <>
                <Input {...p} type="time" value={values.time} className="h-14! text-lg!" onChange={(e) => update({ time: e.target.value })} />
                {nextButton}
              </>
            )}
          </Field>
        ) : (
          <Row title={t.otherTime} onClick={() => setTyping(true)} />
        )}
      </>
    ),

    place: () => (
      <>
        <PickupLocation city={values.city} value={geo} onChange={setSpot} text={t} />
        <Field label={t.area} name="pickup" error={errors.pickup} hint={values.city === OTHER_PLACE ? t.pickupOther : undefined} className="mt-3 gap-2 [&>label]:text-base">
          {(p) => (
            <>
              {!trip && (
                <CityChoice
                  value={values.city}
                  lang={lang}
                  text={t}
                  error={errors.city}
                  onPick={(c) => {
                    cityPicked.current = true;
                    update({ city: c });
                  }}
                />
              )}
              <Input
                {...p}
                type="text"
                autoComplete="street-address"
                list={`${id}-areas`}
                placeholder={t.pickupPlaceholder}
                value={values.pickup}
                className="h-14! text-lg!"
                onChange={(e) => update({ pickup: e.target.value })}
              />
            </>
          )}
        </Field>
        <datalist id={`${id}-areas`}>
          {areasOf(values.city, lang).map((a) => (
            <option key={a} value={a} />
          ))}
        </datalist>
        <div className="mt-2">{nextButton}</div>
      </>
    ),

    you: () => (
      <>
        <Field label={t.phone} name="phone" error={errors.phone} className="[&>label]:text-base">
          {(p) => (
            <Input
              {...p}
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={14}
              placeholder={t.phonePlaceholder}
              value={values.phone}
              className="h-14! text-lg!"
              onChange={(e) => update({ phone: e.target.value })}
              onBlur={() => setPhoneLeft(true)}
            />
          )}
        </Field>
        <Field label={t.name} name="name" error={errors.name} className="mt-2 [&>label]:text-base">
          {(p) => <Input {...p} type="text" autoComplete="name" maxLength={60} value={values.name} className="h-14! text-lg!" onChange={(e) => update({ name: e.target.value })} />}
        </Field>
        {values.notes && (
          <Field label={t.notesRow} name="notes" error={errors.notes} className="mt-2 [&>label]:text-base">
            {(p) => <Textarea {...p} rows={2} maxLength={400} value={values.notes} onChange={(e) => update({ notes: e.target.value })} />}
          </Field>
        )}
        <Button type="submit" size="lg" fullWidth loading={submitting} loadingText={t.sending} className="tabular mt-3 h-14! text-lg!">
          {[t.request, price].filter(Boolean).join(' · ')}
        </Button>
        <p className="text-fg-muted">{t.noPayment}</p>
        {isMonthly(values.pkg) && <p className="text-fg-muted">{t.joining}</p>}
        {trip && (
          <>
            <p className="text-fg-muted">
              {t.tripNote} {trip.kind === 'one-way' && t.ticketNote}
            </p>
            {trip.kind === 'one-way' && values.nonstop && (
              <label className="flex items-start gap-3 font-semibold">
                <input type="checkbox" checked onChange={() => update({ nonstop: '' })} className="mt-1 size-4" />
                {t.nonstop}
              </label>
            )}
            <details>
              <summary className="text-fg-muted flex min-h-12 cursor-pointer items-center gap-1.5 font-semibold">
                {t.priceDetails}
                <ChevronDownIcon className="size-5" />
              </summary>
              <TripEstimate
                view={trip}
                rail={rail}
                city={values.city}
                elsewhere={values.dest === ELSEWHERE}
                onUseLocal={() => answer({ pkg: 'local-full-day' })}
              />
            </details>
          </>
        )}
        {account?.name && <p className="text-fg-muted">{t.loggedIn(account.name)}</p>}
      </>
    ),
  };

  return root(
    <form ref={formRef} onSubmit={onSubmit} noValidate>
      <div className="bg-ink text-fg-inverse relative px-4 pt-3 pb-5 sm:px-6">
        <Heading className={step === 'what' ? 'pt-1 pb-1 text-[0.9375rem] font-normal tracking-normal text-white/75' : 'sr-only'}>{title}</Heading>
        {step !== 'what' && (
          <div className="-ml-2 flex items-start gap-1">
            <button type="button" onClick={goBack} disabled={submitting} aria-label={t.back} className="flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/10">
              <ArrowLeftIcon className="size-6" />
            </button>
            <div className="min-w-0 flex-1 py-2.5 leading-snug" aria-live="polite">
              <div className="flex justify-between gap-4">
                <p className="min-w-0">{soFar.join(' · ')}</p>
                {price && (
                  <p key={price} className="tabular text-accent motion-safe:animate-fade shrink-0 font-bold">
                    {price}
                  </p>
                )}
              </div>
              {nightSum && <p className="tabular text-right text-[0.9375rem] text-white/75">{nightSum}</p>}
            </div>
          </div>
        )}
        <p ref={questionRef} tabIndex={-1} id={`${id}-question`} className="text-[1.375rem] leading-snug font-bold focus:outline-none">
          {question}
        </p>
        <span className="sr-only">{t.step(steps.indexOf(step) + 1, steps.length)}</span>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <span className="bg-accent block h-full transition-[width] duration-300" style={{ width: `${((steps.indexOf(step) + 1) / steps.length) * 100}%` }} />
        </span>
      </div>

      {/* Disabling the fieldset freezes every control while the write is in flight. */}
      <fieldset
        key={step}
        disabled={submitting}
        aria-labelledby={`${id}-question`}
        className="animate-hold motion-safe:animate-panel m-0 flex min-w-0 flex-col gap-2 border-0 p-4 sm:p-6"
      >
        {screens[step]()}
      </fieldset>

      <div ref={troubleRef} className="scroll-mb-28 px-4 empty:hidden sm:px-6">
        {status === 'error' && (
          <Alert tone="error" title={t.failed} className="mb-6">
            <p>{t.failedHelp}</p>
            {contact}
          </Alert>
        )}
        {slow && (
          <Alert tone="info" className="mb-6">
            <p>{t.slow}</p>
            {contact}
          </Alert>
        )}
      </div>

      {page && (
        <div className="bg-bg border-border fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] lg:static">
          {[
            { href: telHref, icon: PhoneIcon, label: t.call },
            { href: waHref(message(t.waNew)), icon: WhatsappIcon, label: t.whatsapp, target: '_blank', rel: 'noopener noreferrer' },
          ].map(({ icon: ContactIcon, label, ...link }) => (
            <a key={label} {...link} className="text-fg flex h-14 flex-1 items-center justify-center gap-2 font-semibold">
              <ContactIcon className="size-5" />
              {label}
            </a>
          ))}
        </div>
      )}

      {/* Politely announces progress without stealing focus. */}
      <p aria-live="polite" className="sr-only">
        {submitting ? t.sending : ''}
      </p>
    </form>,
  );
}

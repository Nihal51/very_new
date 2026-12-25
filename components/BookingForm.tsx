'use client';

import { useEffect, useMemo, useRef, useState, type ElementType, type ReactNode } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button, ButtonAnchor } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { CalendarIcon, CheckIcon, PhoneIcon, WhatsappIcon } from '@/components/icons';
import { PickupLocation } from '@/components/PickupLocation';
import { PlacePicker, findPlaceByLabel } from '@/components/PlacePicker';
import { TripEstimate } from '@/components/TripEstimate';
import { useReturnTrains } from '@/components/useReturnTrains';
import { currentUser, loadProfile, mightBeSignedIn } from '@/lib/auth';
import { areasOf, bookingCities, bookingText, cityLabel } from '@/lib/booking-text';
import { NONSTOP_NOTE, isTripPackage } from '@/lib/bookings';
import { cn } from '@/lib/cn';
import { bookingPackages, cities } from '@/lib/content';
import { submitDoc } from '@/lib/firebase';
import { mapsLink, nearestCity, type PickupGeo } from '@/lib/geo';
import { OTHER_PLACE } from '@/lib/local-seo';
import { findDestination } from '@/lib/outstation';
import { placeLabel, type Place } from '@/lib/places';
import { awayNote, waitNote } from '@/lib/rail';
import { rupeeRange } from '@/lib/settings';
import { formatPhone, site, telHref, waHref } from '@/lib/site';
import { ELSEWHERE, PLACE, tripFor, tripRecord, tripSummary, whenText, type TripView } from '@/lib/trip';
import { firstErrorField, isClean, normalisePhone } from '@/lib/validate';
import { dayWords, istDay, istStamp, openTimes, timeWords, type Lang } from '@/lib/when';

type Values = {
  /** The package as saved (firestore.rules), '' until a tile is tapped. */
  pkg: string;
  /** Monthly: '1' = he has not decided the plan yet (saved as Basic, with a note). */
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

/** Top to bottom on the screen — also the order we look for the first thing that is missing. */
const ORDER = ['pkg', 'dest', 'days', 'day', 'date', 'time', 'city', 'pickup', 'phone', 'name', 'notes'] as const;

const TILES = ['1-hour-300', '3-hours-600', 'local-full-day', 'local-12-hours', 'night-driver', 'outside', 'monthly'];
const isMonthly = (pkg: string) => pkg.startsWith('monthly-');
const tileOf = (pkg: string) => (isTripPackage(pkg) ? 'outside' : isMonthly(pkg) ? 'monthly' : pkg);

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

/** "Tomorrow, Sunday 27 December, 9:00 AM" — read back to the customer. */
function whenWords(v: Values, t: Text, lang: Lang, now: number): string {
  if (v.day === 'now') return t.whenChoices.now!;
  const date = dateOf(v, now);
  if (!date) return '';
  if (isMonthly(v.pkg)) return dayWords(date, lang, now);
  return v.time ? `${dayWords(date, lang, now)}, ${timeWords(v.time, lang)}` : '';
}

/** The rules need 6 letters: "Mowa" is saved as "Mowa Raipur"; a shared location alone says so. */
function pickupOf(v: Values, geo: PickupGeo | null): string {
  const typed = v.pickup.trim();
  const city = v.city === OTHER_PLACE ? site.region : v.city;
  if (!typed) return geo ? `Location on the map, ${city}` : '';
  return typed.length < 6 ? `${typed} ${city}` : typed;
}

function validateField(key: (typeof ORDER)[number], v: Values, geo: PickupGeo | null, t: Text, now: number): string | undefined {
  const e = t.errors;
  switch (key) {
    case 'pkg':
      return v.pkg ? undefined : e.pkg;
    case 'dest':
      return isTripPackage(v.pkg) && (!v.dest || (v.dest === ELSEWHERE && v.destOther.trim().length < 2)) ? e.dest : undefined;
    case 'days':
      return v.pkg === 'outstation' && !v.days ? e.days : undefined;
    case 'day':
      return v.day ? undefined : e.when;
    case 'date':
      return v.day !== 'date' ? undefined : !v.date ? e.date : v.date < istDay(now) ? e.past : undefined;
    case 'time':
      if (!v.day || v.day === 'now' || isMonthly(v.pkg) || !dateOf(v, now)) return undefined;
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

/** One tappable choice: a radio button that looks like a tile. */
function Choice({ name, checked, onPick, title, sub, badge, className }: {
  name: string;
  checked: boolean;
  onPick: () => void;
  title: string;
  sub?: string;
  badge?: string;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'relative flex min-h-12 cursor-pointer flex-col justify-center rounded-xl border px-3.5 py-2.5',
        'transition-[background-color,border-color,box-shadow,scale] duration-150 active:scale-[0.98]',
        'has-focus-visible:outline-accent-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2',
        checked ? 'border-accent-text ring-accent-text bg-[#fef3c7] ring-1' : 'border-border-strong bg-bg hover:bg-surface',
        className,
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onPick} className="sr-only" />
      <span className="pr-5 leading-snug font-semibold">{title}</span>
      {sub && <span className="tabular text-sm font-medium">{sub}</span>}
      {badge && <span className="text-accent-text text-xs font-semibold">{badge}</span>}
      {checked && (
        <span className="bg-accent-text motion-safe:animate-tick absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full text-white">
          <CheckIcon className="size-3.5" />
        </span>
      )}
    </label>
  );
}

/** A question with tiles under it, and its error. */
function Question({ title, error, children }: { title: string; error?: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="font-display mb-3 text-lg font-semibold">{title}</legend>
      {error && (
        <p role="alert" className="text-error -mt-1.5 mb-3 text-sm font-semibold">
          {error}
        </p>
      )}
      {children}
    </fieldset>
  );
}

/**
 * The booking form: one short screen in four questions — how long, when, where,
 * and the phone number. Tiles answer with one tap, the price stays on the
 * button, and the request is saved first; WhatsApp is only a copy.
 *
 * `sticky` (the booking pages): the button stays at the bottom of the phone
 * with Call and WhatsApp next to it, and the choices are kept in the address so
 * the हिंदी / English link and the Back button do not lose them. The name, the
 * number and the address never go into it.
 */
export function BookingForm({
  id = 'booking-form',
  className,
  headingLevel = 'h2',
  title,
  lang = 'en',
  city = 'Raipur',
  pkg = '',
  sticky = false,
}: {
  id?: string;
  className?: string;
  headingLevel?: 'h2' | 'h3';
  /** Left out on the booking pages: their own h1 says it. */
  title?: string;
  lang?: Lang;
  /** The city and package this page is about; a link's ?city= and ?pkg= win. */
  city?: string;
  pkg?: string;
  sticky?: boolean;
}) {
  const Heading = headingLevel as ElementType;
  const t = bookingText[lang];

  const [values, setValues] = useState<Values>({ ...EMPTY, city, pkg });
  const [place, setPlace] = useState<Place | null>(null); // dest === PLACE
  const [geo, setGeo] = useState<PickupGeo | null>(null);
  /** After the first try every open question shows its error; the number already when he leaves it half done. */
  const [tried, setTried] = useState(false);
  const [phoneLeft, setPhoneLeft] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [slow, setSlow] = useState(false);
  /** What was sent, for the confirmation: the form itself is emptied. */
  const [sent, setSent] = useState<{ v: Values; price: string; when: string; pickup: string; message: string } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const troubleRef = useRef<HTMLDivElement>(null);
  const cityPicked = useRef(false);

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
     (a place from the list of all India: to=place&place=Prayagraj, Uttar Pradesh), &plan=ask, &note=… for the notes. Unknown values are ignored. */
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const get = (key: string) => q.get(key) ?? '';
    const when = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(get('when'));
    const linkCity = bookingCities.includes(get('city'));
    if (linkCity) cityPicked.current = true;
    const note = get('note').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200);
    const patch: Partial<Values> = {
      ...(bookingPackages.some((p) => p.value === get('pkg')) && { pkg: get('pkg') }),
      ...(linkCity && { city: get('city') }),
      ...((get('to') === ELSEWHERE || findDestination(get('to'))) && { dest: get('to') }),
      ...(/^[1-9]\d?$/.test(get('days')) && { days: get('days') }),
      ...(get('nonstop') === '1' && { nonstop: '1' }),
      ...(get('plan') === 'ask' && { ask: '1' }),
      ...(get('when') === 'now' && { day: 'now' }),
      ...(when && when[0] >= istStamp(Date.now()) && { day: 'date', date: when[1], time: when[2] }),
      ...(note && { notes: note }),
    };
    if (Object.keys(patch).length) setValues((v) => ({ ...v, ...patch }));
    const label = get('place').trim().slice(0, 60);
    if (get('to') === PLACE && label)
      void findPlaceByLabel(label).then((p) => {
        if (!p) return;
        setPlace(p);
        setValues((v) => ({ ...v, dest: PLACE }));
      });
  }, []);

  // Keep the choices in the address (never the name, number or pickup). Waits for the first choice, so a link is read before it is rewritten.
  useEffect(() => {
    if (!sticky || (!values.pkg && !values.day)) return;
    const q = new URLSearchParams(window.location.search);
    const keep = (key: string, value: string) => (value ? q.set(key, value) : q.delete(key));
    const trip = isTripPackage(values.pkg);
    keep('pkg', values.pkg);
    keep('plan', isMonthly(values.pkg) && values.ask ? 'ask' : '');
    keep('city', values.city);
    keep('when', values.day === 'now' ? 'now' : whenOf(values, Date.now()));
    keep('to', trip ? values.dest : '');
    keep('place', trip && values.dest === PLACE && place ? placeLabel(place) : '');
    keep('days', trip ? values.days : '');
    keep('nonstop', trip ? values.nonstop : '');
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  }, [sticky, values, place]);

  // Move focus to the confirmation so screen reader and keyboard users land on it.
  useEffect(() => {
    if (status === 'success') successRef.current?.focus();
  }, [status]);

  useEffect(() => {
    if (status === 'error' || slow) troubleRef.current?.scrollIntoView({ block: 'center' });
  }, [status, slow]);

  const now = Date.now();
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

  /** What it costs, as shown on the button and in the confirmation; '' = told on the call. */
  const price = trip
    ? tripRec && tripRec.estFrom > 0
      ? t.about(rupeeRange(tripRec.estFrom, tripRec.estTo))
      : ''
    : isMonthly(values.pkg) && !values.ask
      ? t.plans[values.pkg]![1]
      : TILES.includes(tile)
        ? t.tiles[tile]![1]
        : '';
  const service = trip ? (trip.kind === 'round' ? t.roundTrip : t.oneWay) : (t.tiles[tile]?.[0] ?? '');

  const update = (patch: Partial<Values>) => setValues((v) => ({ ...v, ...patch }));
  const phoneError = validateField('phone', values, geo, t, now);
  const errorsNow = (): Errors => Object.fromEntries(ORDER.map((k) => [k, validateField(k, values, geo, t, now)]));
  const errors: Errors = tried ? errorsNow() : phoneLeft && values.phone ? { phone: phoneError } : {};
  const setSpot = (g: PickupGeo | null) => {
    setGeo(g);
    const near = g && !cityPicked.current ? nearestCity(g) : undefined;
    if (near) update({ city: near });
  };
  const pickTile = (id: string) =>
    update(
      id === 'outside'
        ? { pkg: 'outstation' }
        : id === 'monthly'
          ? { pkg: 'monthly-basic', ask: '1' }
          : // A night driver starts at night: a time chosen for another package may not fit.
            { pkg: id, ...(id === 'night-driver' && values.time < '20:00' && { time: '' }) },
    );

  /** What he has filled in, as one WhatsApp message: the copy after saving, or the request itself. */
  const message = (hello: string) =>
    [
      hello,
      ...[
        [t.tripRow, tripRec ? tripSummary(tripRec, values.city) : service],
        [t.price, price],
        [t.whenRow, whenWords(values, t, lang, now)],
        [t.pickupRow, values.pickup.trim() || geo ? where(values) : ''],
        [t.pin, geo ? mapsLink(geo) : ''],
        [t.mobileRow, normalisePhone(values.phone)],
        [t.nameRow, values.name.trim()],
        [t.notesRow, values.notes.trim()],
      ]
        .filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`),
    ].join('\n');
  const where = (v: Values) => [v.pickup.trim(), cityLabel(v.city, lang)].filter(Boolean).join(', ');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'submitting') return; // double-submit guard

    const found = errorsNow();
    setTried(true);
    if (!isClean(found)) {
      const first = firstErrorField(found, ORDER);
      const field = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`);
      field?.focus({ preventScroll: true });
      field?.closest('fieldset, div')?.scrollIntoView({ block: 'center' });
      return;
    }

    setStatus('submitting');
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    const pickup = pickupOf(values, geo);
    const result = await submitDoc('bookings', {
      name: values.name.trim(),
      phone: normalisePhone(values.phone),
      city: values.city,
      package: values.pkg,
      pickup,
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
        price,
        when: whenWords(values, t, lang, Date.now()),
        pickup: where(values),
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

  /* ------------------------------------------------------------- success -- */

  if (status === 'success' && sent) {
    const callButton = (
      <ButtonAnchor key="call" href={telHref} variant={sent.v.day === 'now' ? 'primary' : 'outline'} fullWidth>
        <PhoneIcon className="size-4" />
        {t.callUs}
      </ButtonAnchor>
    );
    const copyButton = (
      <div key="copy">
        <ButtonAnchor
          href={waHref(sent.message)}
          target="_blank"
          rel="noopener noreferrer"
          variant="outline"
          fullWidth
        >
          <WhatsappIcon className="size-4" />
          {t.sendCopy}
        </ButtonAnchor>
        <p className="text-fg-subtle mt-1.5 text-center text-sm">{t.sendCopyNote}</p>
      </div>
    );
    return (
      <Card id={id} className={cn('scroll-mt-28', className)}>
        <div ref={successRef} tabIndex={-1} className="scroll-mt-28 focus:outline-none">
          <span className="bg-success flex size-14 items-center justify-center rounded-full text-white">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-8">
              <path d="m5.5 12.5 4.5 4.5 8.5-9.5" pathLength={1} className="motion-safe:animate-draw" />
            </svg>
          </span>
          <Heading className="text-display-sm mt-5">{t.success}</Heading>
          <p className="mt-2 font-semibold">{t.successCall(formatPhone(normalisePhone(sent.v.phone)))}</p>
          <p className="text-fg-muted mt-1 text-[0.9375rem]">{t.successNote}</p>

          <dl className="border-border bg-bg-subtle mt-6 grid gap-3 rounded-xl border p-4 text-sm">
            {[
              [t.tripRow, isTripPackage(sent.v.pkg) ? t.tiles.outside![0] : t.tiles[tileOf(sent.v.pkg)]![0]],
              [t.whenRow, sent.when],
              [t.pickupRow, sent.pickup],
              [t.price, !sent.price ? t.onCall : isMonthly(sent.v.pkg) ? sent.price : `${sent.price} · ${t.payAfter}`],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-fg-subtle shrink-0">{label}</dt>
                <dd className="tabular text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Needed now: the call is the quicker next step. Otherwise the copy on WhatsApp. */}
          <div className="mt-5 flex flex-col gap-3">{sent.v.day === 'now' ? [callButton, copyButton] : [copyButton, callButton]}</div>

          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="text-fg-subtle hover:text-fg mt-4 min-h-11 rounded-lg text-sm font-medium underline underline-offset-4"
          >
            {t.another}
          </button>
        </div>
      </Card>
    );
  }

  /* ---------------------------------------------------------------- form -- */

  const submitting = status === 'submitting';
  const date = dateOf(values, now);
  const times = date && !isMonthly(values.pkg) ? openTimes(date, now, values.pkg === 'night-driver') : [];
  // A time from a link may lie between the half hours.
  const linkTime = values.time && !times.some((g) => g.times.includes(values.time)) ? values.time : '';
  const readBack = values.day === 'now' ? '' : whenWords(values, t, lang, now);
  const served = cities.some((c) => c.name === values.city);
  const minDays = trip?.minDays ?? 1;
  // A package only links lead to (hospital, wedding) gets its own tile.
  const tiles = tile && !TILES.includes(tile) ? [tile, ...TILES] : TILES;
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

  return (
    <Card id={id} className={cn('scroll-mt-28', className)}>
      {title && (
        <div className="mb-6">
          <Heading className="text-display-sm">{title}</Heading>
          <p className="text-fg-muted mt-1.5 text-[0.9375rem]">{t.lede}</p>
        </div>
      )}
      {account?.name && <p className="text-fg-subtle mb-6 text-sm">{t.loggedIn(account.name)}</p>}

      <form ref={formRef} onSubmit={onSubmit} noValidate>
        {/* Disabling the fieldset freezes every control while the write is in flight. */}
        <fieldset disabled={submitting} className="m-0 flex min-w-0 flex-col gap-8 border-0 p-0">
          <Question title={t.tripTitle} error={errors.pkg}>
            <div className="grid grid-cols-2 gap-2.5">
              {tiles.map((x) => (
                <Choice
                  key={x}
                  name="pkg"
                  checked={tile === x}
                  onPick={() => pickTile(x)}
                  title={t.tiles[x]![0]}
                  sub={t.tiles[x]![1]}
                  badge={x === '3-hours-600' ? t.popular : undefined}
                  className={x === 'monthly' || !TILES.includes(x) ? 'col-span-2' : undefined}
                />
              ))}
            </div>
            {tile === 'monthly' && (
              <div className="border-border bg-bg-subtle motion-safe:animate-panel mt-2.5 rounded-xl border p-4">
                <p className="mb-2.5 text-sm font-semibold">{t.planTitle}</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {Object.entries(t.plans).map(([x, [label, sub]]) => (
                    <Choice
                      key={x}
                      name="plan"
                      checked={values.ask ? x === 'ask' : values.pkg === x}
                      onPick={() => update(x === 'ask' ? { pkg: 'monthly-basic', ask: '1' } : { pkg: x, ask: '' })}
                      title={label}
                      sub={sub}
                    />
                  ))}
                </div>
                <p className="text-fg-muted mt-2.5 text-sm">{t.joining}</p>
              </div>
            )}

            {trip && (
              <div className="border-border bg-bg-subtle motion-safe:animate-panel mt-2.5 grid gap-4 rounded-xl border p-4">
                <div className="grid grid-cols-2 gap-2">
                  <Choice name="way" checked={trip.kind === 'round'} onPick={() => update({ pkg: 'outstation' })} title={t.roundTrip} />
                  <Choice name="way" checked={trip.kind === 'one-way'} onPick={() => update({ pkg: 'one-way-drop', days: '' })} title={t.oneWay} />
                </div>
                <Field label={t.where} name="dest" error={errors.dest}>
                  {(p) => (
                    <PlacePicker
                      field={p}
                      city={values.city}
                      value={{ dest: values.dest, place, other: values.destOther }}
                      placeholder={t.wherePlaceholder}
                      onChange={(v) => {
                        setPlace(v.place);
                        // Farther may need more days than were chosen for the last place.
                        update({ dest: v.dest, destOther: v.other, days: '' });
                      }}
                    />
                  )}
                </Field>
                {trip.kind === 'round' && (
                  <Field label={t.days} name="days" error={errors.days}>
                    {(p) => (
                      <Select {...p} value={values.days} onChange={(e) => update({ days: e.target.value })}>
                        <option value="">{t.chooseDays}</option>
                        {Array.from({ length: 30 }, (_, i) => minDays + i).map((n) => (
                          <option key={n} value={n}>
                            {t.day(n)}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                )}
                {trip.kind === 'one-way' && values.nonstop && (
                  <label className="flex items-start gap-3 text-sm font-semibold">
                    <input type="checkbox" checked onChange={() => update({ nonstop: '' })} className="mt-0.5 size-4" />
                    {t.nonstop}
                  </label>
                )}
                <TripEstimate
                  view={trip}
                  rail={rail}
                  city={values.city}
                  elsewhere={values.dest === ELSEWHERE}
                  onUseLocal={() => update({ pkg: 'local-full-day' })}
                />
              </div>
            )}

            <p className="text-fg-subtle mt-2.5 text-sm">{t.chargeNote}</p>
            <p className="mt-1 flex flex-wrap gap-x-5 text-sm">
              <a href={waHref(t.weddingMessage)} target="_blank" rel="noopener noreferrer" className="text-accent-text inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                {t.wedding}
              </a>
              <a href={telHref} className="text-accent-text inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                {t.hospital}
              </a>
            </p>
          </Question>

          <Question title={tile === 'monthly' ? t.startTitle : t.whenTitle} error={errors.day}>
            <div className="grid grid-cols-2 gap-2.5">
              {Object.entries(t.whenChoices).map(([x, label]) => (
                <Choice
                  key={x}
                  name="day"
                  checked={values.day === x}
                  onPick={() => update({ day: x, ...(x === 'today' && { time: '' }) })}
                  title={label}
                />
              ))}
            </div>
            {values.day === 'now' && <p className="text-fg-muted mt-2.5 text-sm">{served ? t.arrival : t.bookAhead}</p>}
            {values.day && values.day !== 'now' && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {values.day === 'date' && (
                  <Field label={t.date} name="date" error={errors.date}>
                    {(p) => <Input {...p} type="date" min={istDay(now)} value={values.date} onChange={(e) => update({ date: e.target.value })} />}
                  </Field>
                )}
                {!isMonthly(values.pkg) &&
                  date &&
                  (times.length || linkTime ? (
                    <Field label={t.time} name="time" error={errors.time}>
                      {(p) => (
                        <Select {...p} value={values.time} onChange={(e) => update({ time: e.target.value })}>
                          <option value="">{t.chooseTime}</option>
                          {linkTime && <option value={linkTime}>{timeWords(linkTime, lang)}</option>}
                          {times.map((g) => (
                            <optgroup key={g.id} label={t.timeGroups[g.id]}>
                              {g.times.map((x) => (
                                <option key={x} value={x}>
                                  {timeWords(x, lang)}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </Select>
                      )}
                    </Field>
                  ) : (
                    <p className="text-error text-sm">{t.noTimeLeft}</p>
                  ))}
              </div>
            )}
            {readBack && (
              <p className="text-success mt-3 flex items-center gap-2 text-sm font-semibold" aria-live="polite">
                <CalendarIcon className="size-4 shrink-0" />
                {readBack}
              </p>
            )}
          </Question>

          <Question title={t.pickup}>
            <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr]">
              <Field label={t.city} name="city">
                {(p) => (
                  <Select
                    {...p}
                    value={values.city}
                    onChange={(e) => {
                      cityPicked.current = true;
                      update({ city: e.target.value });
                    }}
                  >
                    {bookingCities.slice(0, cities.length).map((c) => (
                      <option key={c} value={c}>
                        {cityLabel(c, lang)}
                      </option>
                    ))}
                    <optgroup label={t.otherTowns}>
                      {bookingCities.slice(cities.length).map((c) => (
                        <option key={c} value={c}>
                          {cityLabel(c, lang)}
                        </option>
                      ))}
                    </optgroup>
                  </Select>
                )}
              </Field>
              <Field
                label={t.area}
                name="pickup"
                error={errors.pickup}
                hint={values.city === OTHER_PLACE ? t.pickupOther : undefined}
              >
                {(p) => (
                  <Input
                    {...p}
                    type="text"
                    autoComplete="street-address"
                    list={`${id}-areas`}
                    placeholder={t.pickupPlaceholder}
                    value={values.pickup}
                    onChange={(e) => update({ pickup: e.target.value })}
                  />
                )}
              </Field>
              <datalist id={`${id}-areas`}>
                {areasOf(values.city, lang).map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
            <PickupLocation city={values.city} value={geo} onChange={setSpot} text={t} />
          </Question>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.phone} name="phone" error={errors.phone} hint={phoneError ? t.phoneHint : <span className="text-success font-semibold">✓ {t.phoneHint}</span>}>
              {(p) => (
                <Input
                  {...p}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={14}
                  placeholder={t.phonePlaceholder}
                  value={values.phone}
                  onChange={(e) => update({ phone: e.target.value })}
                  onBlur={() => setPhoneLeft(true)}
                />
              )}
            </Field>
            <Field label={t.name} name="name" error={errors.name}>
              {(p) => <Input {...p} type="text" autoComplete="name" maxLength={60} value={values.name} onChange={(e) => update({ name: e.target.value })} />}
            </Field>
          </div>

          <details open={values.notes ? true : undefined} className="-mt-4">
            <summary className="text-accent-text flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">
              {t.addNote}
            </summary>
            <Field label={t.notesRow} name="notes" error={errors.notes} className="mt-1">
              {(p) => <Textarea {...p} rows={2} maxLength={400} value={values.notes} onChange={(e) => update({ notes: e.target.value })} />}
            </Field>
          </details>
        </fieldset>

        <div ref={troubleRef} className="scroll-mb-28">
          {status === 'error' && (
            <Alert tone="error" title={t.failed} className="mt-6">
              <p>{t.failedHelp}</p>
              {contact}
            </Alert>
          )}
          {slow && (
            <Alert tone="info" className="mt-6">
              <p>{t.slow}</p>
              {contact}
            </Alert>
          )}
        </div>

        {isClean(errors) ? (
          <p className="text-fg-muted mt-6 text-sm">{t.noPayment}</p>
        ) : (
          <p className="text-error mt-6 text-sm font-semibold">{t.missing}</p>
        )}
        <div
          className={cn(
            'flex gap-2',
            sticky
              ? 'border-border bg-bg/95 fixed inset-x-0 bottom-0 z-30 border-t px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mt-3 lg:border-0 lg:p-0'
              : 'mt-3',
          )}
        >
          {/* Never greyed out: with something missing, a tap goes to it and says what. */}
          <Button type="submit" loading={submitting} loadingText={t.sending} className="h-auto! min-h-13 flex-1 flex-col gap-0! px-3! py-1.5 leading-tight whitespace-normal!">
            <span className="text-base">{t.request}</span>
            {service && (
              // The key makes a new choice fade in, so the eye catches that the price changed.
              <span key={service + price} className="tabular motion-safe:animate-fade text-[0.8125rem] font-medium">
                {service}
                {price && ` · ${price}`}
              </span>
            )}
          </Button>
          {sticky && (
            <>
              <ButtonAnchor href={telHref} variant="outline" aria-label={t.callUs} className="h-13! flex-col gap-0.5! px-3! text-xs! lg:hidden">
                <PhoneIcon className="size-5" />
                {t.call}
              </ButtonAnchor>
              <ButtonAnchor
                href={waHref(message(t.waNew))}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline"
                className="h-13! flex-col gap-0.5! px-3! text-xs! lg:hidden"
              >
                <WhatsappIcon className="size-5" />
                {t.whatsapp}
              </ButtonAnchor>
            </>
          )}
        </div>

        {/* Politely announces progress without stealing focus. */}
        <p aria-live="polite" className="sr-only">
          {submitting ? t.sending : ''}
        </p>
      </form>
    </Card>
  );
}

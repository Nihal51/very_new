'use client';

import type { User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';

import {
  BookingPill,
  Chips,
  compare,
  ContactButtons,
  Detail,
  DownloadIcon,
  Drawer,
  DrawerHeader,
  Grid,
  MiniSelect,
  PriorityTag,
  SearchBox,
  SectionTitle,
  SortTh,
  Th,
  theadCls,
  ToolButton,
  type Sort,
} from '@/components/admin/kit';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Spinner } from '@/components/ui/Spinner';
import { AppActivity } from '@/components/admin/AppActivity';
import { OfferPanel } from '@/components/admin/OfferPanel';
import { QuoteCalculator } from '@/components/admin/QuoteCalculator';
import { TripClock } from '@/components/admin/TripClock';
import { ReturnTrains } from '@/components/admin/ReturnTrains';
import { WhatsappIcon } from '@/components/icons';
import {
  addBookingNote,
  blockPhone,
  changeBookingStatus,
  isPhoneBlocked,
  markOfferDone,
  unblockPhone,
  watchOffer,
  withdrawOffer,
} from '@/lib/admin';
import type { Offer } from '@/lib/offers';
import { driverAssignedMessage, reviewRequestMessage, type MessageLanguage } from '@/lib/customer-messages';
import { site } from '@/lib/site';
import { tripSummary } from '@/lib/trip';
import {
  BOOKING_STATUS,
  DATE_RANGES,
  formatDateTime,
  formatPreferred,
  inDateRange,
  isTripPackage,
  packageName,
  prettyPhone,
  refLabel,
  timeAgo,
  toDate,
  tripInstant,
  type Booking,
  type BookingStatus,
  type DateRange,
  type Driver,
  type DriverRef,
  DRIVER_CHANGES_MAX,
} from '@/lib/bookings';
import { estimateBasisText, estimateOf } from '@/lib/estimate';
import { rupeeRange, rupees, settings } from '@/lib/settings';
import { cn } from '@/lib/cn';
import { accuracyText, mapsLink, type PickupGeo } from '@/lib/geo';
import { downloadCsv, exportName, sheetPhone } from '@/lib/export';
import { getFirebaseApp, pingAlerts } from '@/lib/firebase';

export type StatusFilter = 'open' | BookingStatus | 'all';
export type BookingView = { status: StatusFilter; range: DateRange };

const OPEN: BookingStatus[] = ['new', 'confirmed', 'assigned'];
const matchesStatus = (b: Booking, f: StatusFilter) =>
  f === 'all' ? true : f === 'open' ? OPEN.includes(b.status) : b.status === f;

type SortKey = 'ref' | 'status' | 'name' | 'city' | 'trip' | 'booked';
const STATUS_ORDER: Record<BookingStatus, number> = { new: 0, confirmed: 1, assigned: 2, completed: 3, cancelled: 4 };

const sortValue = (b: Booking, k: SortKey): string | number | undefined =>
  k === 'ref'
    ? (b.number ?? b.createdAt?.getTime())
    : k === 'status'
      ? STATUS_ORDER[b.status]
      : k === 'name'
        ? b.name?.toLowerCase()
        : k === 'city'
          ? b.city
          : k === 'trip'
            ? (tripInstant(b.preferredTime) ?? b.createdAt)?.getTime()
            : b.createdAt?.getTime();

export function BookingsTab({
  user,
  bookings,
  error,
  drivers,
  view,
  onView,
  openId,
  onOpen,
}: {
  user: User;
  bookings: Booking[] | null;
  error: boolean;
  drivers: Driver[];
  view: BookingView;
  onView: (v: BookingView) => void;
  openId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('all');
  const [sort, setSort] = useState<Sort<SortKey>>({ key: 'booked', dir: 'desc' });
  const [now, setNow] = useState(() => Date.now());
  const [openMode, setOpenMode] = useState<Mode>(null);

  // "5 min ago" keeps counting without a refresh.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const activeDrivers = useMemo(() => drivers.filter((d) => d.status === 'active'), [drivers]);
  // A driver's number for the office: on older bookings, else from his record (HIDE_DRIVER_PHONE, 25 Nov 2026).
  const phoneOf = useMemo(() => driverPhoneLookup(drivers), [drivers]);
  const rows = useMemo(() => bookings ?? [], [bookings]);
  const cities = useMemo(() => [...new Set(rows.map((b) => b.city).filter(Boolean))].sort(), [rows]);

  // Everything except the status chip, so each chip can show its own count.
  const base = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return rows.filter(
      (b) =>
        (city === 'all' || b.city === city) &&
        inDateRange(b.createdAt, view.range, now) &&
        (!q ||
          [b.name, b.ref, b.pickup, b.city, packageName(b.package), b.assignedDriver?.name, b.notes].some((v) =>
            String(v ?? '').toLowerCase().includes(q),
          ) ||
          (qDigits.length >= 3 && String(b.phone ?? '').includes(qDigits))),
    );
  }, [rows, search, city, view.range, now]);

  const visible = useMemo(
    () =>
      base
        .filter((b) => matchesStatus(b, view.status))
        .sort((a, b) => compare(sortValue(a, sort.key), sortValue(b, sort.key), sort.dir)),
    [base, view.status, sort],
  );

  const open = openId ? rows.find((b) => b.id === openId) : undefined;

  function openRow(id: string, mode: Mode = null) {
    setOpenMode(mode);
    onOpen(id);
  }

  function exportRows() {
    downloadCsv(exportName('bookings'), [
      ['Ref', 'Status', 'Booked at', 'Customer', 'Phone', 'City', 'Package', 'Pickup', 'Pickup map', 'Trip time', 'Driver', 'Driver phone', 'Customer notes', 'Customer type', 'Cancel reason'],
      ...visible.map((b) => [
        b.ref ?? '',
        BOOKING_STATUS[b.status]?.label ?? b.status,
        formatDateTime(b.createdAt),
        b.name,
        sheetPhone(b.phone),
        b.city,
        packageName(b.package),
        b.pickup,
        b.pickupGeo ? mapsLink(b.pickupGeo) : '',
        formatPreferred(b.preferredTime),
        b.assignedDriver?.name ?? '',
        b.assignedDriver ? sheetPhone(phoneOf(b.assignedDriver)) : '',
        b.notes ?? '',
        `${b.isReturning ? 'Returning' : 'New'}${b.customerUid ? ' · logged in' : ''}`,
        b.status === 'cancelled' ? (b.cancelReason ?? '') : '',
      ]),
    ]);
  }

  if (error) return <Alert tone="error">Could not load bookings. Check that you are still logged in, then refresh.</Alert>;
  if (!bookings)
    return (
      <div className="text-fg-muted flex items-center gap-3 py-10">
        <Spinner className="size-5" /> Loading bookings…
      </div>
    );

  const chip = (id: StatusFilter, label: string, hot = false) => ({
    id,
    label,
    hot,
    count: base.filter((b) => matchesStatus(b, id)).length,
  });

  const filtered = search || city !== 'all' || view.range !== 'any' || view.status !== 'all';

  return (
    <div className="flex flex-col gap-3">
      <Chips
        label="Filter by status"
        value={view.status}
        onChange={(status) => onView({ ...view, status })}
        options={[
          chip('open', 'Needs action'),
          chip('new', 'New', true),
          chip('confirmed', 'Confirmed'),
          chip('assigned', 'Driver assigned'),
          chip('completed', 'Completed'),
          chip('cancelled', 'Cancelled'),
          chip('all', 'All'),
        ]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value={search} onChange={setSearch} placeholder="Search name, phone, DB-number, area…" />
        <MiniSelect
          label="City"
          value={city}
          onChange={setCity}
          options={[{ id: 'all', label: 'All cities' }, ...cities.map((c) => ({ id: c, label: c }))]}
        />
        <MiniSelect label="Booked" value={view.range} onChange={(range) => onView({ ...view, range })} options={DATE_RANGES} />
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCity('all');
              onView({ status: 'all', range: 'any' });
            }}
            className="text-fg-muted hover:text-fg px-1 text-sm font-semibold underline underline-offset-4"
          >
            Clear filters
          </button>
        )}
        <div className="ml-auto flex items-center gap-3">
          <span className="text-fg-subtle text-sm tabular">
            {visible.length} of {rows.length}
          </span>
          <ToolButton onClick={exportRows} title="Download these rows as a file for Excel or Google Sheets">
            <DownloadIcon className="size-4" /> Excel
          </ToolButton>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="border-border text-fg-muted rounded-xl border border-dashed py-16 text-center">
          {rows.length === 0 ? 'No bookings yet. They appear here the moment a customer books.' : 'Nothing matches these filters.'}
        </div>
      ) : (
        <>
          {/* Phones: a compact list. */}
          <ul className="border-border divide-border bg-bg divide-y overflow-hidden rounded-xl border lg:hidden">
            {visible.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => openRow(b.id)}
                  className={cn('flex w-full flex-col gap-1 px-4 py-3 text-left', b.status === 'new' && 'bg-accent-subtle/60')}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className="font-semibold tabular">{refLabel(b, now)}</span>
                      <BookingPill status={b.status} />
                      {b.package === 'medical-emergency' && <PriorityTag />}
                    </span>
                    <span className="text-fg-subtle text-xs">{timeAgo(b.createdAt, now)}</span>
                  </span>
                  <span className="text-[0.9375rem] font-medium">
                    {b.name} <span className="text-fg-subtle font-normal">· {b.city}</span>
                  </span>
                  <span className="text-fg-muted text-sm">
                    {packageName(b.package)} · {formatPreferred(b.preferredTime)}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* Laptops: the sheet. */}
          <div className="hidden lg:block">
            <Grid minWidth="72rem">
              <thead className={theadCls}>
                <tr>
                  <SortTh k="ref" sort={sort} onSort={setSort}>Ref</SortTh>
                  <SortTh k="status" sort={sort} onSort={setSort}>Status</SortTh>
                  <SortTh k="name" sort={sort} onSort={setSort}>Customer</SortTh>
                  <SortTh k="city" sort={sort} onSort={setSort}>City</SortTh>
                  <Th>Package</Th>
                  <Th>Pickup</Th>
                  <SortTh k="trip" sort={sort} onSort={setSort}>Trip time</SortTh>
                  <Th>Driver</Th>
                  <SortTh k="booked" sort={sort} onSort={setSort}>Booked</SortTh>
                  <Th className="text-right">Next step</Th>
                </tr>
              </thead>
              <tbody className="[&_td]:border-border [&_td]:border-b [&_tr:last-child_td]:border-b-0">
                {visible.map((b) => (
                  <Row key={b.id} b={b} user={user} now={now} selected={b.id === openId} onOpen={openRow} />
                ))}
              </tbody>
            </Grid>
          </div>
        </>
      )}

      <Drawer open={Boolean(open)} onClose={() => onOpen(null)} label={open ? `Booking ${refLabel(open, now)}` : 'Booking'}>
        {open && (
          <BookingDetail
            key={open.id}
            b={open}
            user={user}
            drivers={activeDrivers}
            allDrivers={drivers}
            phoneOf={phoneOf}
            now={now}
            initialMode={openMode}
            onClose={() => onOpen(null)}
          />
        )}
      </Drawer>
    </div>
  );
}

/* ----------------------------------------------------------------- the row */

function Row({
  b,
  user,
  now,
  selected,
  onOpen,
}: {
  b: Booking;
  user: User;
  now: number;
  selected: boolean;
  onOpen: (id: string, mode?: Mode) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function quick(to: BookingStatus) {
    setBusy(true);
    setFailed(false);
    try {
      await changeBookingStatus(user, b.id, b.status, to);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const next =
    b.status === 'new'
      ? { label: 'Confirm', title: 'You called the customer and the booking is on', run: () => quick('confirmed') }
      : b.status === 'confirmed'
        ? { label: 'Assign driver', title: 'Choose a driver', run: () => onOpen(b.id, 'assign') }
        : b.status === 'assigned'
          ? { label: 'Complete', title: 'The trip is done', run: () => quick('completed') }
          : null;

  return (
    <tr
      onClick={() => onOpen(b.id)}
      className={cn(
        'hover:bg-surface cursor-pointer align-top',
        b.status === 'new' && 'bg-accent-subtle/50',
        b.status === 'cancelled' && 'text-fg-subtle',
        selected && 'bg-surface',
      )}
    >
      <td className="px-3 py-2.5 font-semibold whitespace-nowrap tabular">
        <span className={cn('border-l-[3px] pl-2', b.package === 'medical-emergency' ? 'border-error' : 'border-transparent')}>
          {refLabel(b, now)}
        </span>
      </td>
      <td className="px-3 py-2.5">
        <BookingPill status={b.status} />
      </td>
      <td className="px-3 py-2.5">
        <div className="font-medium">{b.name}</div>
        <a
          href={`tel:+91${b.phone}`}
          onClick={(e) => e.stopPropagation()}
          className="text-fg-subtle hover:text-accent-text text-xs whitespace-nowrap tabular"
        >
          {prettyPhone(b.phone)}
        </a>
        {b.isReturning && <span className="text-fg-subtle ml-1.5 text-xs">· returning</span>}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">{b.city}</td>
      <td className="px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {packageName(b.package)}
          {b.package === 'medical-emergency' && <PriorityTag />}
        </div>
      </td>
      <td className="max-w-[16rem] px-3 py-2.5">
        <div className="line-clamp-2" title={b.pickup}>
          {b.pickup}
        </div>
        {b.pickupGeo && <PickupMapLink geo={b.pickupGeo} />}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">{formatPreferred(b.preferredTime)}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">{b.assignedDriver?.name ?? <span className="text-fg-subtle">—</span>}</td>
      <td className="text-fg-muted px-3 py-2.5 whitespace-nowrap" title={formatDateTime(b.createdAt)}>
        {timeAgo(b.createdAt, now)}
      </td>
      <td className="px-3 py-2 text-right whitespace-nowrap">
        {next && (
          <button
            type="button"
            title={failed ? 'Could not save – check your internet' : next.title}
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              next.run();
            }}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:opacity-60',
              failed
                ? 'bg-error-subtle text-error'
                : b.status === 'new'
                  ? 'bg-accent text-ink hover:bg-accent-hover'
                  : 'border-border-strong bg-bg hover:bg-surface border',
            )}
          >
            {busy && <Spinner className="size-3" />}
            {failed ? 'Retry' : next.label}
          </button>
        )}
      </td>
    </tr>
  );
}

/* --------------------------------------------------------------- blocking */

/**
 * For spam or abuse: stop this number from booking or applying again (website
 * and app). Two steps on purpose, with a reason, and undoable.
 */
/** No price agreed on the call yet: what the site's prices say (the robot offers it to drivers at this). */
function EstimateLine({ b }: { b: Booking }) {
  const est = estimateOf(b, settings.prices);
  if (!est.amount) return null;
  return (
    <Detail label="Estimated price" wide>
      {rupees(est.amount)} ({estimateBasisText(est, settings.prices, rupeeRange)})
    </Detail>
  );
}

function BlockNumber({ phone, user }: { phone: string; user: User }) {
  const [blocked, setBlocked] = useState<boolean | null>(null);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    isPhoneBlocked(phone)
      .then((v) => alive && setBlocked(v))
      .catch(() => alive && setBlocked(false));
    return () => {
      alive = false;
    };
  }, [phone]);

  async function run(action: () => Promise<void>, next: boolean) {
    setBusy(true);
    setErr('');
    try {
      await action();
      setBlocked(next);
      setAsking(false);
      setReason('');
    } catch {
      setErr('Could not save. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (blocked === null) return null;
  return (
    <div className="border-border mt-5 border-t pt-5">
      <SectionTitle>Spam or abuse</SectionTitle>
      {blocked ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-error text-sm font-semibold">{prettyPhone(phone)} is blocked from booking and applying.</p>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => unblockPhone(phone), false)}>
            Unblock
          </Button>
        </div>
      ) : asking ? (
        <div className="grid gap-2">
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why? e.g. fake bookings, abusive calls"
            maxLength={200}
            aria-label="Reason for blocking"
          />
          <div className="flex gap-2">
            <Button size="sm" disabled={busy} onClick={() => run(() => blockPhone(user, phone, reason), true)}>
              Block {prettyPhone(phone)}
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => setAsking(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="secondary" onClick={() => setAsking(true)}>
          Block this number
        </Button>
      )}
      {err && <p className="text-error mt-2 text-sm">{err}</p>}
    </div>
  );
}

/* ------------------------------------------------------- tell the customer */

/**
 * One tap opens WhatsApp to the customer with the driver's name, the trip
 * time and DriveBuddy's number already typed — press Send (never the
 * driver's number: 25 Nov 2026). Free; no WhatsApp Business API needed.
 */
function TellCustomer({ b }: { b: Booking }) {
  const driver = b.assignedDriver;
  if (!driver) return null;
  const phone = String(b.phone ?? '').replace(/\D/g, '').slice(-10);
  const link = (lang: MessageLanguage) => {
    const text = driverAssignedMessage(
      {
        customerName: b.name,
        bookingRef: b.ref ?? '',
        driverName: driver.name,
        when: formatPreferred(b.preferredTime),
        pickup: b.pickup,
        helpPhone: prettyPhone(site.phone),
      },
      lang,
    );
    return `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
  };
  const cls =
    'border-border-strong bg-bg hover:bg-surface inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold';
  return (
    <div className="bg-accent-subtle border-accent-border rounded-xl border p-3">
      <p className="text-sm font-semibold">Tell the customer their driver is coming</p>
      <p className="text-fg-subtle mt-0.5 text-xs">Opens WhatsApp with the driver’s name, number and time typed in. You press Send.</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <a href={link('en')} target="_blank" rel="noopener noreferrer" className={cls}>
          <WhatsappIcon className="size-4" />
          English
        </a>
        <a href={link('hi')} target="_blank" rel="noopener noreferrer" className={cls}>
          <WhatsappIcon className="size-4" />
          हिंदी
        </a>
      </div>
    </div>
  );
}

/**
 * After the trip: one tap opens WhatsApp with a Google review request and the
 * link for the booking's city (site-settings.ts → google.cityReviews) — press
 * Send. The alerts robot sends it by itself once its review template is set up.
 */
function AskForReview({ b }: { b: Booking }) {
  const phone = String(b.phone ?? '').replace(/\D/g, '').slice(-10);
  const link = (lang: MessageLanguage) =>
    `https://wa.me/91${phone}?text=${encodeURIComponent(reviewRequestMessage({ customerName: b.name, city: b.city, siteUrl: site.url }, lang))}`;
  const cls =
    'border-border-strong bg-bg hover:bg-surface inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold';
  return (
    <div className="bg-accent-subtle border-accent-border rounded-xl border p-3">
      <p className="text-sm font-semibold">Ask for a Google review</p>
      <p className="text-fg-subtle mt-0.5 text-xs">
        Ask every customer, happy or not — Google does not allow asking only happy ones.
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <a href={link('en')} target="_blank" rel="noopener noreferrer" className={cls}>
          <WhatsappIcon className="size-4" />
          English
        </a>
        <a href={link('hi')} target="_blank" rel="noopener noreferrer" className={cls}>
          <WhatsappIcon className="size-4" />
          हिंदी
        </a>
      </div>
    </div>
  );
}

/** id → number from the drivers list: a driver ref's number (on the ref while bookings still carry it). */
function driverPhoneLookup(drivers: Driver[]) {
  const byId = new Map(drivers.map((d) => [d.id, d.phone]));
  return (d?: DriverRef | null) => (d ? d.phone || byId.get(d.id) || '' : '');
}

/* --------------------------------------------------------------- the drawer */

export type Mode = null | 'assign' | 'cancel';

function BookingDetail({
  b,
  user,
  drivers,
  allDrivers,
  phoneOf,
  now,
  initialMode,
  onClose,
}: {
  b: Booking;
  user: User;
  drivers: Driver[];
  allDrivers: Driver[];
  phoneOf: (d?: DriverRef | null) => string;
  now: number;
  initialMode: Mode;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [driverId, setDriverId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [offer, setOffer] = useState<Offer | null | undefined>(undefined);

  useEffect(() => {
    let off: (() => void) | undefined;
    let alive = true;
    void watchOffer(b.id, setOffer).then((u) => (alive ? (off = u) : u()));
    return () => {
      alive = false;
      off?.();
    };
  }, [b.id]);

  async function run(to: BookingStatus, opts: Parameters<typeof changeBookingStatus>[4] = {}) {
    setBusy(true);
    setErr('');
    try {
      await changeBookingStatus(user, b.id, b.status, to, opts);
      // Confirmed: the robot offers fixed-price jobs to drivers — now, not at its next minute.
      if (to === 'confirmed') pingAlerts();
      // Keep the job offer in step: assigned by hand or cancelled → no longer
      // open to drivers; completed → the driver who took it can be paid.
      const otherDriver = opts.driver && offer?.takenBy && opts.driver.id !== offer.takenBy.id;
      if (offer?.status === 'open' && (to === 'cancelled' || opts.driver)) await withdrawOffer(user, b.id).catch(() => {});
      else if (offer?.status === 'taken' && (to === 'cancelled' || otherDriver)) await withdrawOffer(user, b.id).catch(() => {});
      else if (offer?.status === 'taken' && (to === 'completed' || to === 'confirmed'))
        await markOfferDone(user, b.id, to === 'completed').catch(() => {});
      setMode(null);
      setReason('');
    } catch {
      setErr('Could not save. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  const greeting = `Hi ${b.name}, this is DriveBuddy about your booking${b.ref ? ` ${b.ref}` : ''}. `;

  return (
    <>
      <DrawerHeader onClose={onClose}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-xl font-bold tabular">{refLabel(b, now)}</h2>
          <BookingPill status={b.status} />
          {b.package === 'medical-emergency' && <PriorityTag />}
        </div>
        <p className="text-fg-subtle mt-1 text-sm">
          Booked {formatDateTime(b.createdAt)} · {timeAgo(b.createdAt, now)}
        </p>
      </DrawerHeader>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <p className="text-lg font-semibold">{b.name}</p>
        <p className="text-fg-muted tabular">{prettyPhone(b.phone)}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <ContactButtons phone={b.phone} text={greeting} />
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3">
          <Detail label="Package">{packageName(b.package)}</Detail>
          <Detail label="City">{b.city}</Detail>
          {!b.quote && <EstimateLine b={b} />}
          <Detail label="Pickup" wide>
            {b.pickup}
            {b.pickupGeo && (
              <span className="mt-1 block">
                <PickupMapLink geo={b.pickupGeo} long />
              </span>
            )}
          </Detail>
          <Detail label="Trip time">{formatPreferred(b.preferredTime)}</Detail>
          {b.trip && (
            <Detail label="Trip" wide>
              {tripSummary(b.trip, b.city)}
            </Detail>
          )}
          <Detail label="Customer">
            {b.isReturning ? 'Returning' : 'New'}
            {b.customerUid ? ' · logged in' : ''}
          </Detail>
          {b.notes && (
            <Detail label="Customer's notes" wide>
              {b.notes}
            </Detail>
          )}
          {b.assignedDriver && (
            <Detail label="Driver" wide>
              {b.assignedDriver.name}
              {phoneOf(b.assignedDriver) && (
                <>
                  {' '}
                  ·{' '}
                  <a href={`tel:+91${phoneOf(b.assignedDriver)}`} className="text-accent-text font-semibold tabular">
                    {prettyPhone(phoneOf(b.assignedDriver))}
                  </a>
                </>
              )}
              {b.driverCard && <span className="text-fg-subtle block text-xs">The customer sees his card (no number) and calls DriveBuddy.</span>}
            </Detail>
          )}
          {(b.driverChangeRequest || (b.driverChanges ?? 0) > 0) && (
            <Detail label="Change driver (customer)" wide>
              {b.driverChangeRequest
                ? `Asked ${formatDateTime(b.driverChangeRequest.at)}${b.driverChangeRequest.reason ? ` — “${b.driverChangeRequest.reason}”` : ''} · the robot offers it to other drivers within a minute.`
                : ''}
              {(b.driverChanges ?? 0) > 0 && (
                <span className="block">
                  Changed {b.driverChanges} of {DRIVER_CHANGES_MAX} times
                  {b.changedDrivers?.length
                    ? ` (${b.changedDrivers.map((id) => allDrivers.find((d) => d.id === id)?.name ?? id).join(', ')} — never offered it again, no strike)`
                    : ''}
                  .
                </span>
              )}
            </Detail>
          )}
          {b.status === 'assigned' && b.assignedDriver && (
            <div className="col-span-2">
              <TellCustomer b={b} />
            </div>
          )}
          {b.status === 'completed' && (
            <div className="col-span-2">
              <AskForReview b={b} />
            </div>
          )}
          {b.status === 'cancelled' && b.cancelReason && (
            <Detail label="Cancelled because" wide>
              {b.cancelReason}
            </Detail>
          )}
        </dl>

        <AppActivity b={b} user={user} />

        {err && (
          <Alert tone="error" className="mt-5">
            {err}
          </Alert>
        )}

        <div className="border-border mt-5 border-t pt-5">
          <SectionTitle>Update</SectionTitle>
          {mode === 'assign' ? (
            <div className="flex flex-col gap-2">
              <Select value={driverId} onChange={(e) => setDriverId(e.target.value)} aria-label="Choose a driver">
                <option value="">{drivers.length ? 'Choose an active driver…' : 'No active drivers – activate one in the Drivers tab'}</option>
                {[...drivers]
                  .sort((x, y) => Number(y.city === b.city) - Number(x.city === b.city))
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} · {d.city} · {prettyPhone(d.phone)}
                    </option>
                  ))}
              </Select>
              <div className="flex gap-2">
                <Button
                  disabled={!driverId}
                  loading={busy}
                  onClick={() => {
                    const d = drivers.find((x) => x.id === driverId);
                    if (d) run('assigned', { driver: { id: d.id, name: d.name, phone: d.phone } });
                  }}
                >
                  Assign
                </Button>
                <Button variant="ghost" onClick={() => setMode(null)}>
                  Back
                </Button>
              </div>
            </div>
          ) : mode === 'cancel' ? (
            <div className="flex flex-col gap-2">
              <Input
                placeholder="Reason (the customer sees this)"
                value={reason}
                maxLength={200}
                onChange={(e) => setReason(e.target.value)}
                aria-label="Cancellation reason"
              />
              <div className="flex gap-2">
                <Button variant="secondary" loading={busy} onClick={() => run('cancelled', { cancelReason: reason.trim() })}>
                  Cancel booking
                </Button>
                <Button variant="ghost" onClick={() => setMode(null)}>
                  Back
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {b.status === 'new' && (
                <Button loading={busy} onClick={() => run('confirmed')}>
                  Confirm – I called them
                </Button>
              )}
              {(b.status === 'confirmed' || b.status === 'new') && (
                <Button variant={b.status === 'confirmed' ? 'primary' : 'outline'} onClick={() => setMode('assign')}>
                  Assign driver
                </Button>
              )}
              {b.status === 'assigned' && (
                <>
                  <Button loading={busy} onClick={() => run('completed')}>
                    Mark completed
                  </Button>
                  <Button variant="outline" onClick={() => setMode('assign')}>
                    Change driver
                  </Button>
                </>
              )}
              {OPEN.includes(b.status) && (
                <Button variant="ghost" onClick={() => setMode('cancel')}>
                  Cancel…
                </Button>
              )}
              {(b.status === 'completed' || b.status === 'cancelled') && (
                <Button variant="outline" loading={busy} onClick={() => run('confirmed', { note: 'Reopened' })}>
                  Reopen
                </Button>
              )}
            </div>
          )}
        </div>

        <OfferPanel key={`offer-${b.id}-${offer?.status ?? 'none'}`} b={b} offer={offer} user={user} takerPhone={phoneOf(offer?.takenBy)} />

        {isTripPackage(b.package) && <QuoteCalculator key={b.id} b={b} user={user} />}
        {isTripPackage(b.package) && b.status !== 'cancelled' && <TripClock key={`clock-${b.id}`} b={b} user={user} driverPhone={phoneOf(b.assignedDriver)} />}
        {b.package === 'one-way-drop' && <ReturnTrains key={`trains-${b.id}`} b={b} user={user} />}

        <div className="border-border mt-5 border-t pt-5">
          <SectionTitle>History &amp; internal notes</SectionTitle>
          <History bookingId={b.id} user={user} />
        </div>

        <BlockNumber phone={b.phone} user={user} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ history */

type Event = { id: string; type: string; from: string | null; to: string | null; note: string; by: string; at?: Date };

const statusLabel = (s: string | null) => (s ? (BOOKING_STATUS[s as BookingStatus]?.label ?? s) : '');

function History({ bookingId, user }: { bookingId: string; user: User }) {
  const [events, setEvents] = useState<Event[] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let off: (() => void) | undefined;
    (async () => {
      const [app, fs] = await Promise.all([getFirebaseApp(), import('firebase/firestore')]);
      const q = fs.query(fs.collection(fs.getFirestore(app), 'bookings', bookingId, 'events'), fs.orderBy('at', 'asc'));
      off = fs.onSnapshot(q, (snap) =>
        setEvents(snap.docs.map((d) => ({ ...(d.data() as Omit<Event, 'id'>), id: d.id, at: toDate(d.data().at) }))),
      );
    })();
    return () => off?.();
  }, [bookingId]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    try {
      await addBookingNote(user, bookingId, note);
      setNote('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {!events ? (
        <Spinner className="size-4" />
      ) : events.length === 0 ? (
        <p className="text-fg-subtle text-sm">No history yet.</p>
      ) : (
        <ol className="border-border flex flex-col gap-3 border-l-2 pl-4">
          {events.map((ev) => (
            <li key={ev.id} className="text-sm">
              <p className="font-semibold">
                {ev.type === 'created'
                  ? 'Booking received'
                  : ev.type === 'note'
                    ? 'Note'
                    : ev.type === 'quote'
                      ? 'Price agreed (admins only)'
                      : ev.type === 'bill'
                        ? 'Final bill saved (admins only)'
                        : `${statusLabel(ev.from)} → ${statusLabel(ev.to)}`}
              </p>
              {ev.note && <p className="text-fg-muted">{ev.note}</p>}
              <p className="text-fg-subtle text-xs">
                {formatDateTime(ev.at)} · {ev.by === 'system' ? 'website' : ev.by === 'robot' ? 'the robot (automatic)' : ev.by}
              </p>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={save} className="mt-4 flex gap-2">
        <Input
          placeholder="Internal note (only admins see it)"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
          aria-label="Internal note"
        />
        <Button type="submit" variant="outline" loading={busy} disabled={!note.trim()}>
          Add
        </Button>
      </form>
    </div>
  );
}

/** The customer's pinned pickup spot, opening Google Maps (for the team and the driver). */
function PickupMapLink({ geo, long = false }: { geo: PickupGeo; long?: boolean }) {
  return (
    <a
      href={mapsLink(geo)}
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent-text text-xs font-semibold underline underline-offset-2"
    >
      {long ? `Open the pinned spot in Google Maps (${accuracyText(geo)})` : 'Map'}
    </a>
  );
}

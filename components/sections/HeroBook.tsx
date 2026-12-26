import Link from 'next/link';

import { ArrowRightIcon, ClockIcon, NoAlcoholIcon, ShieldIcon } from '@/components/icons';
import { BookCard, OTHER } from '@/components/sections/BookCard';
import { bookHref, bookingText } from '@/lib/booking-text';
import { priceText } from '@/lib/settings';
import type { Lang } from '@/lib/when';

const words = {
  en: {
    line: 'A verified driver for your own car, usually with you in about 30 minutes.',
    ahead: 'A verified driver for your own car. Please book a few hours ahead.',
    cta: 'Book a driver',
    from: `from ${priceText.startingFrom}`,
    boxes: ['Police verified', 'Zero alcohol', 'About 30\u00a0min'],
    /** Where 30 minutes is not the promise: trips, weddings, monthly, far towns. */
    open: 'Open 24/7',
  },
  hi: {
    line: 'आपकी अपनी कार के लिए वेरिफ़ाइड ड्राइवर, आमतौर पर करीब 30 मिनट में।',
    ahead: 'आपकी अपनी कार के लिए वेरिफ़ाइड ड्राइवर। कृपया कुछ घंटे पहले बुक करें।',
    cta: 'ड्राइवर बुक करें',
    from: `${priceText.startingFrom} से`,
    boxes: ['पुलिस वेरिफ़ाइड', 'शराब पर रोक', 'करीब 30\u00a0मिनट'],
    open: '24 घंटे चालू',
  },
};
const boxIcons = [ShieldIcon, NoAlcoholIcon, ClockIcon];

/** The customer's own car, not a taxi: never yellow. */
function Car() {
  return (
    <svg viewBox="0 0 400 112" aria-hidden="true" className="block w-full">
      <defs>
        <linearGradient id="car-beam">
          <stop stopColor="#ffc53d" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffc53d" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="car-body" x2="0" y2="1">
          <stop stopColor="#3a3733" />
          <stop offset="1" stopColor="#141210" />
        </linearGradient>
      </defs>
      <path d="M318 60 400 44v52l-82-24z" fill="url(#car-beam)" />
      <path
        d="M14 74q1-18 26-23l34-5q24-25 64-27h58q34 2 60 27l40 6q24 5 26 24v6q0 6-7 6h-24a24 24 0 0 0-48 0H107a24 24 0 0 0-48 0H22q-8 0-8-8z"
        fill="url(#car-body)"
      />
      <path d="M89 46q18-18 49-19h26v19zM173 27h22q27 2 47 19h-69z" fill="#c9d3da" />
      <path d="M168 52v32" stroke="#0c0a09" strokeOpacity=".5" />
      <rect x="180" y="56" width="16" height="3" rx="1.5" fill="#8f8983" />
      <path d="m306 58q10 1 13 8l-12 1z" fill="#ffc53d" />
      <rect x="14" y="62" width="9" height="7" rx="2" fill="#e5484d" />
      {[83, 267].map((x) => (
        <g key={x}>
          <circle cx={x} cy="88" r="17" fill="#0c0a09" />
          <circle cx={x} cy="88" r="9" fill="none" stroke="#d9d4ca" strokeWidth="2.5" />
        </g>
      ))}
      <path d="M0 106.5h400" stroke="#18181b" strokeWidth="3" />
    </svg>
  );
}

/**
 * The first screen's way to book. On a phone one big button: the hours and
 * their prices are the next page's question (/book/), as the owner asked on
 * 27 Dec 2026. Beside the text on a computer: every price at once (BookCard).
 */
export function HeroBook({
  lang = 'en',
  city,
  first,
  note,
  line = words[lang][note ? 'ahead' : 'line'],
  cardClass = 'bg-ink',
}: {
  lang?: Lang;
  city?: string;
  /** The package this page is about. */
  first?: string;
  /** For towns that book ahead: the card's line about the time and travel charge. */
  note?: string;
  /** The short text over the car; '' for none. */
  line?: string;
  cardClass?: string;
}) {
  const w = words[lang];
  // A far town's price can carry a travel charge: told on the call.
  const price = first ? bookingText[lang].tiles[OTHER[first] ?? first]?.[1] : !note && w.from;
  return (
    <>
      <div className="max-w-md lg:hidden">
        {line && <p className="text-fg-muted text-[1.0625rem] leading-normal">{line}</p>}
        <div className="mt-3">
          <Car />
        </div>
        <Link
          href={`${bookHref({ pkg: first, city, lang })}${first === 'monthly-basic' ? '&plan=ask' : ''}`}
          rel={city && 'nofollow'}
          className="text-ink to-accent mt-5 flex h-15 items-center justify-between rounded-2xl bg-linear-to-br from-[#ffb629] px-5 text-lg font-bold shadow-[0_10px_24px_rgb(245_158_11/0.32)] active:translate-y-px"
        >
          {w.cta}
          <span className="flex items-center gap-2.5 text-[0.9375rem] font-semibold">
            {price}
            <ArrowRightIcon className="size-5" />
          </span>
        </Link>
        <ul className="mt-3.5 grid grid-cols-3 gap-2">
          {w.boxes.map((label, i) => {
            const BoxIcon = boxIcons[i]!;
            return (
              <li
                key={label}
                className="text-fg rounded-xl border border-[#f1e2c0] bg-white p-3 text-sm leading-snug font-semibold"
              >
                <BoxIcon className="text-accent-text mb-1.5 size-5" />
                {i === 2 && (note || (first && first !== 'medical-emergency')) ? w.open : label}
              </li>
            );
          })}
        </ul>
      </div>
      <BookCard lang={lang} city={city} first={first} note={note} className={`${cardClass} max-lg:hidden`} />
    </>
  );
}

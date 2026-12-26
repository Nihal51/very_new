import Link from 'next/link';

import { ArrowRightIcon, ClockIcon, NoAlcoholIcon, PhoneIcon, ShieldIcon } from '@/components/icons';
import { BookCard, OTHER } from '@/components/sections/BookCard';
import { ButtonAnchor } from '@/components/ui/Button';
import { bookHref, bookingText } from '@/lib/booking-text';
import { priceText } from '@/lib/settings';
import { formatPhone, site, telHref } from '@/lib/site';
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

/** The customer's own car, not a taxi: never yellow. It drives up once and stops (globals.css, car-*). */
function Car() {
  return (
    <svg viewBox="-22 0 444 120" aria-hidden="true" className="block w-full">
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
      <path d="M-22 106.5h444" stroke="#18181b" strokeWidth="3" />
      <path d="M-22 115h444" stroke="#d9a441" strokeWidth="3" strokeDasharray="28 20" className="animate-car-road" />
      <g className="animate-car-in">
        <path d="M-18 40h22M-22 58h26M-14 76h18" stroke="#c9b48a" strokeWidth="2.5" strokeLinecap="round" opacity="0" className="animate-car-wind" />
        <g className="animate-car-bob">
          <path d="M318 60 400 44v52l-82-24z" fill="url(#car-beam)" className="animate-car-lights" />
          <path
            d="M14 74q1-18 26-23l34-5q24-25 64-27h58q34 2 60 27l40 6q24 5 26 24v6q0 6-7 6h-24a24 24 0 0 0-48 0H107a24 24 0 0 0-48 0H22q-8 0-8-8z"
            fill="url(#car-body)"
          />
          <path d="M89 46q18-18 49-19h26v19zM173 27h22q27 2 47 19h-69z" fill="#c9d3da" />
          <path d="M168 52v32" stroke="#0c0a09" strokeOpacity=".5" />
          <rect x="180" y="56" width="16" height="3" rx="1.5" fill="#8f8983" />
          <path d="m306 58q10 1 13 8l-12 1z" fill="#ffc53d" />
          <rect x="14" y="62" width="9" height="7" rx="2" fill="#e5484d" />
        </g>
        {[83, 267].map((x) => (
          <g key={x} className="animate-car-wheel origin-center [transform-box:fill-box]">
            <circle cx={x} cy="88" r="17" fill="#0c0a09" />
            <circle cx={x} cy="88" r="10" fill="#d9d4ca" />
            <path d={`M${x} 79v18M${x - 7.8} 83.5l15.6 9M${x + 7.8} 83.5l-15.6 9`} stroke="#4a4640" strokeWidth="2.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * The first screen's way to book. On a phone two big buttons, book and
 * call: the hours and their prices are the next page's question (/book/), as the owner asked on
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
        {/* The road runs from edge to edge of the phone. */}
        <div className="-mx-5 mt-3 overflow-hidden">
          <Car />
        </div>
        <Link
          href={`${bookHref({ pkg: first, city, lang })}${first === 'monthly-basic' ? '&plan=ask' : ''}`}
          rel={city && 'nofollow'}
          className="text-ink to-accent mt-4 flex h-15 items-center justify-between rounded-2xl bg-linear-to-br from-[#ffb629] px-5 text-lg font-bold shadow-[0_10px_24px_rgb(245_158_11/0.32)] active:translate-y-px"
        >
          {w.cta}
          <span className="flex items-center gap-2.5 text-[0.9375rem] font-semibold">
            {price}
            <ArrowRightIcon className="size-5" />
          </span>
        </Link>
        {/* Many customers only call: the number itself, as big as the booking button. */}
        <ButtonAnchor href={telHref} variant="outline" size="lg" fullWidth className="mt-2.5 rounded-2xl!">
          <PhoneIcon className="text-accent-text size-5" />
          <span className="tabular">{formatPhone(site.phone)}</span>
        </ButtonAnchor>
        <ul className="mt-3 grid grid-cols-3 gap-2">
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

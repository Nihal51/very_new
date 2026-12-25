import Link from 'next/link';

import { ArrowRightIcon } from '@/components/icons';
import { bookHref, bookingText } from '@/lib/booking-text';
import type { Lang } from '@/lib/when';

/** What most people book on the website; the rest is one tap further, on the booking page. */
const TOP = { '3-hours-600': '3-hours-600', 'local-full-day': 'local-full-day', outside: 'outstation', monthly: 'monthly-basic' };

const words = {
  en: { more: '1 hour, 12 hours, night: see all', trust: 'Police-verified drivers. No payment now.' },
  hi: { more: '1 घंटा, 12 घंटे, रात: सब देखें', trust: 'पुलिस वेरिफ़ाइड ड्राइवर। अभी कोई पेमेंट नहीं।' },
};

/** Booking starts in the hero: one question, four prices, each a link to the form with the choice made. */
export function BookTiles({ lang = 'en' }: { lang?: Lang }) {
  const t = bookingText[lang];
  return (
    <div id="book" className="scroll-mt-24">
      <p className="font-display text-lg font-semibold">{t.tripTitle}</p>
      <ul className="mt-3 grid grid-cols-2 gap-2.5">
        {Object.entries(TOP).map(([tile, pkg]) => {
          const [title, price] = t.tiles[tile]!;
          return (
            <li key={tile}>
              <Link
                href={`${bookHref({ pkg, lang })}${tile === 'monthly' ? '&plan=ask' : ''}`}
                className="hover:border-accent bg-ink-soft flex h-full min-h-18 flex-col justify-center rounded-xl border border-white/45 px-3.5 py-3 transition-[border-color,scale] duration-150 active:scale-[0.98]"
              >
                <span className="leading-snug font-semibold">{title}</span>
                <span className="text-accent tabular mt-0.5 text-sm font-semibold">{price}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href={bookHref({ lang })} className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
        {words[lang].more}
        <ArrowRightIcon className="size-4" />
      </Link>
      <p className="text-sm text-white/70">{words[lang].trust}</p>
    </div>
  );
}

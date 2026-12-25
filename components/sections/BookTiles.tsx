import Link from 'next/link';

import { bookHref, bookingText } from '@/lib/booking-text';
import type { Lang } from '@/lib/when';

/** What most people book on the website; the rest is on the booking page. */
const TOP = { '3-hours-600': '3-hours-600', 'local-full-day': 'local-full-day', outside: 'outstation', monthly: 'monthly-basic' };

const words = {
  en: { more: '1 hour or 12 hours', trust: 'Police-verified drivers. No payment now.' },
  hi: { more: '1 घंटा या 12 घंटे', trust: 'पुलिस वेरिफ़ाइड ड्राइवर। अभी कोई पेमेंट नहीं।' },
};

const row =
  'bg-ink-border active:bg-accent active:text-ink flex min-h-14 items-center justify-between gap-3 rounded-xl px-4 py-2 text-lg font-semibold transition-colors duration-100 hover:bg-white/20';

/** Booking starts in the hero: one question, and each answer is a link to the next one on the booking page. */
export function BookTiles({ lang = 'en' }: { lang?: Lang }) {
  const t = bookingText[lang];
  return (
    <div id="book" className="scroll-mt-24">
      <p className="text-xl leading-snug font-bold sm:text-[1.375rem]">{t.tripTitle}</p>
      <ul className="mt-3 grid gap-2">
        {Object.entries(TOP).map(([tile, pkg]) => {
          const [title, price] = t.tiles[tile]!;
          return (
            <li key={tile}>
              <Link href={`${bookHref({ pkg, lang })}${tile === 'monthly' ? '&plan=ask' : ''}`} className={row}>
                {title}
                <span className="tabular text-accent shrink-0">{price}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <Link href={bookHref({ lang })} className={row}>
            {words[lang].more}
          </Link>
        </li>
      </ul>
      <p className="mt-3 text-white/75">{words[lang].trust}</p>
    </div>
  );
}

import Link from 'next/link';

import { ArrowRightIcon } from '@/components/icons';
import { bookHref, bookingText } from '@/lib/booking-text';
import { cn } from '@/lib/cn';
import type { Lang } from '@/lib/when';

/** The booking's first question; each answer opens the form at its next one. */
const HOURS = ['1-hour-300', '3-hours-600', 'local-full-day', 'local-12-hours'];
/** The other choices: their words in bookingText.tiles, by package. */
const OTHER: Record<string, string> = { outstation: 'outside', 'one-way-drop': 'oneway', 'monthly-basic': 'monthly' };
const tile =
  'flex h-full rounded-xl border border-white/10 bg-white/[0.06] px-3 transition-colors duration-150 hover:border-accent hover:bg-accent/15 active:bg-accent/25 sm:px-4';

/**
 * The booking itself, with every price: on the first screen of the home page
 * and of every city, town and service page.
 */
export function BookCard({
  lang = 'en',
  city,
  first,
  note,
  className,
}: {
  lang?: Lang;
  /** Already chosen in the form. */
  city?: string;
  /** The package this page is about: shown first, across the card. */
  first?: string;
  /** Instead of the line about the night charge. */
  note?: string;
  className?: string;
}) {
  const t = bookingText[lang];
  const rest = [...HOURS, ...Object.keys(OTHER)].filter((pkg) => pkg !== first);
  return (
    <div className={cn('border-ink-border text-fg-inverse rounded-2xl border p-4 shadow-lg sm:p-7', className)}>
      <p className="font-display text-xl font-semibold sm:text-2xl">{t.tripTitle}</p>
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5">
        {[...(first ? [first] : []), ...rest].map((pkg) => {
          const [name, price] = t.tiles[OTHER[pkg] ?? pkg]!;
          const wide = pkg === first || (rest.length % 2 === 1 && pkg === rest.at(-1));
          return (
            <li key={pkg} className={wide ? 'col-span-2' : undefined}>
              <Link
                href={`${bookHref({ pkg, city, lang })}${pkg === 'monthly-basic' ? '&plan=ask' : ''}`}
                // One page to Google: /book/, linked from the menu.
                rel={city && 'nofollow'}
                className={cn(tile, wide ? 'min-h-13 items-center justify-between' : 'min-h-18 flex-col justify-center', pkg === first && 'border-accent! bg-accent/15!')}
              >
                {HOURS.includes(pkg) ? (
                  <>
                    <span className="text-[0.9375rem] text-white/75">{name}</span>
                    <span className="tabular font-display text-accent text-2xl font-semibold">{price}</span>
                  </>
                ) : (
                  <>
                    <span className="font-semibold">{name}</span>
                    <span className="flex items-center justify-between gap-2 text-sm text-white/70">
                      {price}
                      <ArrowRightIcon className="text-accent size-4 shrink-0" />
                    </span>
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-white/65">
        {note ?? t.nightNote} · {t.noPayment}
      </p>
    </div>
  );
}

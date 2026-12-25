import Link from 'next/link';

import { Container } from '@/components/ui/Section';
import { bookHref, bookingText } from '@/lib/booking-text';
import { cityListHi } from '@/lib/content-hi';
import { site } from '@/lib/site';
import type { Lang } from '@/lib/when';

const words = {
  en: {
    slogan: ['Your car.', 'Our driver.'],
    where: `Driver service in ${site.region}: Raipur, Bhilai, Durg & Bilaspur`,
    prices: 'All prices',
    trust: 'Police-verified drivers. Pay after the trip.',
  },
  hi: {
    slogan: ['आपकी कार।', 'हमारा ड्राइवर।'],
    where: `छत्तीसगढ़ में ड्राइवर सेवा: ${cityListHi}`,
    prices: 'सभी कीमतें',
    trust: 'पुलिस वेरिफ़ाइड ड्राइवर। पेमेंट ट्रिप के बाद।',
  },
};

/** The hours two by two, then the two longer jobs; each opens the booking form at its next question. */
const HOURS = ['1-hour-300', '3-hours-600', 'local-full-day', 'local-12-hours'];
const LONG = { outside: 'pkg=outstation', monthly: 'pkg=monthly-basic&plan=ask' };
const tile = 'bg-surface-hover hover:bg-accent active:bg-accent rounded-xl px-4 font-semibold transition-colors duration-100';

/**
 * The home page's first screen, in English and Hindi: the slogan, the car, and
 * the booking's first question with every price. The car stands on the white
 * sheet; it drives in once.
 */
export function HomeHero({ lang = 'en' }: { lang?: Lang }) {
  const t = bookingText[lang];
  const w = words[lang];
  return (
    <section aria-labelledby="hero-heading" className="bg-ink text-fg-inverse overflow-hidden lg:py-16">
      <Container className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="pt-6 lg:pt-0">
          {/* The slogan carries the brand; the second line says what we sell and where, as people search for it. */}
          <h1 id="hero-heading">
            <span className="text-display-xl block">
              {w.slogan[0]} <span className="text-accent">{w.slogan[1]}</span>
            </span>
            <span className="mt-2 block text-[0.9375rem] leading-snug font-normal tracking-normal text-white/75 sm:text-lg">{w.where}</span>
          </h1>
          <Car className="mt-3 -mb-px h-24 sm:h-32 lg:mt-12 lg:h-44" />
        </div>

        <div id="book" className="bg-bg text-fg -mx-5 scroll-mt-20 rounded-t-3xl px-5 pt-5 pb-7 sm:-mx-8 sm:px-8 lg:mx-0 lg:rounded-3xl lg:p-8">
          <p className="text-xl leading-snug font-bold sm:text-[1.375rem]">{t.tripTitle}</p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {HOURS.map((pkg) => (
              <li key={pkg}>
                <Link href={bookHref({ pkg, lang })} className={`${tile} flex min-h-16 flex-col justify-center leading-snug`}>
                  <span className="text-lg">{t.tiles[pkg]![0]}</span>
                  <span className="tabular">{t.tiles[pkg]![1]}</span>
                </Link>
              </li>
            ))}
            {Object.entries(LONG).map(([id, query]) => (
              <li key={id} className="col-span-2">
                <Link href={`${bookHref({ lang })}?${query}`} className={`${tile} flex min-h-14 items-center justify-between gap-3`}>
                  <span className="text-lg">{t.tiles[id]![0]}</span>
                  <span className="tabular">{t.tiles[id]![1]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-fg-muted mt-3 text-[0.9375rem]">
            {t.nightNote} ·{' '}
            <Link href={lang === 'hi' ? '#pricing' : '/pricing/'} className="text-fg font-semibold underline underline-offset-4">
              {w.prices}
            </Link>
          </p>
          <p className="text-fg-muted text-[0.9375rem]">{w.trust}</p>
        </div>
      </Container>
    </section>
  );
}

/** Our driver in front, the owner behind. Drawn for the site; no particular make of car. */
function Car({ className }: { className?: string }) {
  const wheel = (x: number) => (
    <g transform={`translate(${x} 92)`}>
      <circle r="18" className="fill-ink" />
      <g className="motion-safe:animate-wheel">
        <circle r="15" fill="#292524" stroke="#e7e5e4" strokeWidth="2.5" />
        <path d="M0-12V12M-12 0H12" stroke="#a8a29e" strokeWidth="2.5" />
      </g>
      <circle r="4" fill="#e7e5e4" />
    </g>
  );
  return (
    <svg viewBox="0 0 330 110" aria-hidden="true" focusable="false" className={`overflow-visible ${className}`}>
      <defs>
        <linearGradient id="beam">
          <stop stopColor="#fde68a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="motion-safe:animate-drive-in">
        <path d="M262 66 330 52V104L262 78Z" fill="url(#beam)" />
        <path
          d="M12 82C10 70 17 63 34 60L72 55C90 36 106 26 132 26H160C184 26 198 37 214 55L244 61C260 65 266 72 266 84V88C266 92 263 94 259 94H14C12 92 12 87 12 82Z"
          className="fill-accent"
        />
        <path d="M86 55C97 42 108 35 126 34.5V55Z" fill="#1c1917" />
        <path d="M134 34.5H159C175 35 186 42 198 55H134Z" fill="#1c1917" />
        {/* the owner, then the driver with his cap and the wheel */}
        <g fill="#fafaf9">
          <circle cx="110" cy="46" r="5.5" />
          <path d="M100 55C101 51 105 50.5 110 50.5S119 51 120 55Z" />
          <circle cx="160" cy="45" r="5.5" />
          <path d="M149 55C150 51 155 50 160 50S169 51 171 55Z" />
        </g>
        <path d="M154 43.5C154 38 166 38 166 42.5L170 43.5V44.5H154Z" className="fill-accent" />
        <path d="M177 46 173 55" stroke="#fafaf9" strokeWidth="2" strokeLinecap="round" />
        <path d="M130 30V92M20 76H262" stroke="#b45309" strokeWidth="1.5" opacity="0.6" />
        <path d="M112 64H122M174 64H184" stroke="#7c2d12" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M252 66C260 67 263 70 264 75H252Z" fill="#fef9c3" />
        <path d="M13 70H22V77H12Z" fill="#dc2626" />
        {wheel(68)}
        {wheel(212)}
      </g>
    </svg>
  );
}

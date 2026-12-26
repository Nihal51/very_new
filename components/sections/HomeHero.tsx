import Link from 'next/link';

import { ArrowRightIcon, CertificateIcon, ClockIcon, NoAlcoholIcon, PhoneIcon, ShieldIcon, WhatsappIcon } from '@/components/icons';
import { Badge } from '@/components/ui/Badge';
import { ButtonAnchor } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';
import { bookHref, bookingText } from '@/lib/booking-text';
import { cn } from '@/lib/cn';
import { cityListHi, waMessageHi } from '@/lib/content-hi';
import { formatPhone, site, telHref, waHref } from '@/lib/site';
import type { Lang } from '@/lib/when';

const words = {
  en: {
    open: 'Available now · 24/7',
    slogan: ['Your car.', 'Our driver.'],
    where: `Driver service in ${site.region} — Raipur, Bhilai, Durg & Bilaspur`,
    lede: 'Police-verified, breath-tested, professionally trained drivers at your doorstep in about 30 minutes, 24 hours a day. You keep your own car; we take the wheel.',
    chips: ['Police verified', 'Zero alcohol policy', 'Professionally trained', '30-minute arrival'],
    pay: 'No payment now',
    message: `Hi ${site.name}, I need a driver.`,
  },
  hi: {
    open: 'अभी उपलब्ध · 24/7',
    slogan: ['आपकी कार।', 'हमारा ड्राइवर।'],
    where: `छत्तीसगढ़ में ड्राइवर सेवा — ${cityListHi}`,
    lede: 'पुलिस-वेरिफ़ाइड, ब्रेथ-टेस्टेड और प्रशिक्षित ड्राइवर, 24 घंटे — आमतौर पर लगभग 30 मिनट में आपके दरवाज़े पर। कार आपकी रहती है, ड्राइविंग हम संभालते हैं।',
    chips: ['पुलिस वेरिफ़ाइड', 'शराब पर पूरी रोक', 'प्रशिक्षित ड्राइवर', 'लगभग 30 मिनट में'],
    pay: 'अभी कोई पेमेंट नहीं',
    message: waMessageHi(),
  },
};
const chipIcons = [ShieldIcon, NoAlcoholIcon, CertificateIcon, ClockIcon];

/** The booking's first question; each answer opens the form at its next one. */
const HOURS = ['1-hour-300', '3-hours-600', 'local-full-day', 'local-12-hours'];
const LONG = { outside: 'pkg=outstation', oneway: 'pkg=one-way-drop', monthly: 'pkg=monthly-basic&plan=ask' };
const tile =
  'flex flex-col justify-center rounded-xl border border-white/10 bg-white/[0.06] px-4 transition-colors duration-150 hover:border-accent hover:bg-accent/15 active:bg-accent/25';

/**
 * The home page's first screen, in English and Hindi: the slogan, and the
 * booking itself with every price. On a phone the booking comes right after the
 * slogan; the rest of the pitch is under it, shown (Google reads the phone page).
 */
export function HomeHero({ lang = 'en' }: { lang?: Lang }) {
  const t = bookingText[lang];
  const w = words[lang];
  return (
    <section aria-labelledby="hero-heading" className="bg-ink text-fg-inverse relative overflow-hidden">
      <div aria-hidden="true" className="from-accent/20 pointer-events-none absolute -top-48 -right-24 size-[46rem] bg-radial-[closest-side] to-transparent" />
      <Container className="relative py-8 sm:py-16 lg:py-24">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-[1fr_auto_1fr] lg:gap-y-0">
          <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
            <Badge tone="onDark">
              <span className="bg-success size-1.5 rounded-full" aria-hidden="true" />
              {w.open}
            </Badge>
            {/* The slogan carries the brand; the second line says what we sell and where, as people search for it. */}
            <h1 id="hero-heading" className="mt-5 lg:mt-6">
              <span className="text-display-xl block">
                {w.slogan[0]} <span className="text-accent">{w.slogan[1]}</span>
              </span>
              <span className="text-lede mt-3 block font-semibold text-white/85 lg:mt-4">{w.where}</span>
            </h1>
          </div>

          <div
            id="book"
            className="border-ink-border bg-ink-soft/90 scroll-mt-24 rounded-2xl border p-5 shadow-lg sm:p-7 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-center"
          >
            <p className="font-display text-xl font-semibold sm:text-2xl">{t.tripTitle}</p>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5">
              {HOURS.map((id) => (
                <li key={id}>
                  <Link href={bookHref({ pkg: id, lang })} className={`${tile} min-h-18`}>
                    <span className="text-[0.9375rem] text-white/75">{t.tiles[id]![0]}</span>
                    <span className="tabular font-display text-accent text-2xl font-semibold">{t.tiles[id]![1]}</span>
                  </Link>
                </li>
              ))}
              {Object.entries(LONG).map(([id, query]) => (
                <li key={id} className={id === 'monthly' ? 'col-span-2' : undefined}>
                  <Link
                    href={`${bookHref({ lang })}?${query}`}
                    className={cn(tile, id === 'monthly' ? 'min-h-13 flex-row! items-center justify-between!' : 'min-h-18')}
                  >
                    <span className="font-semibold">{t.tiles[id]![0]}</span>
                    <span className="flex items-center justify-between gap-2 text-sm text-white/70">
                      {t.tiles[id]![1]}
                      <ArrowRightIcon className="text-accent size-4 shrink-0" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-white/65">
              {t.nightNote} · {w.pay}
            </p>
          </div>

          <div className="lg:col-start-1 lg:row-start-2">
            <p className="text-lede max-w-xl text-white/70 lg:mt-5">{w.lede}</p>
            {/* On phones Call and WhatsApp are in the bar at the bottom. */}
            <div className="mt-9 hidden flex-wrap gap-3 lg:flex">
              <ButtonAnchor href={telHref} size="lg">
                <PhoneIcon className="size-5" />
                <span className="tabular">{formatPhone(site.phone)}</span>
              </ButtonAnchor>
              <ButtonAnchor href={waHref(w.message)} target="_blank" rel="noopener noreferrer" variant="onDark" size="lg">
                <WhatsappIcon className="size-5" />
                WhatsApp
              </ButtonAnchor>
            </div>
          </div>
          <ul className="grid gap-x-8 gap-y-4 self-start sm:grid-cols-2 lg:col-start-1 lg:row-start-3 lg:mt-10">
            {w.chips.map((label, i) => {
              const ChipIcon = chipIcons[i]!;
              return (
                <li key={label} className="flex items-center gap-2.5 text-sm text-white/80">
                  <ChipIcon className="text-accent size-5 shrink-0" />
                  {label}
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </section>
  );
}

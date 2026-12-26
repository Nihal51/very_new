import { CertificateIcon, ClockIcon, NoAlcoholIcon, PhoneIcon, ShieldIcon, WhatsappIcon } from '@/components/icons';
import { HeroBook } from '@/components/sections/HeroBook';
import { Badge } from '@/components/ui/Badge';
import { ButtonAnchor } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';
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
    message: `Hi ${site.name}, I need a driver.`,
  },
  hi: {
    open: 'अभी उपलब्ध · 24/7',
    slogan: ['आपकी कार।', 'हमारा ड्राइवर।'],
    where: `छत्तीसगढ़ में ड्राइवर सेवा — ${cityListHi}`,
    lede: 'पुलिस-वेरिफ़ाइड, ब्रेथ-टेस्टेड और प्रशिक्षित ड्राइवर, 24 घंटे — आमतौर पर लगभग 30 मिनट में आपके दरवाज़े पर। कार आपकी रहती है, ड्राइविंग हम संभालते हैं।',
    chips: ['पुलिस वेरिफ़ाइड', 'शराब पर पूरी रोक', 'प्रशिक्षित ड्राइवर', 'लगभग 30 मिनट में'],
    message: waMessageHi(),
  },
};
const chipIcons = [ShieldIcon, NoAlcoholIcon, CertificateIcon, ClockIcon];

/**
 * The home page's first screen, in English and Hindi: the slogan, and the
 * booking itself with every price. On a phone the booking comes right after the
 * slogan; the rest of the pitch is under it, shown (Google reads the phone page).
 */
export function HomeHero({ lang = 'en' }: { lang?: Lang }) {
  const w = words[lang];
  return (
    <section aria-labelledby="hero-heading" className="lg:bg-ink lg:text-fg-inverse relative overflow-hidden max-lg:bg-linear-to-b max-lg:from-[#fff3d9] max-lg:to-[#fffdf9]">
      <div aria-hidden="true" className="from-accent/20 max-lg:hidden pointer-events-none absolute -top-48 -right-24 size-[46rem] bg-radial-[closest-side] to-transparent" />
      <Container className="relative py-6 sm:py-14 lg:py-24">
        <div className="grid gap-x-16 gap-y-3 lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-[1fr_auto_1fr] lg:gap-y-0">
          <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
            <Badge tone="onDark" className="max-lg:border-[#f1e2c0]! max-lg:bg-white! max-lg:text-fg!">
              <span className="bg-success size-1.5 rounded-full" aria-hidden="true" />
              {w.open}
            </Badge>
            {/* The slogan carries the brand; the second line says what we sell and where, as people search for it. */}
            <h1 id="hero-heading" className="mt-4 lg:mt-6">
              <span className="text-display-xl block max-lg:text-[clamp(2.1rem,10.2vw,2.75rem)]!">
                {w.slogan[0]} <span className="max-lg:text-accent-text lg:text-accent max-lg:block">{w.slogan[1]}</span>
              </span>
              <span className="text-lede max-lg:text-fg-muted mt-3 block font-semibold lg:mt-4 lg:text-white/85">{w.where}</span>
            </h1>
          </div>

          <div id="book" className="scroll-mt-24 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-center">
            <HeroBook lang={lang} line="" cardClass="bg-ink-soft/90" />
          </div>

          <div className="lg:col-start-1 lg:row-start-2">
            <p className="text-lede max-lg:text-fg-muted mt-4 max-w-xl lg:mt-5 lg:text-white/70">{w.lede}</p>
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
          <ul className="grid gap-x-8 gap-y-4 self-start max-lg:hidden sm:grid-cols-2 lg:col-start-1 lg:row-start-3 lg:mt-10">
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

import { ButtonAnchor } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';
import { BookTiles } from '@/components/sections/BookTiles';
import { HeroDispatch } from '@/components/sections/HeroDispatch';
import {
  CertificateIcon,
  ClockIcon,
  NoAlcoholIcon,
  PhoneIcon,
  ShieldIcon,
} from '@/components/icons';
import { formatPhone, site, telHref } from '@/lib/site';

const chips = [
  { icon: ShieldIcon, label: 'Police verified' },
  { icon: NoAlcoholIcon, label: 'Zero alcohol policy' },
  { icon: CertificateIcon, label: 'Professionally trained' },
  { icon: ClockIcon, label: 'About 30 minutes in the city' },
];

/**
 * Home hero. Ink band, single H1, and the booking itself: "How long do you need
 * a driver?" with four prices to tap (BookTiles). On a phone the tiles fit on the
 * first screen; Call and WhatsApp stay in the bar at the bottom.
 */
export function HomeHero() {
  return (
    <section aria-labelledby="hero-heading" className="bg-ink text-fg-inverse">
      <Container className="py-7 sm:py-16 lg:py-24">
        <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="max-w-3xl">
            {/* Two lines in one H1: the slogan carries the brand and stays visually
                dominant, the second line names the thing we sell and where — which
                is what a "driver service in Chhattisgarh" search is looking for. */}
            <h1 id="hero-heading">
              <span className="text-display-xl block">
                Your car. <span className="text-accent">Our driver.</span>
              </span>
              <span className="mt-2.5 block font-semibold text-white/85 sm:text-lg">
                Driver service in {site.region} — Raipur, Bhilai, Durg &amp; Bilaspur
              </span>
            </h1>

            <div className="mt-6 max-w-xl sm:mt-8">
              <BookTiles />
            </div>

            {/* On phones the call button is in the bar at the bottom. */}
            <div className="mt-6 hidden lg:block">
              <ButtonAnchor href={telHref} variant="onDark" size="lg">
                <PhoneIcon className="size-5" />
                <span className="tabular">{formatPhone(site.phone)}</span>
              </ButtonAnchor>
            </div>

            <p className="mt-8 max-w-xl text-white/70 sm:text-lg">
              Police-verified, breath-tested, professionally trained drivers, 24 hours a day. You keep your own car;
              we take the wheel.
            </p>
            <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:gap-x-9">
              {chips.map((chip) => (
                <li key={chip.label} className="flex items-center gap-2.5 text-sm text-white/80">
                  <chip.icon className="text-accent size-5 shrink-0" />
                  {chip.label}
                </li>
              ))}
            </ul>
          </div>

          {/* Desktop only: how a booking goes, in the hero's right column. */}
          <div className="hidden lg:block">
            <HeroDispatch />
          </div>
        </div>
      </Container>
    </section>
  );
}

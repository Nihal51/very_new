import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { BookingForm } from '@/components/BookingForm';
import { JsonLd } from '@/components/JsonLd';
import { HeroBook } from '@/components/sections/HeroBook';
import { ClosingCTA } from '@/components/sections/ClosingCTA';
import { PageHero } from '@/components/sections/PageHero';
import { PricingCards } from '@/components/sections/PricingCards';
import { ServicesGrid } from '@/components/sections/ServicesGrid';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { PlaceLinks, ServiceLinks } from '@/components/sections/LocalBlocks';
import { ButtonAnchor, ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container, Section } from '@/components/ui/Section';
import { BuildingIcon, ClockIcon, PhoneIcon, RouteIcon } from '@/components/icons';
import { LanguageLink } from '@/components/hi/HindiBlocks';
import { cities, faqs, getCity } from '@/lib/content';
import { localitiesOf, townsNear } from '@/lib/local-seo';
import { cityHi } from '@/lib/content-hi';
import { breadcrumbSchema, citySchema, faqSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { priceText } from '@/lib/settings';
import { formatPhone, site, telHref } from '@/lib/site';

/** Only these four slugs exist. Anything else 404s rather than rendering a shell. */
export function generateStaticParams() {
  return cities.map((city) => ({ city: city.slug }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: slug } = await params;
  const city = getCity(slug);
  if (!city) return {};

  return pageMeta({
    title: `Driver in ${city.name} — Hire a Verified Driver 24/7`,
    // Raipur keeps the text that brings 40% of all clicks; the prices are tried on the other three first (27 Dec 2026).
    description: city.isHq
      ? `Need a driver near you in ${city.name}? A police-verified, sober driver for your own car — hourly, full day, monthly or night. About 30 min, 24/7, from ${priceText.startingFrom}.`
      : `Hire a driver near you in ${city.name} for your own car: 1 hour ${priceText.oneHour}, 8 hours ${priceText.fullDay}. Hourly, full day, monthly or night. Police-verified, about 30 min, 24/7.`,
    path: `/cities/${city.slug}/`,
    languages: { en: `/cities/${city.slug}/`, hi: `/hi/cities/${city.slug}/` },
    ogImageAlt: `${site.name} — verified drivers in ${city.name}`,
  });
}

/** The four questions most relevant to someone landing on a city page. */
const cityFaqs = faqs.filter((f) =>
  ['How quickly', 'available at night', 'drivers verified', 'provide the car'].some((needle) =>
    f.q.includes(needle),
  ),
);

export default async function CityPage({ params }: Props) {
  const { city: slug } = await params;
  const city = getCity(slug);
  if (!city) notFound();

  const localFaqs = [
    {
      q: `How do I find a driver near me in ${city.name}?`,
      a: `Call ${formatPhone(site.phone)} or fill in the form on this page. DriveBuddy sends the nearest police-verified driver to your address in ${city.name} — usually in about 30 minutes, at any hour. Areas we are booked in most: ${city.areas.slice(0, 6).join(', ')}.`,
    },
    {
      q: `Can I get a driver on hire in ${city.name}?`,
      a: `Yes. You hire a driver for your own car in ${city.name} for 1, 3, 8 or 12 hours, for an outstation trip, or by the month. Prices start at ${priceText.oneHour} for 1 hour and ${priceText.fullDay} for 8 hours. You pay after the trip.`,
    },
    ...cityFaqs,
    {
      q: `Can I get an urgent driver in ${city.name}?`,
      a: `Yes, day or night. Call ${formatPhone(site.phone)} instead of filling in the form. We aim to have a driver with you about 30 minutes after we confirm, anywhere in ${city.name}.`,
    },
    {
      q: `Is DriveBuddy a car rental with driver in ${city.name}?`,
      a: `No, we are a driver service: you book a driver by the hour, day or month for your own car. We do not rent out cars. Only for weddings and events can we also bring a car, always with our driver.`,
    },
  ];

  const trail = [
    { name: 'Cities', path: '/cities/' },
    { name: city.name, path: `/cities/${city.slug}/` },
  ];

  return (
    <>
      <PageHero
        eyebrow={`${city.name} · ${city.badge}`}
        title={`Hire a driver in ${city.name}, 24/7`}
        lede={city.intro}
        trail={trail}
        book={<HeroBook city={city.name} />}
        actions={
          <>
            <ButtonAnchor href={telHref} size="lg">
              <PhoneIcon className="size-5" />
              <span className="tabular">{formatPhone(site.phone)}</span>
            </ButtonAnchor>
            <ButtonLink href="#book" variant="outline" size="lg">
              Book a driver in {city.name}
            </ButtonLink>
          </>
        }
      >
        <LanguageLink
          href={`/hi/cities/${city.slug}/`}
          lang="hi"
          label={`${cityHi(city.slug).name} में ड्राइवर — हिंदी में`}
          className="text-fg-muted mt-5"
        />
      </PageHero>

      <Section
        id="coverage"
        eyebrow="Coverage"
        title={`How we cover ${city.name}`}
        lede={`${city.coverage} DriveBuddy is a driver service in ${city.name}: book a car driver for an hour, one day or every month.`}
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <div className="flex items-center gap-3">
              <span className="bg-accent-subtle text-accent-text flex size-10 items-center justify-center rounded-xl">
                <RouteIcon className="size-5" />
              </span>
              <h3 className="font-display text-lg font-semibold">Areas we serve</h3>
            </div>
            <div className="mt-5">
              <PlaceLinks places={[...localitiesOf(city.slug), ...townsNear(city.slug)]} prefix="" />
              {city.areas
                .filter((a) => /\bto\b/i.test(a))
                .map((a) => (
                  <Badge key={a} tone="outline" className="mt-2">
                    {a}
                  </Badge>
                ))}
            </div>
            <p className="text-fg-subtle mt-5 text-sm">
              Not on the list? We still come — these are simply the areas we are booked in most
              often.
            </p>
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <span className="bg-accent-subtle text-accent-text flex size-10 items-center justify-center rounded-xl">
                <BuildingIcon className="size-5" />
              </span>
              <h3 className="font-display text-lg font-semibold">
                Landmarks our drivers know well
              </h3>
            </div>
            <ul className="mt-5 flex flex-col gap-3">
              {city.landmarks.map((landmark) => (
                <li key={landmark} className="text-fg-muted flex gap-3 text-[0.9375rem]">
                  <span aria-hidden="true" className="bg-accent mt-2 size-1.5 shrink-0 rounded-full" />
                  {landmark}
                </li>
              ))}
            </ul>
            <p className="text-fg-subtle mt-5 flex items-start gap-2 text-sm">
              <ClockIcon className="mt-0.5 size-4 shrink-0" />
              Booked most in {city.name}: {city.popular.toLowerCase()}.
            </p>
          </Card>
        </div>
      </Section>

      {/* Booking form on every city page — a local visitor should not need a second click. */}
      <section
        id="book"
        aria-labelledby="city-book-heading"
        className="border-border bg-bg-subtle scroll-mt-20 border-y py-16 sm:py-20"
      >
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-14">
            <div className="reveal lg:sticky lg:top-24">
              <p className="text-eyebrow text-accent-text uppercase">Book now</p>
              <h2 id="city-book-heading" className="text-display-md mt-3">
                Get a driver in {city.name}
              </h2>
              <p className="text-lede text-fg-muted mt-4">
                Choose the hours, the day and the place. We call you to confirm. For a hospital run,
                call{' '}
                <a href={telHref} className="text-accent-text tabular font-semibold underline underline-offset-4">
                  {formatPhone(site.phone)}
                </a>
                .
              </p>
            </div>

            <BookingForm
              id="city-booking-form"
              headingLevel="h3"
              title={`Book a driver in ${city.name}`}
              city={city.name}
            />
          </div>
        </Container>
      </section>

      <Section
        id="services"
        eyebrow="Services"
        title={`Every service available in ${city.name}`}
        lede="The same verified drivers at the same rates as everywhere else we operate — by the hour, the day or the month."
      >
        <ServicesGrid />
        <h3 className="text-fg-subtle mt-10 mb-3 text-xs font-semibold tracking-wide uppercase">
          Book by service in {city.name}
        </h3>
        <ServiceLinks city={city} where={city.name} />
      </Section>

      <Section tone="subtle" id="pricing" eyebrow="Pricing" title={`Driver charges in ${city.name}`}>
        <PricingCards compact city={city.name} />
        <div className="mt-8">
          <ButtonLink href="/pricing/" variant="outline">
            Full price list
          </ButtonLink>
        </div>
      </Section>

      <Section id="faq" eyebrow="Questions" title={`Booking a driver in ${city.name}`}>
        <Accordion items={localFaqs} name="city-faq" defaultOpenFirst />
        <div className="mt-8">
          <ButtonLink href="/faq/" variant="outline">
            All questions answered
          </ButtonLink>
        </div>
      </Section>

      <ClosingCTA
        title={`Need a driver in ${city.name} right now?`}
        lede={`Call us and a police-verified, sober driver reaches you in about 30 minutes, anywhere in ${city.name}.`}
      />

      <JsonLd data={citySchema(city.slug)} />
      <JsonLd data={faqSchema(localFaqs)} />
      <JsonLd data={breadcrumbSchema(trail)} />
    </>
  );
}

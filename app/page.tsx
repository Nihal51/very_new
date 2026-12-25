import type { Metadata } from 'next';

import { JsonLd } from '@/components/JsonLd';
import { CitiesGrid } from '@/components/sections/CitiesGrid';
import { ClosingCTA } from '@/components/sections/ClosingCTA';
import { HomeHero } from '@/components/sections/HomeHero';
import { Pillars } from '@/components/sections/Pillars';
import { ServicesGrid } from '@/components/sections/ServicesGrid';
import { Testimonials } from '@/components/sections/Testimonials';
import { Accordion } from '@/components/ui/Accordion';
import { ButtonLink } from '@/components/ui/Button';
import { Section } from '@/components/ui/Section';
import { faqs } from '@/lib/content';
import { driverServiceSchema, faqSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { priceText } from '@/lib/settings';
import { site } from '@/lib/site';

/* The home page is the one that has to win "driver service in Chhattisgarh":
   it carries the most internal links and the most content, so it targets the
   state-level query head-on. The city queries ("driver in Raipur") belong to
   /cities/<city>/ and the job queries to /drivers/ — one page per intent, so
   they never compete with each other for the same result. */
export const metadata: Metadata = pageMeta({
  title: `Driver in Raipur, Bhilai, Durg & Bilaspur — 24/7 · ${site.name}`,
  description:
    `${site.name} provides verified, sober drivers on call across ${site.region} — Raipur, Bhilai, Durg and Bilaspur. At your door in 30 minutes, 24/7, from ${priceText.oneHour} an hour.`,
  path: '/',
  languages: { en: '/', hi: '/hi/' },
});

export default function HomePage() {
  return (
    <>
      <HomeHero />

      <Section id="trust" title="Four checks before anyone drives your car">
        <Pillars />
      </Section>

      <Section tone="subtle" id="reviews" title="What families say about us">
        <Testimonials />
      </Section>

      <Section id="services" title="A driver for every kind of journey">
        <ServicesGrid />
      </Section>

      <Section tone="subtle" id="cities" title={`Driver service across ${site.region}`}>
        <CitiesGrid />
      </Section>

      <Section id="faq" title="Frequently asked">
        <Accordion items={faqs.slice(0, 5)} name="home-faq" />
        <ButtonLink href="/faq/" variant="outline" className="mt-6">
          All {faqs.length} questions
        </ButtonLink>
      </Section>

      <ClosingCTA />

      {/* What we sell and where — the entity a "driver service in <state>" query
          resolves against. The business entity itself is in the root layout. */}
      <JsonLd data={driverServiceSchema()} />

      {/* The five questions shown above, marked up for the FAQ rich result. */}
      <JsonLd data={faqSchema(faqs.slice(0, 5))} />
    </>
  );
}

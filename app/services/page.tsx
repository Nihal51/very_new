import type { Metadata } from 'next';
import Link from 'next/link';

import { JsonLd } from '@/components/JsonLd';
import { ClosingCTA } from '@/components/sections/ClosingCTA';
import { PageHero } from '@/components/sections/PageHero';
import { PricingCards } from '@/components/sections/PricingCards';
import { ServicesGrid } from '@/components/sections/ServicesGrid';
import { ButtonAnchor, ButtonLink } from '@/components/ui/Button';
import { Section } from '@/components/ui/Section';
import { PhoneIcon } from '@/components/icons';
import { breadcrumbSchema, servicesSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { formatPhone, site, telHref } from '@/lib/site';

const trail = [{ name: 'Services', path: '/services/' }];

export const metadata: Metadata = pageMeta({
  title: 'Hourly, Monthly, Wedding & Outstation Drivers',
  description:
    'Hire a driver by the hour, day or month — personal, hospital, night, airport, outstation, wedding and one-way car drops. Verified, sober drivers.',
  path: '/services/',
});

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Driver services for every journey"
        lede="One standard of driver — police verified, breath tested and trained — for every kind of booking, by the hour, the day or the month. You keep your own car; we supply someone you can trust to drive it."
        trail={trail}
        actions={
          <>
            <ButtonAnchor href={telHref} size="lg">
              <PhoneIcon className="size-5" />
              <span className="tabular">{formatPhone(site.phone)}</span>
            </ButtonAnchor>
            <ButtonLink href="/book/" variant="outline" size="lg">
              Book a driver
            </ButtonLink>
          </>
        }
      />

      <Section id="all-services" title="Choose a service">
        <ServicesGrid />
        <p className="text-fg-muted mt-6 text-[0.9375rem]">
          Bought a new car but can’t drive yet?{' '}
          <Link href="/new-car-driver/" className="text-accent-text font-semibold underline underline-offset-2">
            We bring it home from the showroom and drive it for you
          </Link>
          . Want to learn yourself?{' '}
          <Link href="/driving-lessons/" className="text-accent-text font-semibold underline underline-offset-2">
            Driving lessons in your own car
          </Link>
          .
        </p>
      </Section>

      <Section
        tone="subtle"
        id="rates"
        eyebrow="Pricing"
        title="What these services cost"
        lede="Rates are fixed when you book. The driver only — you provide the vehicle and fuel."
      >
        <PricingCards compact />
        <div className="mt-8">
          <ButtonLink href="/pricing/" variant="outline">
            Full price list and extras
          </ButtonLink>
        </div>
      </Section>

      <ClosingCTA />

      <JsonLd data={servicesSchema()} />
      <JsonLd data={breadcrumbSchema(trail)} />
    </>
  );
}

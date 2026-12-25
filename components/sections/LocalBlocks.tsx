import Link from 'next/link';

import { BookingForm } from '@/components/BookingForm';
import { LinkList } from '@/components/ui/LinkList';
import { Container } from '@/components/ui/Section';
import { services, type City } from '@/lib/content';
import { cityServicePath, placePath, type Place } from '@/lib/local-seo';
import { formatPhone, site, telHref } from '@/lib/site';

/** The booking band used on every local page: the visitor never needs a second click. */
export function LocalBooking({ where, note, city, pkg }: { where: string; note?: string; city: string; pkg?: string }) {
  return (
    <section
      id="book"
      aria-labelledby="local-book-heading"
      className="border-border bg-bg-subtle scroll-mt-16 border-y py-8 sm:py-16"
    >
      <Container>
        <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-14">
          <div className="reveal lg:sticky lg:top-24">
            <h2 id="local-book-heading" className="text-display-md">
              Get a driver in {where}
            </h2>
            <p className="text-fg-muted mt-2">
              {note ?? 'No payment now. We call you to confirm.'} For a hospital run,
              call{' '}
              <a href={telHref} className="text-accent-text tabular font-semibold underline underline-offset-4">
                {formatPhone(site.phone)}
              </a>
              .
            </p>
          </div>
          <BookingForm
            id="local-booking-form"
            headingLevel="h3"
            title={`Book a driver in ${where}`}
            city={city}
            pkg={pkg}
          />
        </div>
      </Container>
    </section>
  );
}

/** Every service, each linking to its page for this city. */
export function ServiceLinks({ city, where, skip }: { city: City; where: string; skip?: string }) {
  return (
    <LinkList
      items={services
        .filter((s) => s.slug !== skip)
        .map((s) => ({ icon: s.icon, title: `${s.title} in ${where}`, body: s.short, href: cityServicePath(city, s) }))}
    />
  );
}

/** A wrap of place links — "Driver in Telibandha", "Driver in Pandri"… */
export function PlaceLinks({ places, prefix = 'Driver in' }: { places: Place[]; prefix?: string }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {places.map((p) => (
        <li key={p.slug}>
          <Link
            href={placePath(p)}
            className="bg-surface-hover hover:bg-accent inline-flex min-h-10 items-center rounded-lg px-3 text-[0.9375rem] font-medium transition-colors"
          >
            {prefix ? `${prefix} ${p.label}` : p.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

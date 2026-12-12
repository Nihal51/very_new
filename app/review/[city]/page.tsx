import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { JsonLd } from '@/components/JsonLd';
import { PageHero } from '@/components/sections/PageHero';
import { ButtonAnchor } from '@/components/ui/Button';
import { cities } from '@/lib/content';
import { bookAheadTowns } from '@/lib/local-seo';
import { breadcrumbSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { reviewHrefFor, site } from '@/lib/site';

/**
 * /review/<city>/ — the short link in our "how was your trip?" WhatsApp. It
 * opens the Google review box of that city's profile (site-settings.ts →
 * google.cityReviews, else the main profile), so a new city profile starts
 * collecting reviews the day its link is pasted there — no change to the
 * messages or the robot. Kept out of search results.
 */
/** Every city a booking can carry: the four cities and the book-ahead towns. */
const reviewPlaces = [...cities, ...bookAheadTowns].map(({ slug, name }) => ({ slug, name }));

export function generateStaticParams() {
  return reviewPlaces.map((c) => ({ city: c.slug }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ city: string }> };

const cityOf = (slug: string) => reviewPlaces.find((c) => c.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = cityOf((await params).city);
  if (!c) return {};
  return pageMeta({
    title: `Review ${site.name} ${c.name}`,
    description: `Tell other families how your ${site.name} driver in ${c.name} did — this opens our Google review box. Thank you for taking a minute.`,
    path: `/review/${c.slug}/`,
    noIndex: true,
  });
}

export default async function ReviewPage({ params }: Props) {
  const c = cityOf((await params).city);
  if (!c) notFound();
  const href = reviewHrefFor(c.slug);
  const trail = [{ name: 'Review us', path: `/review/${c.slug}/` }];
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${href}`} />
      <PageHero
        eyebrow={`${site.name} ${c.name}`}
        title="Opening Google reviews…"
        lede="Thank you for taking a minute. If the review box does not open by itself, tap the button."
        trail={trail}
        actions={
          <ButtonAnchor href={href} size="lg">
            Write a Google review
          </ButtonAnchor>
        }
      />
      <JsonLd data={breadcrumbSchema(trail)} />
    </>
  );
}

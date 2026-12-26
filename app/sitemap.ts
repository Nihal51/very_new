import type { MetadataRoute } from 'next';

import { cities, services } from '@/lib/content';
import { cityServicePairs, cityServicePath, isIndexed, placePath, places } from '@/lib/local-seo';
import { site } from '@/lib/site';

/**
 * Static sitemap. Priorities are deliberately conservative: the home page and
 * the four city pages are the ones we actually want ranking; the legal pages
 * are listed only so they are discoverable.
 */
export const dynamic = 'force-static';

type Entry = MetadataRoute.Sitemap[number];

/* The day these pages' words last changed: move it when you change them. Not the
   build time — Google ignores dates that move on every deploy. */
const LAST_MODIFIED = new Date('2026-12-27');
const LEGAL: Record<string, Date> = { '/privacy/': new Date('2026-11-01'), '/terms/': new Date('2026-12-27') };

const CORE: ReadonlyArray<Pick<Entry, 'url' | 'changeFrequency' | 'priority'>> = [
  { url: '/', changeFrequency: 'weekly', priority: 1 },
  { url: '/services/', changeFrequency: 'monthly', priority: 0.9 },
  { url: '/pricing/', changeFrequency: 'monthly', priority: 0.9 },
  { url: '/one-way-drop/', changeFrequency: 'monthly', priority: 0.8 },
  { url: '/new-car-driver/', changeFrequency: 'monthly', priority: 0.8 },
  { url: '/driving-lessons/', changeFrequency: 'monthly', priority: 0.8 },
  { url: '/book/', changeFrequency: 'monthly', priority: 0.9 },
  { url: '/cities/', changeFrequency: 'monthly', priority: 0.8 },
  { url: '/driver-in/', changeFrequency: 'monthly', priority: 0.8 },
  { url: '/drivers/', changeFrequency: 'monthly', priority: 0.7 },
  { url: '/partners/', changeFrequency: 'monthly', priority: 0.6 },
  { url: '/faq/', changeFrequency: 'monthly', priority: 0.7 },
  { url: '/about/', changeFrequency: 'yearly', priority: 0.6 },
  { url: '/contact/', changeFrequency: 'yearly', priority: 0.6 },
  { url: '/privacy/', changeFrequency: 'yearly', priority: 0.3 },
  { url: '/terms/', changeFrequency: 'yearly', priority: 0.3 },
];

/** English pages in CORE that have a Hindi twin. */
const HINDI_TWIN: Record<string, string> = { '/': '/hi/', '/book/': '/hi/book/', '/driving-lessons/': '/hi/driving-lessons/' };

/** hreflang for an English/Hindi pair — the same block on both entries. */
const pair = (en: string, hi: string): Entry['alternates'] => ({
  languages: { 'en-IN': `${site.url}${en}`, 'hi-IN': `${site.url}${hi}` },
});

export default function sitemap(): MetadataRoute.Sitemap {
  const core: Entry[] = CORE.map((entry) => ({
    ...entry,
    url: `${site.url}${entry.url}`,
    lastModified: LEGAL[entry.url] ?? LAST_MODIFIED,
    ...(entry.url in HINDI_TWIN && { alternates: pair(entry.url, HINDI_TWIN[entry.url] ?? '') }),
  }));

  const cityPages: Entry[] = cities.map((city) => ({
    url: `${site.url}/cities/${city.slug}/`,
    lastModified: LAST_MODIFIED,
    changeFrequency: 'weekly',
    priority: 0.9,
    alternates: pair(`/cities/${city.slug}/`, `/hi/cities/${city.slug}/`),
  }));

  const servicePages: Entry[] = services.map((service) => ({
    url: `${site.url}/services/${service.slug}/`,
    lastModified: LAST_MODIFIED,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  /* Hindi pages. Each pair carries the same hreflang block on both entries, as
     Google requires; the pages repeat it in their own <head>. */
  const hindiPages: Entry[] = [
    {
      url: `${site.url}/hi/`,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: pair('/', '/hi/'),
    },
    {
      url: `${site.url}/hi/book/`,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: pair('/book/', '/hi/book/'),
    },
    {
      url: `${site.url}/hi/driving-lessons/`,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: pair('/driving-lessons/', '/hi/driving-lessons/'),
    },
    ...cities.map(
      (city): Entry => ({
        url: `${site.url}/hi/cities/${city.slug}/`,
        lastModified: LAST_MODIFIED,
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: pair(`/cities/${city.slug}/`, `/hi/cities/${city.slug}/`),
      }),
    ),
  ];

  /* Local search pages: one per town or neighbourhood, one per service in each city. */
  const placePages: Entry[] = places.filter(isIndexed).map((p) => ({
    url: `${site.url}${placePath(p)}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: 'monthly',
    priority: p.kind === 'town' ? 0.8 : 0.6,
  }));
  const cityServicePages: Entry[] = cityServicePairs.map(({ city, service }) => ({
    url: `${site.url}${cityServicePath(city, service)}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...core, ...cityPages, ...servicePages, ...cityServicePages, ...placePages, ...hindiPages];
}

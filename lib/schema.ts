/**
 * JSON-LD builders. Kept out of the components so the shape of the structured
 * data is reviewable in one place, and every page emits a consistent graph.
 */

import { priceBounds, settings } from './settings';
import { site, socialProfiles } from './site';
import { cities, faqs, plans, services } from './content';

/* Concatenated rather than `new URL(path, site.url)`: an absolute pathname
   resets the base's own path, so on a sub-path deployment the "/" in "/og.png"
   would silently drop the prefix and every @id would point at a 404. */
const abs = (path = '/') => `${site.url}${path}`;

const ORG_ID = `${site.url}/#business`;
const FOUNDER_ID = `${site.url}/about/#founder`;

/** Registered business location = the HQ city (Raipur, first in the list). */
const HQ_GEO = cities[0]?.geo ?? { lat: 21.2514, lng: 81.6296 };

/**
 * The whole state, as a schema.org place. Listed alongside the individual cities
 * in `areaServed` so a state-level query ("driver service in Chhattisgarh") has
 * something to match: four City nodes do not, on their own, tell Google the
 * business serves the administrative area that contains them.
 */
const STATE_AREA = {
  '@type': 'State',
  name: site.region,
  containedInPlace: { '@type': 'Country', name: 'India' },
} as const;

/** Cities plus the state that contains them — the full service area. */
const SERVICE_AREA = [
  STATE_AREA,
  ...cities.map((c) => ({
    '@type': 'City' as const,
    name: c.name,
    geo: {
      '@type': 'GeoCoordinates' as const,
      latitude: String(c.geo.lat),
      longitude: String(c.geo.lng),
    },
    containedInPlace: STATE_AREA,
  })),
];

/** LocalBusiness — the anchor entity every other node points at. */
export function localBusinessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'ProfessionalService'],
    '@id': ORG_ID,
    name: site.name,
    legalName: site.legalName,
    alternateName: site.alternateName,
    description: site.description,
    url: abs('/'),
    image: abs('/og.png'),
    logo: abs('/assets/logo.png'),
    telephone: `+91${site.phone}`,
    email: site.email,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: `+91${site.phone}`,
        contactType: 'customer service',
        areaServed: site.country,
        availableLanguage: ['en', 'hi'],
      },
      {
        '@type': 'ContactPoint',
        telephone: `+91${site.phoneAlt}`,
        contactType: 'customer service',
        availableLanguage: ['en', 'hi'],
      },
    ],
    knowsLanguage: ['en', 'hi'],
    priceRange: site.priceRange,
    currenciesAccepted: 'INR',
    paymentAccepted: 'Cash, UPI, Bank transfer',
    foundingDate: site.foundingYear,
    foundingLocation: {
      '@type': 'City',
      name: site.foundingCity,
      containedInPlace: STATE_AREA,
    },
    founder: { '@id': FOUNDER_ID },
    slogan: 'Your car. Our driver.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Raipur',
      addressRegion: site.region,
      addressCountry: site.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: String(HQ_GEO.lat),
      longitude: String(HQ_GEO.lng),
    },
    areaServed: SERVICE_AREA,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '00:00',
        closes: '23:59',
      },
    ],
    /* No `aggregateRating` and no `review` here, deliberately — do not add them
       back. Google's review-snippet guidelines say that when "the entity that's
       being reviewed controls the reviews about itself", its LocalBusiness pages
       are "ineligible for star review feature", and that "ratings must be sourced
       directly from users". Ratings we publish about ourselves therefore earn no
       stars at all, while the same guidelines (updated 24 July 2026) forbid fake
       or undisclosed incentivised reviews in markup on pain of a manual action —
       which makes Google ignore *every* other piece of structured data on the
       page. All downside, no upside. Real stars come from the Google Business
       Profile instead: see docs/google-business-profile.md. The testimonials stay
       visible on the page as ordinary copy; they are just not marked up as
       machine-readable reviews. */
    makesOffer: [
      ...services.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.title, description: s.short },
      })),
      {
        '@type': 'Offer',
        itemOffered: { '@id': `${abs('/driving-lessons/')}#service` },
      },
    ],
    sameAs: [`https://wa.me/${site.whatsapp}`, ...socialProfiles],
  };
}

/**
 * WebSite entity. Ties the brand name — and its two-word spelling — to this one
 * official domain, so a search for "DriveBuddy" or "Drive Buddy" resolves here and
 * Google can treat the site as the brand's home. No SearchAction is declared: this
 * is a static brochure site with no internal search endpoint to point a query at.
 */
export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${site.url}/#website`,
    name: site.name,
    alternateName: site.alternateName,
    url: abs('/'),
    inLanguage: ['en-IN', 'hi-IN'],
    publisher: { '@id': ORG_ID },
  };
}

/**
 * The offering itself, as one entity: "driver service, provided in Chhattisgarh".
 *
 * The LocalBusiness node says who we are and where we are; this says what we
 * sell and where we sell it. Search engines resolve a query like "driver service
 * in Chhattisgarh" against the *service* — its serviceType and its areaServed —
 * so without this node the site only ever answers "driver in <city>". Emitted on
 * the home page, which is the page that targets the state-level query.
 */
export function driverServiceSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${site.url}/#driver-service`,
    name: `Driver service in ${site.region}`,
    serviceType: 'Driver service',
    alternateName: [
      'Driver on call',
      'Driver on demand',
      'Call driver',
      'Acting driver',
      'Chauffeur service',
    ],
    description: site.description,
    url: abs('/'),
    image: abs('/og.png'),
    provider: { '@id': ORG_ID },
    areaServed: SERVICE_AREA,
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: abs('/book/'),
      servicePhone: { '@type': 'ContactPoint', telephone: `+91${site.phone}` },
      availableLanguage: ['en', 'hi'],
    },
    audience: { '@type': 'Audience', audienceType: 'Car owners' },
    /* The individual offerings, so the one Service node covers every variant a
       searcher might name instead of the generic term. */
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${site.name} driver services`,
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          '@id': `${abs('/services/')}#${s.slug}`,
          name: s.title,
          description: s.short,
        },
      })),
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      priceSpecification: {
        '@type': 'PriceSpecification',
        minPrice: String(priceBounds.min),
        maxPrice: String(priceBounds.max),
        priceCurrency: 'INR',
      },
      availability: 'https://schema.org/InStock',
      areaServed: SERVICE_AREA,
    },
  };
}

/** One Service node per offering, on /services. */
export function servicesSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': services.map((s) => ({
      '@type': 'Service',
      '@id': `${abs('/services/')}#${s.slug}`,
      name: s.title,
      description: s.body,
      serviceType: s.title,
      provider: { '@id': ORG_ID },
      areaServed: SERVICE_AREA,
      audience: { '@type': 'Audience', audienceType: 'Car owners' },
      ...(s.tiers && { offers: tierOffers(s.tiers) }),
    })),
  };
}

/** One Offer per plan for services sold as fixed monthly plans (Basic / Premium). */
function tierOffers(tiers: NonNullable<(typeof services)[number]['tiers']>) {
  return tiers.map((t) => ({
    '@type': 'Offer',
    name: `${t.name} plan`,
    description: t.blurb,
    priceCurrency: 'INR',
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      ...(t.min === t.max ? { price: t.min } : { minPrice: t.min, maxPrice: t.max }),
      priceCurrency: 'INR',
      unitCode: 'MON',
      unitText: 'month',
    },
  }));
}

/** Single Service node for a dedicated /services/<slug>/ landing page. */
export function serviceSchema(slug: string) {
  const service = services.find((s) => s.slug === slug);
  if (!service) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs(`/services/${service.slug}/`)}#service`,
    name: service.title,
    description: service.body,
    serviceType: service.title,
    url: abs(`/services/${service.slug}/`),
    provider: { '@id': ORG_ID },
    areaServed: SERVICE_AREA,
    audience: { '@type': 'Audience', audienceType: 'Car owners' },
    ...(service.tiers && { offers: tierOffers(service.tiers) }),
  };
}

/** Price list for /pricing. */
export function pricingSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'OfferCatalog',
    name: `${site.name} driver charges`,
    provider: { '@id': ORG_ID },
    itemListElement: plans.map((p, i) => ({
      '@type': 'Offer',
      position: i + 1,
      name: p.name,
      description: p.blurb,
      priceCurrency: 'INR',
      /* A fixed price is `price`; a range (Local Full Day, Outstation) is a
         PriceSpecification with min and max — a "1000–1200" string is not a price. */
      ...(p.min === p.max
        ? { price: p.min }
        : {
            priceSpecification: {
              '@type': 'PriceSpecification',
              minPrice: p.min,
              maxPrice: p.max,
              priceCurrency: 'INR',
            },
          }),
      availability: 'https://schema.org/InStock',
      areaServed: SERVICE_AREA,
    })),
  };
}

/** FAQPage — eligible for the FAQ rich result. */
export function faqSchema(items: readonly { q: string; a: string }[] = faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/** Per-city LocalBusiness variant with a single areaServed, for /cities/[city]. */
export function citySchema(slug: string) {
  const city = cities.find((c) => c.slug === slug);
  if (!city) return null;
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'ProfessionalService'],
    '@id': `${abs(`/cities/${city.slug}/`)}#business`,
    parentOrganization: { '@id': ORG_ID },
    name: `${site.name} — Drivers in ${city.name}`,
    description: city.intro,
    url: abs(`/cities/${city.slug}/`),
    telephone: `+91${site.phone}`,
    priceRange: site.priceRange,
    image: abs('/og.png'),
    address: {
      '@type': 'PostalAddress',
      addressLocality: city.name,
      addressRegion: site.region,
      addressCountry: site.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: String(city.geo.lat),
      longitude: String(city.geo.lng),
    },
    areaServed: {
      '@type': 'City',
      name: city.name,
      geo: {
        '@type': 'GeoCoordinates',
        latitude: String(city.geo.lat),
        longitude: String(city.geo.lng),
      },
      containedInPlace: STATE_AREA,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '00:00',
        closes: '23:59',
      },
    ],
  };
}

/**
 * /about as an AboutPage about the business, with the founder as a Person. The
 * LocalBusiness node points at the same Person by @id, so every page that carries
 * the business also says who runs it.
 */
export function aboutSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': `${abs('/about/')}#page`,
        url: abs('/about/'),
        name: `About ${site.name}`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${site.url}/#website` },
        about: { '@id': ORG_ID },
        mainEntity: { '@id': ORG_ID },
      },
      {
        '@type': 'Person',
        '@id': FOUNDER_ID,
        name: site.founder,
        jobTitle: 'Founder',
        worksFor: { '@id': ORG_ID },
        homeLocation: { '@type': 'City', name: site.foundingCity, containedInPlace: STATE_AREA },
      },
    ],
  };
}

/**
 * A Hindi page as a WebPage in hi-IN about the same business. `translationOfWork`
 * would be wrong (these are written pages, not translations of one work), so the
 * English counterpart is tied in through the hreflang links instead.
 */
export function hindiPageSchema({ path, name, description }: { path: string; name: string; description: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${abs(path)}#page`,
    url: abs(path),
    name,
    description,
    inLanguage: 'hi-IN',
    isPartOf: { '@id': `${site.url}/#website` },
    about: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
  };
}

/** BreadcrumbList for every page below the root. */
export function breadcrumbSchema(
  trail: readonly { name: string; path: string }[],
  home: { name: string; path: string } = { name: 'Home', path: '/' },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [home, ...trail].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}

/* ------------------------------------------------- local search pages */

/** Service offered in one named place — the /driver-in/<place>/ pages. */
export function placeServiceSchema({
  path,
  name,
  description,
  place,
  city,
}: {
  path: string;
  name: string;
  description: string;
  /** The town or neighbourhood. */
  place: string;
  city: (typeof cities)[number];
}) {
  const cityNode = {
    '@type': 'City',
    name: city.name,
    geo: { '@type': 'GeoCoordinates', latitude: String(city.geo.lat), longitude: String(city.geo.lng) },
    containedInPlace: STATE_AREA,
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs(path)}#service`,
    name,
    description,
    serviceType: 'Driver on call',
    url: abs(path),
    provider: { '@id': ORG_ID },
    areaServed:
      place === city.name ? cityNode : { '@type': 'Place', name: `${place}, ${site.region}`, containedInPlace: cityNode },
    audience: { '@type': 'Audience', audienceType: 'Car owners' },
  };
}

/** One service in one city — the /cities/<city>/<service>/ pages. */
export function cityServiceSchema(citySlug: string, serviceSlug: string, path: string, description: string) {
  const city = cities.find((c) => c.slug === citySlug);
  const service = services.find((s) => s.slug === serviceSlug);
  if (!city || !service) return null;
  return {
    ...placeServiceSchema({ path, name: `${service.title} in ${city.name}`, description, place: city.name, city }),
    serviceType: service.title,
    ...(service.tiers && { offers: tierOffers(service.tiers) }),
  };
}

/** The /new-car-driver/ page: the new car brought home from the showroom, and a driver until the owner drives. */
export function newCarSchema({ from }: { from: number }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs('/new-car-driver/')}#service`,
    name: 'New car delivery from the showroom, with a driver',
    serviceType: 'Driver for a new car owner',
    description:
      'A verified driver drives your new car home from the showroom in Raipur, Bhilai, Durg or Bilaspur, then drives it for you by the hour, the day or the month until you are ready to drive.',
    url: abs('/new-car-driver/'),
    provider: { '@id': ORG_ID },
    areaServed: SERVICE_AREA,
    audience: { '@type': 'Audience', audienceType: 'New car owners who do not drive yet' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: from, priceCurrency: 'INR' },
      availability: 'https://schema.org/InStock',
    },
  };
}

/** The /one-way-drop/ page: the service, from its lowest price (a same-day drop close by). */
export function oneWayDropSchema({ from }: { from: number }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs('/one-way-drop/')}#service`,
    name: 'One-way car drop with a driver',
    serviceType: 'One-way driver to another city',
    description:
      'A verified driver drives you and your car, or just the car, from Raipur, Bhilai, Durg or Bilaspur to another city, then comes home by bus or train.',
    url: abs('/one-way-drop/'),
    provider: { '@id': ORG_ID },
    areaServed: SERVICE_AREA,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        minPrice: from,
        priceCurrency: 'INR',
      },
      availability: 'https://schema.org/InStock',
    },
  };
}

/** The /driving-lessons/ page: car driving lessons in the learner's own car, two courses at fixed prices. */
export function drivingLessonsSchema() {
  const l = settings.lessons;
  const course = (name: string, price: number, days: number, description: string) => ({
    '@type': 'Offer',
    name: `${name} driving course (${days} days)`,
    price: String(price),
    priceCurrency: 'INR',
    availability: 'https://schema.org/InStock',
    url: abs('/driving-lessons/'),
    itemOffered: {
      '@type': 'Service',
      name: `${name} car driving course, ${days} daily lessons`,
      description,
    },
  });
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs('/driving-lessons/')}#service`,
    name: 'Car driving lessons in your own car',
    serviceType: 'Driving school',
    description:
      'A licensed DriveBuddy trainer teaches you to drive in your own car, at your home, one lesson a day: a Basic course from the first drive to city traffic, or an Advanced course that adds night and highway driving.',
    url: abs('/driving-lessons/'),
    provider: { '@id': ORG_ID },
    areaServed: SERVICE_AREA,
    audience: { '@type': 'Audience', audienceType: 'Learner drivers and new drivers with a learner’s or driving licence' },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Driving lesson courses',
      itemListElement: [
        course('Basic', l.basic, l.basicDays, 'Car controls, gears, turning, slopes, parking, reversing and city traffic.'),
        course('Advanced', l.advanced, l.advancedDays, 'Everything in Basic, plus peak-hour traffic, tight parking, night driving, highway driving and emergencies.'),
      ],
    },
  };
}

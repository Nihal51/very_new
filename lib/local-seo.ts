/**
 * Local search pages — the "driver in <place>" and "<service> in <city>" pages.
 *
 * People search the way they talk: "driver service in Arang", "driver in Shankar
 * Nagar", "monthly driver in Bhilai", "acting driver near me". Each of those
 * searches gets one page here that answers it, so Google has a page to rank for
 * the exact place and service instead of guessing from the city page.
 *
 * Rules that keep these pages on the right side of Google's doorway-page policy:
 *  - Only places the owner confirmed we actually serve (8 Oct 2026: the four
 *    cities, Arang, Naya Raipur, Abhanpur, Kumhari and Tilda-Neora). Do not add a
 *    town here until a driver can really be sent there. Dec 2026: the owner asked
 *    for eight more towns across Chhattisgarh. They carry `bookAhead`, so their
 *    pages make no 30-minute promise and say we confirm time and price on the call.
 *  - Every page carries something true and specific to the place (distance, the
 *    road it sits on, the landmarks, the areas next to it), not just a swapped name.
 *  - The 30-minute arrival promise covers the first five towns too — confirmed by the
 *    owner on 11 Oct 2026. If that ever stops holding for a town, take it out of
 *    that town's copy here and in app/driver-in/[place]/page.tsx before anything else.
 */

import { cities, services, type City, type Service } from './content';

/* ------------------------------------------------------------------ helpers */

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** First candidate that fits Google's title space once the layout adds " · DriveBuddy". */
export function fitTitle(first: string, ...rest: string[]): string {
  const all = [first, ...rest];
  return all.find((t) => t.length <= 52) ?? all[all.length - 1] ?? first;
}

/** First candidate inside the 70–160 character band Google shows in results. */
export function fitDescription(first: string, ...rest: string[]): string {
  const all = [first, ...rest];
  return all.find((d) => d.length >= 70 && d.length <= 160) ?? `${(all[all.length - 1] ?? first).slice(0, 157)}…`;
}

/* -------------------------------------------------------------------- towns */

export type Town = {
  slug: string;
  name: string;
  /** The city whose driver pool serves this town. */
  servedFrom: City['slug'];
  /** Roughly how far from the city centre, by road. */
  km: number;
  /** One true sentence about where the town sits and how we reach it. */
  where: string;
  landmarks: string[];
  /** What people here usually book us for. */
  popular: string;
  /** Other names people type for the town. */
  alsoCalled?: string;
  /** Outside the 30-minute promise: the page asks people to book ahead and confirms time and price on the call. */
  bookAhead?: boolean;
};

/** Confirmed by the owner on 8 Oct 2026. */
export const towns: Town[] = [
  {
    slug: 'naya-raipur',
    name: 'Naya Raipur',
    alsoCalled: 'Atal Nagar, Nava Raipur',
    servedFrom: 'raipur',
    km: 20,
    where:
      'Naya Raipur (Atal Nagar) is the new capital area beyond the airport at Mana, joined to Raipur by the expressway, so drivers from our Raipur pool reach it directly.',
    landmarks: [
      'Mantralaya (Mahanadi Bhawan)',
      'Shaheed Veer Narayan Singh International Cricket Stadium',
      'Nandan Van Jungle Safari',
      'IIIT Naya Raipur',
      'Swami Vivekananda Airport, Mana',
    ],
    popular: 'Office commutes to the Mantralaya and airport transfers',
  },
  {
    slug: 'arang',
    name: 'Arang',
    servedFrom: 'raipur',
    km: 35,
    where:
      'Arang sits on the highway east of Raipur towards Mahasamund, so a driver from our Raipur pool comes out along NH-53.',
    landmarks: ['Bhand Deval temple', 'Arang bus stand', 'Mahanadi river bank', 'NH-53 towards Mahasamund'],
    popular: 'Trips into Raipur for hospital visits, shopping and the airport',
  },
  {
    slug: 'abhanpur',
    name: 'Abhanpur',
    servedFrom: 'raipur',
    km: 25,
    where:
      'Abhanpur is on the Raipur–Dhamtari road south-east of the city, close to Naya Raipur, and is served by our Raipur pool.',
    landmarks: ['Abhanpur bus stand', 'Raipur–Dhamtari road (NH-30)', 'Naya Raipur side road'],
    popular: 'Rides into Raipur and longer drives towards Dhamtari',
  },
  {
    slug: 'kumhari',
    name: 'Kumhari',
    servedFrom: 'raipur',
    km: 20,
    where:
      'Kumhari lies on the Raipur–Bhilai highway, halfway between the two cities, so we send whichever of the Raipur or Bhilai drivers is closer.',
    landmarks: ['Raipur–Bhilai highway (NH-53)', 'Kumhari market', 'Road to Bhilai and Durg'],
    popular: 'Daily trips to Raipur, Bhilai and Durg',
  },
  {
    slug: 'tilda-neora',
    name: 'Tilda-Neora',
    alsoCalled: 'Tilda',
    servedFrom: 'raipur',
    km: 45,
    where:
      'Tilda-Neora is north of Raipur on the Raipur–Bilaspur railway line, and a driver from our Raipur pool comes out to you.',
    landmarks: ['Tilda-Neora railway station', 'Tilda market', 'Road to Raipur'],
    popular: 'Long drives into Raipur for the airport, hospitals and family visits',
  },
  /* Further towns, added at the owner's request in Dec 2026 so people across
     Chhattisgarh find us. Distances are rough road km from the city whose drivers
     go; check them, and the landmarks, before publishing. */
  {
    slug: 'rajnandgaon',
    name: 'Rajnandgaon',
    servedFrom: 'durg',
    km: 35,
    bookAhead: true,
    where:
      'Rajnandgaon is west of Durg on the Mumbai–Kolkata highway (NH-53), so a driver from our Durg pool comes out along the highway.',
    landmarks: [
      'Rajnandgaon railway station',
      'Digvijay College',
      'NH-53 towards Durg and Raipur',
      'Road to Maa Bamleshwari temple, Dongargarh',
    ],
    popular: 'Trips to Raipur airport and darshan at Dongargarh',
  },
  {
    slug: 'mahasamund',
    name: 'Mahasamund',
    servedFrom: 'raipur',
    km: 55,
    bookAhead: true,
    where: 'Mahasamund is east of Raipur past Arang, so a driver from our Raipur pool comes out along the highway.',
    landmarks: ['Mahasamund railway station', 'Laxman temple, Sirpur', 'Khallari Mata temple', 'Road to Raipur via Arang'],
    popular: 'Trips into Raipur for hospitals, shopping and the airport',
  },
  {
    slug: 'janjgir-champa',
    name: 'Janjgir-Champa',
    alsoCalled: 'Janjgir, Champa',
    servedFrom: 'bilaspur',
    km: 60,
    bookAhead: true,
    where:
      'Janjgir and Champa are east of Bilaspur on the road and railway towards Raigarh, so a driver from our Bilaspur pool comes out to you.',
    landmarks: ['Champa railway junction', 'Vishnu temple, Janjgir', 'Hasdeo river at Champa', 'Road to Bilaspur'],
    popular: 'Trips to Bilaspur hospitals and the railway station, and long drives to Raipur',
  },
  {
    slug: 'dhamtari',
    name: 'Dhamtari',
    servedFrom: 'raipur',
    km: 80,
    bookAhead: true,
    where:
      'Dhamtari is south of Raipur on NH-30, past Abhanpur, so a driver from our Raipur pool comes down the highway.',
    landmarks: ['Gangrel Dam (Ravishankar Sagar)', 'Maa Bilai Mata temple', 'Dhamtari bus stand', 'NH-30 towards Raipur and Kanker'],
    popular: 'Drives into Raipur for hospitals and the airport, and family trips to Gangrel',
  },
  {
    slug: 'korba',
    name: 'Korba',
    servedFrom: 'bilaspur',
    km: 95,
    bookAhead: true,
    where:
      'Korba, the power-plant and coal town on the Hasdeo river, is north-east of Bilaspur, and a driver from our Bilaspur pool comes out to you.',
    landmarks: ['NTPC Korba', 'BALCO Nagar', 'SECL Gevra and Kusmunda mines', 'Korba railway station'],
    popular: 'Long drives to Bilaspur, Raipur and the airport',
  },
  {
    slug: 'raigarh',
    name: 'Raigarh',
    servedFrom: 'bilaspur',
    km: 150,
    bookAhead: true,
    where:
      'Raigarh is east of Bilaspur past Champa and Kharsia, near the Odisha border, and a driver from our Bilaspur pool travels out to you.',
    landmarks: ['Jindal Steel and Power (JSPL)', 'Raigarh railway station', 'Kelo river', 'O.P. Jindal University'],
    popular: 'Long drives to Bilaspur and Raipur, and outstation trips',
  },
  {
    slug: 'ambikapur',
    name: 'Ambikapur',
    alsoCalled: 'Surguja',
    servedFrom: 'bilaspur',
    km: 220,
    bookAhead: true,
    where:
      'Ambikapur, the Surguja headquarters, is north of Bilaspur on NH-130 via Katghora, and a driver from our Bilaspur pool travels up to you.',
    landmarks: ['Maa Mahamaya temple', 'Ambikapur railway station', 'Mainpat hill station', 'NH-130 towards Katghora and Bilaspur'],
    popular: 'Long drives to Bilaspur and Raipur, and trips to Mainpat',
  },
  {
    slug: 'jagdalpur',
    name: 'Jagdalpur',
    alsoCalled: 'Bastar',
    servedFrom: 'raipur',
    km: 290,
    bookAhead: true,
    where:
      'Jagdalpur, the Bastar headquarters, is south of Raipur on NH-30 via Dhamtari, Kanker and Kondagaon, and a driver from our Raipur pool travels down to you.',
    landmarks: ['Bastar Palace and Danteshwari temple', 'Dalpat Sagar lake', 'Chitrakote Falls', 'Jagdalpur airport'],
    popular: 'Long drives to Raipur and trips to Chitrakote and Tirathgarh falls',
  },
];

/** Towns customers can pick as their city in the booking form (also in firestore.rules → isServedCity). */
export const bookAheadTowns = towns.filter((t) => t.bookAhead);
/** The last choice in the booking form's city list: any other town or village, written into the pickup address. */
export const OTHER_PLACE = 'Other place in Chhattisgarh';

/* ---------------------------------------------------------------- localities */

export type Locality = {
  slug: string;
  name: string;
  city: City;
};

/** The neighbourhoods each city page already lists, one page each. "Sector 1 to Sector 10" is a range, not a place, so it is skipped. */
export const localities: Locality[] = cities.flatMap((city) =>
  city.areas
    .filter((a) => !/\bto\b/i.test(a))
    .map((name) => ({ slug: `${slugify(name)}-${city.slug}`, name, city })),
);

/* --------------------------------------------------------------------- places */

/** One entry per /driver-in/<slug>/ page. */
export type Place =
  | { kind: 'town'; slug: string; name: string; label: string; town: Town; city: City }
  | { kind: 'locality'; slug: string; name: string; label: string; city: City };

export const places: Place[] = [
  ...towns.map((town): Place => {
    const city = cities.find((c) => c.slug === town.servedFrom)!;
    return { kind: 'town', slug: town.slug, name: town.name, label: town.name, town, city };
  }),
  ...localities.map(
    (l): Place => ({ kind: 'locality', slug: l.slug, name: l.name, label: `${l.name}, ${l.city.name}`, city: l.city }),
  ),
];

/**
 * Neighbourhood pages Google may list. The rest stay live for visitors but carry
 * noindex and stay out of the sitemap until they have something only that area
 * has — a sentence from the owner about what people there book — because 38
 * near-identical pages on a small site read as doorway pages (owner agreed,
 * 8 Oct 2026). To switch one on: add a real line about it, then add its slug here.
 */
export const INDEXED_LOCALITIES = new Set<string>([]);

/** Towns are always indexed; a neighbourhood only once it is in INDEXED_LOCALITIES. */
export const isIndexed = (p: Place) => p.kind === 'town' || INDEXED_LOCALITIES.has(p.slug);

export const getPlace = (slug: string) => places.find((p) => p.slug === slug);

export const placePath = (p: Pick<Place, 'slug'>) => `/driver-in/${p.slug}/`;

/** Localities of a city, for linking from the city page. */
export const localitiesOf = (citySlug: string) =>
  places.filter((p) => p.kind === 'locality' && p.city.slug === citySlug);

/** Towns served from a city's pool. */
export const townsNear = (citySlug: string) => places.filter((p) => p.kind === 'town' && p.city.slug === citySlug);

/** A few other pages in the same city, so every page links onward. */
export function nearbyPlaces(place: Place, n = 8) {
  const same = places.filter((p) => p.slug !== place.slug && p.city.slug === place.city.slug);
  // Start just after this place so neighbouring pages don't all link to the same few.
  const i = places.findIndex((p) => p.slug === place.slug);
  return [...same.filter((p) => places.indexOf(p) > i), ...same.filter((p) => places.indexOf(p) < i)].slice(0, n);
}

/* ------------------------------------------------------- city × service pages */

/**
 * The words people actually type for each service, used in the page copy so the
 * page answers every phrasing — not as a hidden keyword list.
 */
export const serviceSearchTerms: Record<string, string[]> = {
  'personal-driver': ['driver on call', 'acting driver', 'driver for hire', 'car driver for a day'],
  'medical-transport': ['driver for hospital visits', 'driver for a patient', 'hospital drop driver'],
  'night-safety-driver': ['night driver', 'late-night driver', 'driver for a night out'],
  'airport-outstation': ['airport drop driver', 'outstation driver', 'driver for a long trip'],
  'monthly-driver': ['permanent driver', 'full-time car driver', 'monthly car driver'],
  'wedding-event-driver': ['wedding driver', 'wedding car with driver', 'wedding car on rent with driver'],
  'one-way-car-drop': ['one-way driver', 'car drop driver', 'driver to deliver my car'],
};

export const cityServicePath = (city: Pick<City, 'slug'>, service: Pick<Service, 'slug'>) =>
  `/cities/${city.slug}/${service.slug}/`;

export const cityServicePairs = cities.flatMap((city) => services.map((service) => ({ city, service })));

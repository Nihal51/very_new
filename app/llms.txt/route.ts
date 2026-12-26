import {
  cities,
  faqs,
  monthlyComparison,
  monthlyHigherRate,
  monthlyPlans,
  monthlyTerms,
  plans,
  services,
} from '@/lib/content';
import { cityHi } from '@/lib/content-hi';
import { placePath, towns } from '@/lib/local-seo';
import { priceText, settings } from '@/lib/settings';
import { formatPhone, site } from '@/lib/site';

/**
 * /llms.txt — a plain-text map of the site for AI assistants and agents
 * (https://llmstxt.org). Honest expectations: Google has said it does not use
 * this file, and no AI search engine has said it ranks by it; what gets a site
 * cited is being indexed (Google, and Bing for ChatGPT) and being mentioned
 * elsewhere. It is here because it costs nothing, is generated from the same
 * content as the pages so it can never go stale, and gives an agent that does
 * read it the facts in one request.
 */
export const dynamic = 'force-static';

const url = (path: string) => `${site.url}${path}`;
const cityName = (slug: string) => cities.find((c) => c.slug === slug)?.name ?? slug;

function body(): string {
  const lines: string[] = [];
  const push = (...l: string[]) => lines.push(...l);
  const cityNames = cities.map((c) => c.name).join(', ');

  push(
    `# ${site.name}`,
    '',
    `> ${site.name} is a driver-on-demand service in ${site.region}, India. It sends police-verified, professionally trained drivers to drive the customer's own car — by the hour, the day or the month — in ${cityNames}, 24 hours a day. ${site.name} supplies the driver only, not a vehicle.`,
    '',
    `- Founded: ${site.foundingYear}, in ${site.foundingCity}, by ${site.founder}`,
    `- Phone and WhatsApp: ${formatPhone(site.phone)} (alternate ${formatPhone(site.phoneAlt)})`,
    `- Email: ${site.email}`,
    `- Languages: English, Hindi`,
    '',
    '## Prices (driver only; customer provides the car and fuel)',
    '',
    ...plans.map((p) => `- ${p.name}: ${p.price} ${p.unit}`),
    `- Night: ${priceText.nightExtra} added once to the price for 1, 3, 8 or 12 hours, only when part of the booking is between 12 AM and 5 AM`,
    ...monthlyPlans.map(
      (p) =>
        `- Monthly driver, ${p.name} plan: ${p.price} a month${p.joiningFee ? ` + ${p.joiningFee.toLowerCase()}` : ', no joining fee'}`,
    ),
    `- Monthly driver, both plans: ${monthlyTerms.hoursPerDay} hours a day, ${monthlyTerms.daysOffPerMonth} days off a month, ${monthlyTerms.overtime} per extra hour; outstation trips extra`,
    `- Monthly driver: ${monthlyHigherRate.sentence}`,
    ...monthlyComparison
      .filter((r) => r.basic !== r.premium && r.label !== 'Monthly charge' && !r.label.startsWith('Joining'))
      .map((r) => `- Monthly driver, ${r.label.toLowerCase()}: Basic — ${r.basic}; Premium — ${r.premium}`),
    `- ${services
      .filter((s) => s.quote)
      .map((s) => s.title)
      .join(', ')}: quoted on the call`,
    '',
    '## Services',
    '',
    ...services.map((s) => `- [${s.title}](${url(`/services/${s.slug}/`)}): ${s.short}`),
    '',
    '## Cities',
    '',
    ...cities.map(
      (c) =>
        `- [Drivers in ${c.name}](${url(`/cities/${c.slug}/`)}) — Hindi: [${cityHi(c.slug).name} में ड्राइवर](${url(`/hi/cities/${c.slug}/`)})`,
    ),
    '',
    '## Nearby towns (also covered by the 30-minute arrival promise)',
    '',
    ...towns
      .filter((t) => !t.bookAhead)
      .map((t) => `- [Driver in ${t.name}](${url(placePath(t))}) — about ${t.km} km from ${cityName(t.servedFrom)}`),
    '',
    '## Further towns (book ahead; arrival time and price confirmed on the call)',
    '',
    ...towns
      .filter((t) => t.bookAhead)
      .map((t) => `- [Driver in ${t.name}](${url(placePath(t))}) — about ${t.km} km from ${cityName(t.servedFrom)}`),
    `- [Every area we cover](${url('/driver-in/')})`,
    '',
    '## Key pages',
    '',
    `- [Book a driver](${url('/book/')})`,
    `- [Driving lessons in your own car](${url('/driving-lessons/')}): a licensed DriveBuddy trainer teaches at your home, one lesson a day; Basic ${settings.lessons.basicDays} days ${priceText.lessonsBasic}, Advanced ${settings.lessons.advancedDays} days ${priceText.lessonsAdvanced}`,
    `- [Become a partner](${url('/partners/')}): showrooms, hospitals, wedding planners, hotels and housing societies that send customers`,
    `- [Pricing](${url('/pricing/')})`,
    `- [About ${site.name}](${url('/about/')})`,
    `- [Frequently asked questions](${url('/faq/')})`,
    `- [Contact](${url('/contact/')})`,
    `- [Driver jobs](${url('/drivers/')})`,
    `- [हिंदी में (Hindi home page)](${url('/hi/')})`,
    '',
    '## Frequently asked questions',
    '',
  );
  for (const f of faqs) push(`### ${f.q}`, '', f.a, '');
  return lines.join('\n');
}

export function GET() {
  return new Response(body(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

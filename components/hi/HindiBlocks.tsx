import Link from 'next/link';

import { ClosingCTA } from '@/components/sections/ClosingCTA';
import { ButtonAnchor, ButtonLink } from '@/components/ui/Button';
import { LinkList } from '@/components/ui/LinkList';
import { ArrowRightIcon, CheckIcon, PhoneIcon, WhatsappIcon } from '@/components/icons';
import { bookHref } from '@/lib/booking-text';
import { cities, pillars, services } from '@/lib/content';
import { cityHi, pillarsHi, pricesHi, serviceHi, waMessageHi } from '@/lib/content-hi';
import { formatPhone, site, telHref, waHref } from '@/lib/site';

/**
 * Building blocks for the Hindi pages. Same design system as the English site —
 * only the words change — so a visitor switching languages lands on a page that
 * looks like the one they left.
 */

/** "Read this page in English / हिंदी में पढ़ें" — a plain link, crawlable both ways. */
export function LanguageLink({
  href,
  lang,
  label,
  className = '',
}: {
  href: string;
  lang: 'en' | 'hi';
  label: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      hrefLang={lang === 'hi' ? 'hi-IN' : 'en-IN'}
      lang={lang}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold underline underline-offset-4 ${className}`}
    >
      {label}
      <ArrowRightIcon className="size-4" />
    </Link>
  );
}

/** Call / WhatsApp / online form, in Hindi. */
export function HindiActions({ cityName, onDark = false }: { cityName?: string; onDark?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <ButtonAnchor href={telHref} size="lg">
        <PhoneIcon className="size-5" />
        <span className="tabular">{formatPhone(site.phone)}</span>
      </ButtonAnchor>
      <ButtonAnchor
        href={waHref(waMessageHi(cityName))}
        target="_blank"
        rel="noopener noreferrer"
        variant={onDark ? 'onDark' : 'outline'}
        size="lg"
      >
        <WhatsappIcon className="size-5" />
        WhatsApp पर बुक करें
      </ButtonAnchor>
      <ButtonLink
        href={bookHref({ city: cities.find((c) => cityHi(c.slug).name === cityName)?.name, lang: 'hi' })}
        variant={onDark ? 'onDark' : 'outline'}
        size="lg"
      >
        ऑनलाइन बुक करें
      </ButtonLink>
    </div>
  );
}

export const HindiServices = () => (
  <LinkList
    hrefLang="en-IN"
    items={services.map((s) => ({ icon: s.icon, title: serviceHi(s.slug).title, body: serviceHi(s.slug).short, href: `/services/${s.slug}/` }))}
  />
);

export function HindiPrices() {
  return (
    <div className="divide-border max-w-3xl divide-y">
      {pricesHi.map((row) => (
        <div key={row.name} className="flex items-baseline justify-between gap-4 py-4">
          <span className="text-lg font-semibold">{row.name}</span>
          <span className="text-right">
            <span className="tabular text-lg font-bold whitespace-nowrap">{row.price}</span>
            <span className="text-fg-muted block text-[0.9375rem]">{row.unit}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export const HindiPillars = () => <LinkList items={pillarsHi.map((p, i) => ({ ...p, icon: pillars[i]?.icon }))} />;

export const HindiCities = () => (
  <LinkList
    items={cities.map((c) => ({ icon: 'mapPin' as const, title: `${cityHi(c.slug).name} में ड्राइवर`, body: cityHi(c.slug).badge, href: `/hi/cities/${c.slug}/` }))}
  />
);

export function HindiChecklist({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[0.9375rem]">
          <CheckIcon className="text-success mt-0.5 size-5 shrink-0" />
          <span className="text-fg-muted">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export const HindiClosing = ({ title, lede, cityName }: { title: string; lede: string; cityName?: string }) => (
  <ClosingCTA title={title} lede={lede} call="अभी कॉल करें" whatsapp={waMessageHi(cityName)} />
);

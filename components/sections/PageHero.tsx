import Link from 'next/link';
import { Container } from '@/components/ui/Section';
import { cn } from '@/lib/cn';

export type Crumb = { name: string; path: string };

/** Visual breadcrumb. The matching BreadcrumbList JSON-LD is emitted by each page. */
export function Breadcrumbs({
  trail,
  className,
  home = { name: 'Home', path: '/' },
}: {
  trail: Crumb[];
  className?: string;
  /** The first crumb — the Hindi pages start from /hi/, not the English home. */
  home?: Crumb;
}) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="text-fg-subtle flex flex-wrap items-center gap-1.5 text-sm">
        <li>
          <Link href={home.path} className="hover:text-fg-muted rounded-lg">
            {home.name}
          </Link>
        </li>
        {trail.map((crumb, i) => {
          const last = i === trail.length - 1;
          return (
            <li key={crumb.path} className="flex items-center gap-1.5">
              <span aria-hidden="true">/</span>
              {last ? (
                <span className="text-fg-muted font-medium" aria-current="page">
                  {crumb.name}
                </span>
              ) : (
                <Link href={crumb.path} className="hover:text-fg-muted rounded-lg">
                  {crumb.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * The single H1 block every inner page opens with. Keeping it here means the
 * heading scale, spacing and breadcrumb placement are identical on all of them.
 */
export function PageHero({
  eyebrow,
  title,
  lede,
  trail,
  home,
  actions,
  book,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  trail?: Crumb[];
  home?: Crumb;
  actions?: React.ReactNode;
  /** The way to book (HeroBook): right after the title on a phone, beside the text on a computer. */
  book?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  // On a phone the place gets its own line and colour: "Hire a driver / in Raipur, 24/7".
  const [, start = title, place = ''] = (book && (/^(.+?)( in .+)$/.exec(title) ?? /^(.+? में)( .+)$/.exec(title))) || [];
  const short = Math.max(start.length, place.length) <= 18;
  return (
    <div
      className={cn(
        'border-border bg-bg-subtle border-b',
        !!book && 'max-lg:border-0 max-lg:bg-linear-to-b max-lg:from-[#fff3d9] max-lg:to-[#fffdf9]',
        className,
      )}
    >
      <Container className={cn('sm:py-14 lg:py-16', book ? 'py-6' : 'py-10')}>
        {trail && <Breadcrumbs trail={trail} home={home} className={book ? 'mb-4 sm:mb-6' : 'mb-6'} />}
        <div className={cn(!!book && 'grid gap-x-16 gap-y-3 lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-[auto_1fr] lg:gap-y-0')}>
          <div>
            {eyebrow && <p className="text-eyebrow text-accent-text uppercase">{eyebrow}</p>}
            <h1
              className={cn(
                'text-display-lg max-w-4xl',
                eyebrow && 'mt-3',
                !!book && short && 'max-lg:text-[clamp(2.1rem,10.2vw,2.75rem)]!',
              )}
            >
              {start}
              {place && <span className="max-lg:text-accent-text max-lg:block">{place}</span>}
            </h1>
          </div>
          {book && <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">{book}</div>}
          <div>
            {lede && <p className="text-lede text-fg-muted measure mt-4">{lede}</p>}
            {/* On a phone HeroBook has these buttons, right under the title. */}
            {actions && <div className={cn('mt-7 flex flex-wrap gap-3', !!book && 'max-lg:hidden')}>{actions}</div>}
            {children}
          </div>
        </div>
      </Container>
    </div>
  );
}

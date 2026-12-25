import Link from 'next/link';

import { ChevronDownIcon, Icon, type IconName } from '@/components/icons';

export type LinkListItem = { title: string; body?: string; icon?: IconName; href?: string };

/** Icon, name and one line, with a thin line between: services, checks, cities. The whole row is the link. */
export function LinkList({ items, hrefLang }: { items: LinkListItem[]; hrefLang?: string }) {
  return (
    <ul className="grid gap-x-14 sm:grid-cols-2">
      {items.map((x) => (
        <li key={x.title} className="border-border relative flex items-start gap-4 border-b py-4">
          {x.icon && <Icon name={x.icon} className="text-accent-text mt-0.5 size-6 shrink-0" />}
          <div className="flex-1">
            <h3 className="text-lg leading-snug font-semibold">
              {x.href ? (
                <Link href={x.href} hrefLang={hrefLang} className="hover:text-accent-text rounded-lg">
                  <span className="absolute inset-0" aria-hidden="true" />
                  {x.title}
                </Link>
              ) : (
                x.title
              )}
            </h3>
            {x.body && <p className="text-fg-muted mt-0.5 text-[0.9375rem]">{x.body}</p>}
          </div>
          {x.href && <ChevronDownIcon className="text-fg-subtle size-5 shrink-0 -rotate-90 self-center" />}
        </li>
      ))}
    </ul>
  );
}

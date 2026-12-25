'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { CalendarIcon, PhoneIcon, WhatsappIcon } from '@/components/icons';
import { waMessageHi } from '@/lib/content-hi';
import { site, telHref, waHref } from '@/lib/site';

const item = 'flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl text-[0.9375rem] font-semibold transition-colors duration-150';
const plain = `${item} border-border-strong text-fg hover:bg-surface border`;

/**
 * Mobile-only sticky action bar: Call, WhatsApp, Book — never more than a thumb
 * away. Not on the booking pages, where the form's own button sits there with
 * Call and WhatsApp next to it. Hidden from `lg` up (the header has them).
 */
export function MobileCTABar() {
  const path = usePathname();
  if (/^\/(hi\/)?book\/?$/.test(path)) return null;
  const hi = path.startsWith('/hi');
  // City and town pages carry the form themselves, with the place already chosen.
  const bookHere = /^\/(cities|driver-in)\/./.test(path);
  return (
    <div
      data-cta-bar
      className={[
        'border-border bg-bg/95 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md lg:hidden',
        'pb-[env(safe-area-inset-bottom)]',
      ].join(' ')}
    >
      <div className="flex gap-2 px-3 py-2.5" lang={hi ? 'hi' : undefined}>
        <a href={telHref} className={plain}>
          <PhoneIcon className="size-[1.125rem]" />
          {hi ? 'कॉल' : 'Call'}
        </a>
        <a href={waHref(hi ? waMessageHi() : `Hi ${site.name}, I need a driver.`)} target="_blank" rel="noopener noreferrer" className={plain}>
          <WhatsappIcon className="size-[1.125rem]" />
          WhatsApp
        </a>
        <Link href={bookHere ? '#book' : hi ? '/hi/book/' : '/book/'} className={`${item} bg-accent text-ink hover:bg-accent-hover`}>
          <CalendarIcon className="size-[1.125rem]" />
          {hi ? 'बुक करें' : 'Book'}
        </Link>
      </div>
    </div>
  );
}

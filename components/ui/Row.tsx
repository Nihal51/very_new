import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

/** One answer: a full-width tap on a white card. Chosen (and while pressed) it turns black, with the price in gold. */
export const rowStyles = (on = false) =>
  cn(
    'flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-2 text-left text-lg font-semibold',
    'group transition-[background-color,box-shadow,color,scale] duration-100 active:scale-[0.99] active:bg-ink active:text-fg-inverse',
    // A ring, not a border: the lists use theirs to keep the arrow off the edge (selectEdge).
    on ? 'bg-ink text-fg-inverse' : 'bg-bg ring-1 ring-border-strong/60 ring-inset hover:bg-accent-subtle hover:ring-accent',
  );

export function Row({
  title,
  sub,
  value,
  on = false,
  ...rest
}: { title: ReactNode; sub?: string; value?: string; on?: boolean } & Omit<ComponentProps<'button'>, 'title' | 'value'>) {
  return (
    <button type="button" aria-pressed={on} className={rowStyles(on)} {...rest}>
      <span>
        {title}
        {sub && <span className="block text-[0.9375rem] leading-snug font-normal opacity-80">{sub}</span>}
      </span>
      {value && <span className={cn('tabular group-active:text-accent shrink-0 text-right', on ? 'text-accent' : 'text-accent-text')}>{value}</span>}
    </button>
  );
}

import Link from 'next/link';

import { ChevronDownIcon } from '@/components/icons';
import { bookHref } from '@/lib/booking-text';
import { extraRates, plans } from '@/lib/content';

/** The price list: a tap on a price starts that booking. `compact`: without the rarer extras, which are on /pricing/. */
export function PricingCards({ compact = false, city }: { compact?: boolean; city?: string }) {
  return (
    <div className="max-w-3xl">
      <ul>
        {plans.map((plan) => (
          <li key={plan.id} className="border-border border-b">
            <Link href={bookHref({ pkg: plan.pkg, city })} className="hover:bg-surface flex min-h-16 items-center gap-4 rounded-lg py-3">
              <span className="flex-1">
                <span className="block text-lg leading-snug font-semibold">{plan.name}</span>
                <span className="text-fg-muted text-[0.9375rem]">{plan.blurb}</span>
              </span>
              <span className="tabular text-right">
                <span className="block text-lg leading-snug font-bold">{plan.price}</span>
                {plan.unit && <span className="text-fg-muted text-[0.9375rem]">{plan.unit}</span>}
              </span>
              <ChevronDownIcon className="text-fg-subtle size-5 shrink-0 -rotate-90" />
            </Link>
          </li>
        ))}
        {(compact ? extraRates.slice(0, 1) : extraRates).map((rate) => (
          <li key={rate.label} className="border-border flex min-h-16 items-center gap-4 border-b py-3 pr-9">
            <span className="flex-1">
              <span className="block text-lg leading-snug font-semibold">{rate.label}</span>
              <span className="text-fg-muted text-[0.9375rem]">{rate.detail}</span>
            </span>
            <span className="tabular text-lg font-bold whitespace-nowrap">{rate.price}</span>
          </li>
        ))}
      </ul>
      <p className="text-fg-muted mt-5 text-[0.9375rem]">
        Driver charge only: the car and the fuel are yours. The price is agreed when you book. Extra hours are charged by the
        hour. Pay by cash, UPI or bank transfer.
      </p>
    </div>
  );
}

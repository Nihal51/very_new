import { useLayoutEffect, useRef } from 'react';

import { cn } from '@/lib/cn';

const ROW = 48; // px, the height of one line (h-12); five show
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));

/** The time as on a phone's alarm clock: turn the hour, the minutes and AM/PM, or tap a line. `value` is "17:30". */
export function TimeWheel({ value, onChange, label }: { value: string; onChange: (time: string) => void; label: string }) {
  const h = Number(value.slice(0, 2));
  const [hour, minute, half] = [String(h % 12 || 12), value.slice(3), h < 12 ? 'AM' : 'PM'];
  const set = (hh: string, mm: string, ap: string) => onChange(`${String((Number(hh) % 12) + (ap === 'PM' ? 12 : 0)).padStart(2, '0')}:${mm}`);
  return (
    <div role="group" aria-label={label} className="relative mx-auto grid w-full max-w-xs grid-cols-3">
      <div aria-hidden="true" className="bg-surface-hover absolute inset-x-0 top-24 h-12 rounded-xl" />
      <Column label="Hour" options={HOURS} value={hour} onChange={(x) => set(x, minute, half)} />
      <Column label="Minutes" options={[...new Set(['00', '15', '30', '45', minute])].sort()} value={minute} onChange={(x) => set(hour, x, half)} />
      <Column label="AM or PM" options={['AM', 'PM']} value={half} onChange={(x) => set(hour, minute, x)} />
    </div>
  );
}

function Column({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (x: string) => void }) {
  const ref = useRef<HTMLUListElement>(null);
  const at = options.indexOf(value);
  const turn = (i: number) => ref.current?.scrollTo({ top: i * ROW, behavior: 'smooth' });
  // Starts on the chosen line; after that the customer's turning is what sets the value.
  useLayoutEffect(() => {
    ref.current?.scrollTo({ top: at * ROW, behavior: 'instant' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <ul
      ref={ref}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      className="relative h-60 snap-y snap-mandatory overflow-y-auto overscroll-contain py-24 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      onScroll={(e) => {
        const x = options[Math.round(e.currentTarget.scrollTop / ROW)];
        if (x && x !== value) onChange(x);
      }}
      onKeyDown={(e) => {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        turn(at + step);
      }}
    >
      {options.map((x, i) => (
        <li
          key={x}
          role="option"
          aria-selected={x === value}
          onClick={() => turn(i)}
          className={cn('tabular flex h-12 cursor-pointer snap-center items-center justify-center font-semibold', x === value ? 'text-3xl' : 'text-fg-subtle text-xl')}
        >
          {x}
        </li>
      ))}
    </ul>
  );
}

import { ButtonLink } from '@/components/ui/Button';
import { Section } from '@/components/ui/Section';
import { DEFAULT_START_HOUR } from '@/lib/outstation';
import { rupeeRange } from '@/lib/settings';
import { kmText, tripFor } from '@/lib/trip';

const PLACES = ['raipur', 'bilaspur', 'raigarh', 'jagdalpur', 'nagpur', 'jabalpur', 'visakhapatnam', 'hyderabad', 'mumbai'];

/** One-way drops from one city, worked out from lib/outstation.ts at build time. All of Raipur's: /one-way-drop/. */
export function OneWayPrices({ city }: { city: string }) {
  // Under 60 km (Raipur from Bhilai) is a job by the hour, not a drop.
  const routes = PLACES.map((id) => tripFor('one-way-drop', city, id, 0))
    .filter((t) => t.dest && t.est && t.km >= 60)
    .sort((a, b) => a.km - b.km);
  return (
    <Section
      id="routes"
      eyebrow="Popular routes"
      title={`One-way driver charges from ${city}`}
      lede={`An estimate for a driver from ${city} to these cities in your own car, leaving at ${DEFAULT_START_HOUR} AM. Fuel, tolls, parking, his meals and his ticket home are extra. We confirm the exact price on the call.`}
    >
      <div className="border-border max-w-3xl overflow-x-auto rounded-xl border">
        <table className="w-full text-left text-[0.9375rem]">
          <thead className="bg-bg-subtle text-fg-subtle text-xs tracking-wide uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Route
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Estimate
              </th>
            </tr>
          </thead>
          <tbody>
            {routes.map((t) => (
              <tr key={t.dest?.id} className="border-border border-t">
                <th scope="row" className="px-4 py-3 font-semibold">
                  {city} to {t.dest?.name}
                  <span className="text-fg-subtle block text-xs font-normal">about {kmText(t.km)}</span>
                </th>
                <td className="tabular px-4 py-3 text-right font-semibold whitespace-nowrap">
                  {t.est ? rupeeRange(t.est.from, t.est.to) : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-8">
        <ButtonLink href="/one-way-drop/" variant="outline">
          Check the price for any city
        </ButtonLink>
      </div>
    </Section>
  );
}

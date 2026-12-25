import { PlaceLinks } from '@/components/sections/LocalBlocks';
import { LinkList } from '@/components/ui/LinkList';
import { cities } from '@/lib/content';
import { places } from '@/lib/local-seo';

/** The four cities, then the nearby towns, each linking to its page. */
export function CitiesGrid() {
  return (
    <>
      <LinkList items={cities.map((c) => ({ icon: 'mapPin' as const, title: `Drivers in ${c.name}`, body: c.short, href: `/cities/${c.slug}/` }))} />
      <p className="mt-6 mb-3 font-semibold">Also nearby</p>
      <PlaceLinks places={places.filter((p) => p.kind === 'town')} prefix="" />
    </>
  );
}

import { LinkList } from '@/components/ui/LinkList';
import { services } from '@/lib/content';

/** Every service, each linking to its page (what it includes and costs is there). */
export const ServicesGrid = () => (
  <LinkList items={services.map((s) => ({ icon: s.icon, title: s.title, body: s.short, href: `/services/${s.slug}/` }))} />
);

import { ButtonAnchor } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';
import { PhoneIcon, WhatsappIcon } from '@/components/icons';
import { site, telHref, waHref } from '@/lib/site';

/** Closing conversion band. Dark ink so it reads as a full stop on every page. */
export function ClosingCTA({
  title = 'Need a driver right now?',
  lede = 'We aim to have a police-verified, sober driver with you in about 30 minutes, anywhere in Raipur, Bhilai, Durg or Bilaspur.',
  call = 'Call now',
  whatsapp = `Hi ${site.name}, I need a driver.`,
}: {
  title?: string;
  lede?: string;
  call?: string;
  /** The message WhatsApp opens with. */
  whatsapp?: string;
}) {
  return (
    <section aria-labelledby="closing-cta-heading" className="bg-ink text-fg-inverse">
      <Container className="py-10 lg:flex lg:items-center lg:justify-between lg:gap-12 lg:py-14">
        <div className="max-w-2xl">
          <h2 id="closing-cta-heading" className="text-display-md">
            {title}
          </h2>
          <p className="mt-2 text-white/75">{lede}</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex lg:mt-0">
          <ButtonAnchor href={telHref} size="lg">
            <PhoneIcon className="size-5" />
            {call}
          </ButtonAnchor>
          <ButtonAnchor href={waHref(whatsapp)} target="_blank" rel="noopener noreferrer" variant="onDark" size="lg">
            <WhatsappIcon className="size-5" />
            WhatsApp
          </ButtonAnchor>
        </div>
      </Container>
    </section>
  );
}

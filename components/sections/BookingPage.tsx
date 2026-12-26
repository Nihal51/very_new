import { BookingForm } from '@/components/BookingForm';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ButtonAnchor } from '@/components/ui/Button';
import { ClockIcon, MailIcon, NoAlcoholIcon, PhoneIcon, ShieldIcon, WalletIcon, WhatsappIcon } from '@/components/icons';
import { bookingText } from '@/lib/booking-text';
import { formatPhone, mailHref, site, telHref, telHrefAlt, waHref } from '@/lib/site';
import type { Lang } from '@/lib/when';

const words = {
  en: {
    title: 'What happens next',
    steps: [
      ['You send the request', 'The hours, the day, the place and your number. It is saved with us at once; no account and no payment.'],
      ['We call you back', 'Usually within a few minutes, to confirm the driver, the arrival time and the rate.'],
      ['Your driver arrives', 'In the city, within about 30 minutes of confirmation. We send you his details on WhatsApp before he sets off.'],
      ['You pay after the trip', 'Cash, UPI or bank transfer at the agreed rate. Nothing up front, ever.'],
    ],
    trust: ['Police-verified drivers only', 'Breathalyser before every shift', 'No payment before the trip', '30-minute arrival, 24 hours a day'],
    urgent: ['Need a driver right now?', 'Call us — it is faster', 'For a hospital run or anything urgent, the phone beats the form. Both lines are staffed around the clock.', 'Email us'],
  },
  hi: {
    title: 'आगे क्या होगा',
    steps: [
      ['आप रिक्वेस्ट भेजते हैं', 'वह उसी समय हमारे पास सेव हो जाती है। न अकाउंट, न पेमेंट।'],
      ['हम आपको कॉल करते हैं', 'समय और कीमत पक्की करते हैं, और ड्राइवर की जानकारी WhatsApp पर भेजते हैं।'],
      ['ड्राइवर आता है', 'वह आपकी कार चलाता है। पेमेंट ट्रिप के बाद: कैश, UPI या बैंक ट्रांसफ़र।'],
    ],
    trust: ['सिर्फ़ पुलिस वेरिफ़ाइड ड्राइवर', 'हर शिफ़्ट से पहले ब्रेथ टेस्ट', 'ट्रिप से पहले कोई पेमेंट नहीं', 'शहर में लगभग 30 मिनट में, 24 घंटे'],
    urgent: ['अभी ड्राइवर चाहिए?', 'कॉल करें — यह ज़्यादा तेज़ है', 'अस्पताल जाना हो या कुछ ज़रूरी हो, तो फ़ॉर्म से तेज़ फ़ोन है। दोनों नंबर 24 घंटे चालू हैं।', 'ईमेल करें'],
  },
};
const icons = [ShieldIcon, NoAlcoholIcon, WalletIcon, ClockIcon];

/** /book/ and /hi/book/: on a phone the form is the whole first screen; what happens next is below it (beside it on a computer). */
export function BookingPage({ lang = 'en' }: { lang?: Lang }) {
  return (
    <div className="lg:bg-bg-subtle lg:container-page lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-14 lg:py-14">
      <BookingForm lang={lang} page headingLevel="h1" title={bookingText[lang].heading} />
      <div className="bg-bg-subtle px-5 py-12 lg:bg-transparent lg:p-0">
        <Steps lang={lang} />
      </div>
    </div>
  );
}

/** Under the form (beside it on a computer): the steps after the button, the checks people ask about, and the phone for anything urgent. */
function Steps({ lang }: { lang: Lang }) {
  const t = words[lang];
  return (
    <div className="flex flex-col gap-6 lg:sticky lg:top-24">
      <Card>
        <h2 className="font-display text-lg font-semibold">{t.title}</h2>
        <ol className="mt-5 flex flex-col gap-5">
          {t.steps.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="bg-accent-subtle text-accent-text tabular font-display flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
              >
                {i + 1}
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-fg-muted mt-1 text-sm">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
      <ul className="text-fg-muted grid gap-3 text-sm">
        {t.trust.map((line, i) => {
          const TrustIcon = icons[i]!;
          return (
            <li key={line} className="flex items-center gap-2.5">
              <TrustIcon className="text-accent-text size-5 shrink-0" />
              {line}
            </li>
          );
        })}
      </ul>
      <Card tone="subtle">
        <Badge tone="accent">{t.urgent[0]}</Badge>
        <h2 className="font-display mt-4 text-lg font-semibold">{t.urgent[1]}</h2>
        <p className="text-fg-muted mt-2 text-sm">{t.urgent[2]}</p>
        <div className="mt-5 flex flex-col gap-2">
          <ButtonAnchor href={telHref} fullWidth>
            <PhoneIcon className="size-4" />
            <span className="tabular">{formatPhone(site.phone)}</span>
          </ButtonAnchor>
          <ButtonAnchor href={telHrefAlt} variant="outline" fullWidth>
            <PhoneIcon className="size-4" />
            <span className="tabular">{formatPhone(site.phoneAlt)}</span>
          </ButtonAnchor>
          <ButtonAnchor href={waHref(`Hi ${site.name}, I need a driver.`)} target="_blank" rel="noopener noreferrer" variant="outline" fullWidth>
            <WhatsappIcon className="size-4" />
            WhatsApp
          </ButtonAnchor>
          <ButtonAnchor href={mailHref} variant="ghost" fullWidth>
            <MailIcon className="size-4" />
            {t.urgent[3]}
          </ButtonAnchor>
        </div>
      </Card>
    </div>
  );
}

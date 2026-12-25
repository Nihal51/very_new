import { BookingForm } from '@/components/BookingForm';
import { Card } from '@/components/ui/Card';
import { NoAlcoholIcon, ShieldIcon, WalletIcon } from '@/components/icons';
import { bookingText } from '@/lib/booking-text';
import type { Lang } from '@/lib/when';

const words = {
  en: {
    title: 'What happens next',
    steps: [
      ['You send the request', 'It is saved with us at once. No account and no payment.'],
      ['We call you', 'We confirm the time and the price, and tell you your driver’s name.'],
      ['Your driver comes', 'He drives your car. You pay after the trip: cash, UPI or bank transfer.'],
    ],
    trust: ['Police-verified drivers only', 'Breath test before every shift', 'No payment before the trip'],
  },
  hi: {
    title: 'आगे क्या होगा',
    steps: [
      ['आप रिक्वेस्ट भेजते हैं', 'वह उसी समय हमारे पास सेव हो जाती है। न अकाउंट, न पेमेंट।'],
      ['हम आपको कॉल करते हैं', 'समय और कीमत पक्की करते हैं, और ड्राइवर का नाम बताते हैं।'],
      ['ड्राइवर आता है', 'वह आपकी कार चलाता है। पेमेंट ट्रिप के बाद: कैश, UPI या बैंक ट्रांसफ़र।'],
    ],
    trust: ['सिर्फ़ पुलिस वेरिफ़ाइड ड्राइवर', 'हर शिफ़्ट से पहले ब्रेथ टेस्ट', 'ट्रिप से पहले कोई पेमेंट नहीं'],
  },
};
const icons = [ShieldIcon, NoAlcoholIcon, WalletIcon];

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

/** Beside the form: the three steps after the button, and the three checks people ask about. */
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
    </div>
  );
}

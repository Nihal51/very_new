import type { Metadata } from 'next';

import { LanguageLink } from '@/components/hi/HindiBlocks';
import { JsonLd } from '@/components/JsonLd';
import { ClosingCTA } from '@/components/sections/ClosingCTA';
import { PageHero } from '@/components/sections/PageHero';
import { Accordion } from '@/components/ui/Accordion';
import { ButtonAnchor } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Section } from '@/components/ui/Section';
import { CheckIcon, PhoneIcon, WhatsappIcon } from '@/components/icons';
import { breadcrumbSchema, drivingLessonsSchema, faqSchema, hindiPageSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { priceText, settings } from '@/lib/settings';
import { formatPhone, site, telHref, waHref } from '@/lib/site';

/* The Hindi twin of /driving-lessons/, for the Hindi searches
   ("रायपुर में कार ड्राइविंग सीखें", "ड्राइविंग स्कूल रायपुर"). Same courses and
   prices, from site-settings.ts → lessons. */

const l = settings.lessons;
const hours = l.hoursPerLesson === 1 ? '1 घंटा' : `${l.hoursPerLesson} घंटे`;
const TITLE = 'रायपुर में कार ड्राइविंग सीखें — अपनी ही कार में';
const DESCRIPTION = `रायपुर में घर पर कार ड्राइविंग क्लास: लाइसेंसधारी DriveBuddy ट्रेनर आपकी अपनी कार में सिखाता है। बेसिक ${l.basicDays} दिन ${priceText.lessonsBasic}, एडवांस ${l.advancedDays} दिन ${priceText.lessonsAdvanced}।`;
const trail = [
  { name: 'हिंदी', path: '/hi/' },
  { name: 'ड्राइविंग सीखें', path: '/hi/driving-lessons/' },
];

export const metadata: Metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: '/hi/driving-lessons/',
  languages: { en: '/driving-lessons/', hi: '/hi/driving-lessons/' },
  locale: 'hi_IN',
});

const ask = (course: string) =>
  `नमस्ते DriveBuddy, मुझे अपनी कार में ड्राइविंग सीखनी है: ${course} कोर्स।\nसीखने वाले का नाम:\nलाइसेंस: लर्नर / पक्का\nकार: मैनुअल / ऑटोमैटिक, मॉडल:\nइलाका:\nशुरू करने की तारीख और रोज़ का समय:`;

const courses = [
  {
    name: 'बेसिक',
    price: priceText.lessonsBasic,
    days: l.basicDays,
    body: 'पहली बार स्टीयरिंग पकड़ने से लेकर शहर के ट्रैफ़िक तक: कंट्रोल, गियर, मोड़, चढ़ाई, पार्किंग और रिवर्स।',
  },
  {
    name: 'एडवांस',
    price: priceText.lessonsAdvanced,
    days: l.advancedDays,
    body: `बेसिक का पूरा कोर्स, और ${l.advancedDays - l.basicDays} दिन ज़्यादा: भीड़ वाला ट्रैफ़िक, तंग जगह में पार्किंग, रात में और हाईवे पर ड्राइविंग।`,
  },
];

const why = [
  'उसी कार में सीखें जो आप रोज़ चलाएँगे — मैनुअल या ऑटोमैटिक',
  'ट्रेनर रोज़ एक ही समय पर आपके घर आता है',
  'पुलिस-वेरिफ़ाइड, KYC-चेक्ड सीनियर ट्रेनर',
  'शुरुआत ख़ाली मैदान या शांत सड़कों पर, धैर्य से',
  'कोर्स के अंत तक RTO ड्राइविंग टेस्ट की तैयारी',
];

const faqs = [
  {
    q: 'क्या DriveBuddy रायपुर में ड्राइविंग स्कूल है?',
    a: `हाँ। DriveBuddy रायपुर में लाइसेंसधारी कार ड्राइविंग क्लास चलाता है — ट्रेनर रोज़ आपके घर आकर आपकी अपनी कार में सिखाता है। बेसिक कोर्स ${l.basicDays} दिन ${priceText.lessonsBasic}, एडवांस ${l.advancedDays} दिन ${priceText.lessonsAdvanced}।`,
  },
  {
    q: 'शुरू करने के लिए लाइसेंस चाहिए?',
    a: 'हाँ, कम से कम लर्नर लाइसेंस। लर्नर के साथ कार पर “L” का निशान और बगल की सीट पर ट्रेनर होता है, जैसा क़ानून कहता है। बिना लाइसेंस किसी को नहीं सिखाया जाता।',
  },
  {
    q: 'क्या मेरी कार का बीमा सीखते समय चलेगा?',
    a: 'ज़्यादातर प्राइवेट कार बीमा, लाइसेंसधारी ड्राइवर के बगल में बैठे लर्नर को कवर करता है। पहली क्लास से पहले अपनी पॉलिसी देख लें; क्लास के दौरान कोई नुकसान कार के बीमे से तय होता है।',
  },
  {
    q: 'हर क्लास कितनी देर की होती है?',
    a: `रोज़ ${hours}, आपके चुने समय पर। समय पर बताकर छूटा दिन कोर्स के अंत में जोड़ दिया जाता है।`,
  },
  {
    q: 'क्या आप ड्राइविंग लाइसेंस दिलवाएँगे?',
    a: 'नहीं। हम सिखाते हैं और टेस्ट की तैयारी कराते हैं; टेस्ट और लाइसेंस RTO देता है।',
  },
];

export default function HindiDrivingLessonsPage() {
  return (
    <div lang="hi">
      <PageHero
        eyebrow="रायपुर में ड्राइविंग स्कूल"
        title="रायपुर में कार ड्राइविंग सीखें, अपनी ही कार में"
        lede={`धैर्य रखने वाला, वेरिफ़ाइड DriveBuddy ट्रेनर आपके घर आकर आपकी कार में सिखाता है — रोज़ ${hours}। बेसिक कोर्स ${l.basicDays} दिन, एडवांस ${l.advancedDays} दिन।`}
        trail={trail}
        actions={
          <>
            <ButtonAnchor href={waHref(ask('बेसिक या एडवांस'))} target="_blank" rel="noopener noreferrer" size="lg">
              <WhatsappIcon className="size-5" />
              WhatsApp पर बुक करें
            </ButtonAnchor>
            <ButtonAnchor href={telHref} variant="outline" size="lg">
              <PhoneIcon className="size-5" />
              <span className="tabular">{formatPhone(site.phone)}</span>
            </ButtonAnchor>
          </>
        }
      />

      <Section id="courses" eyebrow="कोर्स" title="दो कोर्स, रोज़ एक क्लास">
        <ul className="grid gap-5 lg:grid-cols-2">
          {courses.map((c) => (
            <li key={c.name}>
              <Card className="flex h-full flex-col">
                <h2 className="font-display text-xl font-semibold">{c.name}</h2>
                <p className="mt-2 text-2xl font-bold tabular">{c.price}</p>
                <p className="text-fg-subtle text-sm">
                  {c.days} दिन · रोज़ {hours}
                </p>
                <p className="text-fg-muted mt-3 text-[0.9375rem]">{c.body}</p>
                <div className="mt-auto pt-5">
                  <ButtonAnchor href={waHref(ask(c.name))} target="_blank" rel="noopener noreferrer" variant="outline" size="sm">
                    <WhatsappIcon className="size-4" />
                    {c.name} बुक करें
                  </ButtonAnchor>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="subtle" id="why" eyebrow="DriveBuddy क्यों" title="आपकी कार। हमारा ट्रेनर।">
        <Card>
          <ul className="flex flex-col gap-3">
            {why.map((item) => (
              <li key={item} className="flex gap-3 text-[0.9375rem]">
                <CheckIcon className="text-success mt-0.5 size-5 shrink-0" />
                <span className="text-fg-muted">{item}</span>
              </li>
            ))}
          </ul>
        </Card>
        <LanguageLink href="/driving-lessons/" lang="en" label="Read in English" className="mt-6" />
      </Section>

      <Section id="faq" eyebrow="सवाल-जवाब" title="ड्राइविंग सीखने के सवाल">
        <div className="max-w-3xl">
          <Accordion items={faqs} name="hi-lessons-faq" defaultOpenFirst />
        </div>
      </Section>

      <ClosingCTA
        title="ड्राइविंग सीखना शुरू करें?"
        lede="WhatsApp या कॉल करें — लाइसेंस और कार बताइए, हम ट्रेनर और रोज़ का समय तय कर देंगे।"
      />

      <JsonLd data={hindiPageSchema({ path: '/hi/driving-lessons/', name: TITLE, description: DESCRIPTION })} />
      <JsonLd data={drivingLessonsSchema()} />
      <JsonLd data={faqSchema(faqs)} />
      <JsonLd data={breadcrumbSchema(trail)} />
    </div>
  );
}

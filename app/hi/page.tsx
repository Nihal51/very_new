import type { Metadata } from 'next';

import {
  HindiCities,
  HindiClosing,
  HindiPillars,
  HindiPrices,
  HindiServices,
} from '@/components/hi/HindiBlocks';
import { JsonLd } from '@/components/JsonLd';
import { HomeHero } from '@/components/sections/HomeHero';
import { Accordion } from '@/components/ui/Accordion';
import { Section } from '@/components/ui/Section';
import { cityListHi, faqsHi } from '@/lib/content-hi';
import { faqSchema, hindiPageSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { priceText } from '@/lib/settings';
import { site } from '@/lib/site';

/* The Hindi home page targets the Hindi form of the state-level query —
   "छत्तीसगढ़ में ड्राइवर सेवा" — the way the English home page targets
   "driver service in Chhattisgarh". The city queries belong to /hi/cities/<city>/. */
const TITLE = 'छत्तीसगढ़ में ड्राइवर सेवा — 24/7, 30 मिनट में';
const DESCRIPTION = `ड्राइवर चाहिए? ${cityListHi} में आपकी अपनी कार के लिए पुलिस-वेरिफ़ाइड, नशामुक्त ड्राइवर। 24 घंटे, लगभग 30 मिनट में, ${priceText.startingFrom} से।`;

export const metadata: Metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: '/hi/',
  languages: { en: '/', hi: '/hi/' },
  locale: 'hi_IN',
  ogImageAlt: `${site.name} — छत्तीसगढ़ में वेरिफ़ाइड ड्राइवर`,
});

export default function HindiHomePage() {
  return (
    /* lang on the wrapper, not <html>: the header and footer stay English, and
       screen readers switch voice for exactly the part that is Hindi. */
    <div lang="hi">
      <HomeHero lang="hi" />

      <Section
        id="services"
        eyebrow="हमारी सेवाएँ"
        title="हर तरह की यात्रा के लिए ड्राइवर"
        lede="घंटे के हिसाब से, पूरे दिन या पूरे महीने — हर बुकिंग में एक जैसा भरोसेमंद ड्राइवर।"
      >
        <HindiServices />
      </Section>

      <Section
        tone="subtle"
        id="pricing"
        eyebrow="कीमतें"
        title="ड्राइवर का चार्ज"
        lede="बुकिंग के समय तय — सिर्फ़ ड्राइवर का चार्ज, कोई सर्ज या छुपा ख़र्च नहीं। गाड़ी और ईंधन आपका।"
      >
        <HindiPrices />
      </Section>

      <Section
        id="trust"
        eyebrow="भरोसा"
        title="आपकी कार चलाने से पहले चार जाँच"
        lede="बुकिंग की कीमत कुछ भी हो, ड्राइवर का स्तर वही रहता है।"
      >
        <HindiPillars />
      </Section>

      <Section
        tone="subtle"
        id="cities"
        eyebrow="शहर"
        title="हम कहाँ-कहाँ हैं"
        lede="चार शहर, हर शहर में वेरिफ़ाइड ड्राइवर, दिन-रात।"
      >
        <HindiCities />
      </Section>

      <Section id="faq" eyebrow="सवाल-जवाब" title="अक्सर पूछे जाने वाले सवाल">
        <div className="max-w-3xl">
          <Accordion items={faqsHi} name="hi-faq" defaultOpenFirst />
        </div>
      </Section>

      <HindiClosing
        title="अभी ड्राइवर चाहिए?"
        lede={`कॉल करें — ${cityListHi} में कहीं भी, पुलिस-वेरिफ़ाइड और नशामुक्त ड्राइवर लगभग 30 मिनट में पहुँचता है।`}
      />

      <JsonLd data={hindiPageSchema({ path: '/hi/', name: TITLE, description: DESCRIPTION })} />
      <JsonLd data={faqSchema(faqsHi)} />
    </div>
  );
}

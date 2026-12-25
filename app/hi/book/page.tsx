import type { Metadata } from 'next';

import { JsonLd } from '@/components/JsonLd';
import { BookingPage } from '@/components/sections/BookingPage';
import { cityListHi } from '@/lib/content-hi';
import { hindiPageSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { priceText } from '@/lib/settings';

const TITLE = 'ड्राइवर ऑनलाइन बुक करें — 24 घंटे';
const DESCRIPTION = `${cityListHi} में अपनी कार के लिए पुलिस-वेरिफ़ाइड ड्राइवर बुक करें। घंटे, दिन और जगह चुनें, पक्का हम फ़ोन पर करेंगे। ${priceText.startingFrom} से।`;

export const metadata: Metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: '/hi/book/',
  languages: { en: '/book/', hi: '/hi/book/' },
  locale: 'hi_IN',
});

export default function HindiBookPage() {
  return (
    <div lang="hi">
      <BookingPage lang="hi" />
      <JsonLd data={hindiPageSchema({ path: '/hi/book/', name: TITLE, description: DESCRIPTION })} />
    </div>
  );
}

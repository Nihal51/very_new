import type { Metadata } from 'next';

import { JsonLd } from '@/components/JsonLd';
import { BookingPage } from '@/components/sections/BookingPage';
import { breadcrumbSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { priceText } from '@/lib/settings';

export const metadata: Metadata = pageMeta({
  title: 'Book a Verified Driver — 30-Minute Arrival',
  description:
    `Book a police-verified driver for your own car in Raipur, Bhilai, Durg or Bilaspur. Choose the hours, the day and the place; we confirm by phone. From ${priceText.startingFrom}.`,
  path: '/book/',
  languages: { en: '/book/', hi: '/hi/book/' },
});

export default function BookPage() {
  return (
    <>
      <BookingPage />
      <JsonLd data={breadcrumbSchema([{ name: 'Book a driver', path: '/book/' }])} />
    </>
  );
}

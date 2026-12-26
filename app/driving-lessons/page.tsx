import type { Metadata } from 'next';
import Link from 'next/link';

import { LanguageLink } from '@/components/hi/HindiBlocks';
import { JsonLd } from '@/components/JsonLd';
import { ClosingCTA } from '@/components/sections/ClosingCTA';
import { PageHero } from '@/components/sections/PageHero';
import { Accordion } from '@/components/ui/Accordion';
import { ButtonAnchor } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Section } from '@/components/ui/Section';
import { CheckIcon, PhoneIcon, WhatsappIcon } from '@/components/icons';
import { breadcrumbSchema, drivingLessonsSchema, faqSchema } from '@/lib/schema';
import { pageMeta } from '@/lib/seo';
import { priceText, settings } from '@/lib/settings';
import { formatPhone, site, telHref, waHref } from '@/lib/site';

/**
 * Driving lessons in the customer's own car: a DriveBuddy trainer comes to the
 * learner, one lesson a day, Basic or Advanced course. Booked on WhatsApp or a
 * call (the online form has no course package yet); prices and days come from
 * site-settings.ts → lessons.
 */

const l = settings.lessons;
const hours = l.hoursPerLesson === 1 ? '1 hour' : `${l.hoursPerLesson} hours`;
const trail = [{ name: 'Driving lessons', path: '/driving-lessons/' }];

const ask = (course: string) =>
  `Hi DriveBuddy, I want driving lessons in my own car: the ${course} course.\nLearner's name:\nLicence: learner's / full\nCar: manual / automatic, model:\nArea:\nStart date and daily time:`;

export const metadata: Metadata = pageMeta({
  title: 'Car Driving Classes in Raipur, in Your Own Car',
  description: `Car driving lessons at home in Raipur: a licensed DriveBuddy trainer teaches in your own car. Basic ${l.basicDays} days ${priceText.lessonsBasic}, Advanced ${l.advancedDays} days ${priceText.lessonsAdvanced}.`,
  path: '/driving-lessons/',
  languages: { en: '/driving-lessons/', hi: '/hi/driving-lessons/' },
});

const courses = [
  {
    name: 'Basic',
    price: priceText.lessonsBasic,
    days: l.basicDays,
    body: 'From the first time behind the wheel to driving in city traffic: controls, gears, turning, slopes, parking and reversing.',
  },
  {
    name: 'Advanced',
    price: priceText.lessonsAdvanced,
    days: l.advancedDays,
    body: `Everything in Basic, plus ${l.advancedDays - l.basicDays} more days: peak-hour traffic, tight parking, night driving, highway driving and emergencies.`,
  },
];

const steps = [
  { title: 'Choose a course', body: 'WhatsApp or call us with the learner’s licence, the car and a daily time that suits you.' },
  { title: 'Meet your trainer', body: 'A senior, verified DriveBuddy trainer comes to your home at the same time every day.' },
  { title: 'Start where it is quiet', body: 'The first days are on an empty ground or quiet colony roads, until you are in control.' },
  { title: 'Out on real roads', body: 'Step by step to city traffic, parking and, in Advanced, night and highway driving.' },
];

const plan = [
  'Car controls, seat and mirrors, starting and stopping',
  'Clutch control, gear changes and slow driving',
  'Turning, steering control and stopping on a line',
  'Quiet roads, indicators and lane discipline',
  'Slopes, speed breakers and U-turns',
  'Light traffic, signals and giving way',
  'Parking: straight and angle',
  'Reversing and turning in tight spaces',
  'City traffic at normal hours',
  'A test-style drive, with feedback',
  'Peak-hour traffic and busy junctions',
  'Parallel parking and tight spots',
  'Night driving: headlights, glare and low light',
  'Highway driving: speed, overtaking and lane changes',
  'Defensive driving, emergencies and a final check',
];

const why = [
  'Learn in the car you will actually drive, manual or automatic',
  'The trainer comes to you, at the same time every day',
  'Senior, police-verified and KYC-checked DriveBuddy trainers',
  'Patient, calm teaching, with safe places to start',
  'Ready for the RTO driving test at the end',
];

const faqs = [
  {
    q: 'Is DriveBuddy a driving school in Raipur?',
    a: `Yes. DriveBuddy runs licensed car driving classes in Raipur, taught at your home in your own car: the trainer comes to you every day. Choose the Basic course (${l.basicDays} days, ${priceText.lessonsBasic}) or Advanced (${l.advancedDays} days, ${priceText.lessonsAdvanced}).`,
  },
  {
    q: 'Do I need a licence to start?',
    a: 'Yes, at least a learner’s licence. A learner drives with an “L” plate on the car and the trainer in the seat beside them, as the law requires. We do not teach anyone without a licence.',
  },
  {
    q: 'Can I learn in my own car?',
    a: 'Yes, that is how DriveBuddy lessons work: the trainer comes to you and teaches in your car, manual or automatic. Please keep its RC, insurance and pollution papers valid and some fuel in it.',
  },
  {
    q: 'Is my car insured while I learn?',
    a: 'Most private car insurance covers a driver with a learner’s licence when a licensed driver sits beside them. Please check your policy before the first lesson; any damage during a lesson is settled through the car’s insurance.',
  },
  {
    q: 'What is the difference between Basic and Advanced?',
    a: `Basic is ${l.basicDays} daily lessons (${priceText.lessonsBasic}) from the first drive to city traffic. Advanced is ${l.advancedDays} daily lessons (${priceText.lessonsAdvanced}): the same, plus peak-hour traffic, tight parking, night and highway driving.`,
  },
  {
    q: 'How long is each lesson?',
    a: `${hours} a day, at the time you choose. If you miss a day and tell us in time, it is added at the end of the course.`,
  },
  {
    q: 'Will you get me a driving licence?',
    a: 'No. We train you and prepare you for the driving test; the RTO tests you and issues the licence.',
  },
  {
    q: 'Which cities?',
    a: 'Raipur first. Ask us for Bhilai, Durg and Bilaspur.',
  },
];

export default function DrivingLessonsPage() {
  return (
    <>
      <PageHero
        eyebrow="Driving school in Raipur"
        title="Car driving lessons in Raipur, in your own car"
        lede={`A patient, verified trainer comes to you and teaches in the car you will actually drive, ${hours} a day. Basic course ${l.basicDays} days, Advanced ${l.advancedDays} days.`}
        trail={trail}
        actions={
          <>
            <ButtonAnchor href={waHref(ask('Basic or Advanced'))} target="_blank" rel="noopener noreferrer" size="lg">
              <WhatsappIcon className="size-5" />
              Book on WhatsApp
            </ButtonAnchor>
            <ButtonAnchor href={telHref} variant="outline" size="lg">
              <PhoneIcon className="size-5" />
              <span className="tabular">{formatPhone(site.phone)}</span>
            </ButtonAnchor>
          </>
        }
      />

      <Section id="courses" eyebrow="Courses" title="Two courses, one lesson a day">
        <ul className="grid gap-5 lg:grid-cols-2">
          {courses.map((c) => (
            <li key={c.name}>
              <Card className="flex h-full flex-col">
                <h3 className="font-display text-xl font-semibold">{c.name}</h3>
                <p className="mt-2 text-2xl font-bold tabular">{c.price}</p>
                <p className="text-fg-subtle text-sm">
                  {c.days} days · {hours} a day
                </p>
                <p className="text-fg-muted mt-3 text-[0.9375rem]">{c.body}</p>
                <div className="mt-auto pt-5">
                  <ButtonAnchor href={waHref(ask(c.name))} target="_blank" rel="noopener noreferrer" variant="outline" size="sm">
                    <WhatsappIcon className="size-4" />
                    Book {c.name}
                  </ButtonAnchor>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="subtle" id="how" eyebrow="How it works" title="From the first day to city roads">
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title}>
              <Card className="h-full">
                <p className="text-accent-text font-display text-sm font-bold">0{i + 1}</p>
                <h3 className="font-display mt-1 text-lg font-semibold">{s.title}</h3>
                <p className="text-fg-muted mt-2 text-[0.9375rem]">{s.body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="plan" eyebrow="Day by day" title="What you learn each day">
        <Card>
          <ol className="flex flex-col gap-3">
            {plan.slice(0, l.advancedDays).map((item, i) => (
              <li key={item} className="flex gap-3 text-[0.9375rem]">
                <span className="text-accent-text font-display w-14 shrink-0 font-bold tabular">Day {i + 1}</span>
                <span className="text-fg-muted">
                  {item}
                  {i === l.basicDays && <span className="text-fg-subtle"> · Advanced from here</span>}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </Section>

      <Section tone="subtle" id="why" eyebrow="Why DriveBuddy" title="Your car. Our trainer.">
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
        <p className="text-fg-subtle mt-4 text-sm">
          Already drive, but need someone to drive you?{' '}
          <Link href="/services/" className="text-accent-text underline underline-offset-2">
            Book a driver
          </Link>{' '}
          by the hour, the day or the month.
        </p>
        <LanguageLink href="/hi/driving-lessons/" lang="hi" label="हिंदी में पढ़ें" className="mt-6" />
      </Section>

      <Section id="faq" eyebrow="Questions" title="Driving lessons, answered">
        <Accordion items={faqs} name="lessons-faq" defaultOpenFirst />
      </Section>

      <ClosingCTA
        title="Ready to start driving?"
        lede="WhatsApp or call us with the learner’s licence and car, and we fix your trainer and daily time."
      />

      <JsonLd data={drivingLessonsSchema()} />
      <JsonLd data={faqSchema(faqs)} />
      <JsonLd data={breadcrumbSchema(trail)} />
    </>
  );
}

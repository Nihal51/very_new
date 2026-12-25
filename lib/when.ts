/**
 * The booking form's day and time choices — always in India time, whatever the
 * phone's own time zone (a son abroad booking for his parents). A booking's
 * `preferredTime` is India time as text, "2026-12-27T09:00"; '' = as soon as
 * possible. The alerts robot and /admin read exactly that shape.
 */

export type Lang = 'en' | 'hi';

const IST_MS = 330 * 60_000;
const two = (n: number) => String(n).padStart(2, '0');

/** Now (or any instant) as India time text: "2026-12-26T09:05". */
export const istStamp = (ms: number) => new Date(ms + IST_MS).toISOString().slice(0, 16);

/** The date in India, `plus` days from `ms`: "2026-12-27". */
export const istDay = (ms: number, plus = 0) => istStamp(ms + plus * 86_400_000).slice(0, 10);

/** Half hours of the day in the order people look for them: morning first, after midnight last. */
export const TIME_GROUPS = (
  [
    ['morning', 5, 12],
    ['afternoon', 12, 17],
    ['evening', 17, 21],
    ['night', 21, 24],
    ['midnight', 0, 5],
  ] as const
).map(([id, from, to]) => ({
  id,
  times: Array.from({ length: (to - from) * 2 }, (_, i) => `${two(from + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`),
}));

/** The times still open on `day`: nothing that has passed; a night driver starts between 8 PM and midnight. */
export function openTimes(day: string, nowMs: number, night = false) {
  const now = istStamp(nowMs);
  return TIME_GROUPS.map((g) => ({
    id: g.id,
    times: g.times.filter((t) => `${day}T${t}` > now && (!night || t >= '20:00')),
  })).filter((g) => g.times.length > 0);
}

const DAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
};
const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
};

/** "09:00" → "9:00 AM" / "सुबह 9 बजे". */
export function timeWords(time: string, lang: Lang): string {
  const h = Number(time.slice(0, 2));
  const min = time.slice(3, 5);
  const h12 = h % 12 || 12;
  if (lang === 'en') return `${h12}:${min} ${h < 12 ? 'AM' : 'PM'}`;
  const part = h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात';
  return `${part} ${h12}${min === '00' ? '' : `:${min}`} बजे`;
}

/** "Tomorrow, Sunday 27 December" — the date is always said: Hindi "कल" alone also means yesterday. */
export function dayWords(day: string, lang: Lang, nowMs: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  const date = `${DAYS[lang][d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]}`;
  const near =
    day === istDay(nowMs) ? { en: 'Today', hi: 'आज' } : day === istDay(nowMs, 1) ? { en: 'Tomorrow', hi: 'कल' } : null;
  return near ? `${near[lang]}, ${date}` : date;
}

/**
 * The booking form's day and time choices — always in India time, whatever the
 * phone's own time zone (a son abroad booking for his parents). A booking's
 * `preferredTime` is India time as text, "2026-12-27T09:00"; '' = as soon as
 * possible. The alerts robot and /admin read exactly that shape.
 */

export type Lang = 'en' | 'hi';

const IST_MS = 330 * 60_000;

/** Now (or any instant) as India time text: "2026-12-26T09:05". */
export const istStamp = (ms: number) => new Date(ms + IST_MS).toISOString().slice(0, 16);

/** The date in India, `plus` days from `ms`: "2026-12-27". */
export const istDay = (ms: number, plus = 0) => istStamp(ms + plus * 86_400_000).slice(0, 10);

/**
 * The stamp of a time picked for `day`. Midnight to 4 AM is that night, as
 * people say it: 1 AM for 31 December is 1 January. Only "today", asked before
 * 4 AM, means this same night. The form reads the date back.
 */
export function stampOf(day: string, time: string, nowMs: number): string {
  const now = istStamp(nowMs);
  const thisNight = day === now.slice(0, 10) && now.slice(11) < '04:00';
  return `${time < '04:00' && !thisNight ? istDay(Date.parse(`${day}T00:00:00+05:30`), 1) : day}T${time}`;
}

/** Where the clock starts: 9 AM, or for today the next full hour that leaves time to come. */
export const firstTime = (day: string, nowMs: number) => (day === istDay(nowMs) ? `${istStamp(nowMs + 90 * 60_000).slice(11, 13)}:00` : '09:00');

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

/** "Sun 27 Dec" / "रवि 27 दिसंबर": next to "Today" and "Tomorrow". */
export function shortDay(day: string, lang: Lang): string {
  const d = new Date(`${day}T00:00:00Z`);
  const [name, month] = [DAYS[lang][d.getUTCDay()]!, MONTHS[lang][d.getUTCMonth()]!];
  return lang === 'en' ? `${name.slice(0, 3)} ${d.getUTCDate()} ${month.slice(0, 3)}` : `${name.replace('वार', '')} ${d.getUTCDate()} ${month}`;
}

/** "Tomorrow, Sunday 27 December" — the date is always said: Hindi "कल" alone also means yesterday. */
export function dayWords(day: string, lang: Lang, nowMs: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  const date = `${DAYS[lang][d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]}`;
  const near =
    day === istDay(nowMs) ? { en: 'Today', hi: 'आज' } : day === istDay(nowMs, 1) ? { en: 'Tomorrow', hi: 'कल' } : null;
  return near ? `${near[lang]}, ${date}` : date;
}

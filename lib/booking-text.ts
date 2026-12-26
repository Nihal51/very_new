/**
 * Every word of the booking form, in English and Hindi. The Hindi is how people
 * speak here (ड्राइवर, बुकिंग, WhatsApp stay as they are), not textbook Hindi.
 * No price is typed: they come from site-settings.ts through priceText.
 */

import { cities } from './content';
import { cityHi } from './content-hi';
import { bookAheadTowns, OTHER_PLACE } from './local-seo';
import { priceText, rupees, settings } from './settings';
import type { Lang } from './when';

const { basic, premium, threeHours, oneHour, fullDay, twelveHours, nightExtra, mealAllowance, outstation, localExtraHour } = priceText;
const m = settings.monthly;
const dropFrom = rupees(settings.prices.outstationNear[0]?.from ?? settings.outstation.oneWay.minimum);
const monthlyFrom = rupees(m.basic.from);
const joiningFrom = rupees((m.basic.from * m.joiningFeePercent) / 100);

const en = {
  /** The booking page's h1: a small line; the question under it is the big one. */
  heading: 'Book a driver for your car',
  tripTitle: 'How long do you need a driver?',
  /** Under the choices. */
  hoursNote: `The hours are inside the city. Each extra hour is ${localExtraHour}. Fuel, toll and parking are yours.`,
  /** The choices, by package: name, price, what to know. */
  tiles: {
    '1-hour-300': ['1 hour', oneHour],
    '3-hours-600': ['3 hours', threeHours],
    'local-full-day': ['8 hours', fullDay],
    'local-12-hours': ['12 hours', twelveHours],
    outside: ['Outstation trip', `${outstation} a day`, 'Driver’s food is extra'],
    oneway: ['One-way drop', `from ${dropFrom}`, 'Driver’s ticket home is extra'],
    monthly: ['Monthly driver', `from ${monthlyFrom}`, `${m.hoursPerDay} hours a day, ${m.daysOffPerMonth} days off`],
    'medical-emergency': ['Hospital', 'price on the call'],
    'wedding-event': ['Wedding or event', 'price on the call'],
  } as Record<string, [string, string, string?]>,
  roundTrip: 'Go and come back',
  oneWay: 'One way only',
  where: 'Where do you want to go?',
  from: 'From',
  to: 'To',
  wherePlaceholder: 'Type a city or town',
  daysTitle: 'When will you come back?',
  day: (n: number) => (n === 1 ? 'Same day' : `${n} days`),
  moreDays: 'More days',
  nonstop: 'Drive day and night, without a night’s rest',
  plans: { 'monthly-basic': ['Basic', `${basic} a month`], 'monthly-premium': ['Premium', `${premium} a month`] } as Record<string, [string, string]>,
  joining: `A one-time joining fee is extra, from ${joiningFrom}.`,
  tripNote: `Fuel, toll and parking are extra. Please give the driver his meals, or ${mealAllowance} a day.`,
  ticketNote: 'You also pay his ticket home.',
  priceDetails: 'How we work out the price',
  whenTitle: 'When do you need the driver?',
  startTitle: 'From which day?',
  whenChoices: { now: 'As soon as possible', today: 'Today', tomorrow: 'Tomorrow', date: 'Another date' } as Record<string, string>,
  arrival: 'We aim for about 30 minutes in the city',
  bookAhead: 'We tell you the time on the call',
  date: 'Which date?',
  time: 'What time?',
  nightNote: `Between 12 AM and 5 AM: ${nightExtra} extra`,
  nightSum: (price: string, extra: string) => `${price} + ${extra} for the night`,
  city: 'City',
  otherCity: 'Other',
  chooseTown: 'Choose your town',
  pickup: 'Where should the driver come?',
  area: 'Or write the area or landmark',
  pickupPlaceholder: 'Near Shiv Mandir, Shankar Nagar',
  pickupOther: 'Write your town or village too.',
  locate: 'Use my location',
  located: 'Location added',
  showMap: 'See it on the map',
  pin: 'Pin on map',
  dragPin: 'Drag the pin, or tap the map, to mark the exact spot.',
  remove: 'Remove',
  noLocation: 'We could not get your location. Please write the address.',
  youTitle: 'Which number should we call?',
  phone: 'Mobile number',
  phonePlaceholder: '10-digit number',
  name: 'Your name',
  loggedIn: (name: string) => `Logged in as ${name}. This booking will show in My account.`,
  next: 'Next',
  back: 'Back',
  step: (n: number, of: number) => `Step ${n} of ${of}`,
  request: 'Send request',
  sending: 'Sending…',
  noPayment: 'No payment now. We call you to confirm.',
  driverDetails: 'We send the driver’s details on WhatsApp before he starts.',
  slow: 'Still sending. Your internet is slow. To be safe, please send it on WhatsApp or call us.',
  failed: 'We could not save your request',
  failedHelp: 'Please send it on WhatsApp or call us. Your details are already filled in.',
  call: 'Call',
  callUs: 'Call DriveBuddy',
  whatsapp: 'WhatsApp',
  errors: {
    pkg: 'Choose how long you need a driver.',
    dest: 'Tell us where you want to go.',
    sameCity: 'You are already in this city. Go back and choose the hours.',
    city: 'Choose your city.',
    days: 'Choose how many days you need the driver.',
    when: 'Choose when you need the driver.',
    date: 'Choose a date.',
    time: 'Choose a time.',
    past: 'This time has passed. Choose a later one.',
    pickup: 'Write your area or a landmark.',
    phone: (n: number) => (n ? `Enter 10 digits. You have entered ${n}.` : 'Enter your mobile number.'),
    phoneWrong: 'This does not look like an Indian mobile number. Please check it.',
    name: 'Write your name.',
    notes: 'Please keep the note under 500 characters.',
  },
  success: 'We got your request',
  successCall: (phone: string) => `We will call or WhatsApp ${phone} to confirm.`,
  successNote: 'Your driver is booked only after we confirm.',
  price: 'Price',
  about: (range: string) => `about ${range}`,
  payAfter: 'pay after the trip',
  onCall: 'told on the call',
  tripRow: 'Service',
  whenRow: 'When',
  pickupRow: 'Pickup',
  sendCopy: 'Send a copy on WhatsApp',
  sendCopyNote: 'Not necessary. We already have your request.',
  another: 'Make another booking',
  waSent: 'Hi DriveBuddy, I sent a request on your website.',
  waNew: 'Hi DriveBuddy, I would like to book a driver.',
  mobileRow: 'Mobile',
  nameRow: 'Name',
  notesRow: 'Notes',
};

const hi: typeof en = {
  heading: 'अपनी कार के लिए ड्राइवर बुक करें',
  tripTitle: 'ड्राइवर कितनी देर चाहिए?',
  hoursNote: `ये घंटे शहर के अंदर के हैं। हर एक्स्ट्रा घंटे के ${localExtraHour}। पेट्रोल, टोल और पार्किंग आपकी।`,
  tiles: {
    '1-hour-300': ['1 घंटा', oneHour],
    '3-hours-600': ['3 घंटे', threeHours],
    'local-full-day': ['8 घंटे', fullDay],
    'local-12-hours': ['12 घंटे', twelveHours],
    outside: ['आउटस्टेशन ट्रिप', `${outstation} रोज़`, 'ड्राइवर का खाना अलग'],
    oneway: ['वन-वे ड्रॉप', `${dropFrom} से`, 'ड्राइवर के लौटने का टिकट अलग'],
    monthly: ['महीने का ड्राइवर', `${monthlyFrom} से`, `रोज़ ${m.hoursPerDay} घंटे, महीने में ${m.daysOffPerMonth} छुट्टी`],
    'medical-emergency': ['अस्पताल', 'कीमत कॉल पर'],
    'wedding-event': ['शादी या इवेंट', 'कीमत कॉल पर'],
  },
  roundTrip: 'आना-जाना',
  oneWay: 'सिर्फ़ जाना',
  where: 'कहाँ जाना है?',
  from: 'कहाँ से',
  to: 'कहाँ तक',
  wherePlaceholder: 'शहर का नाम लिखें',
  daysTitle: 'वापस कब आना है?',
  day: (n) => (n === 1 ? 'उसी दिन' : `${n} दिन`),
  moreDays: 'और ज़्यादा दिन',
  nonstop: 'दिन-रात चलें, रात में रुकें नहीं',
  plans: { 'monthly-basic': ['बेसिक', `${basic} महीना`], 'monthly-premium': ['प्रीमियम', `${premium} महीना`] },
  joining: `एक बार की जॉइनिंग फ़ीस अलग, ${joiningFrom} से।`,
  tripNote: `पेट्रोल, टोल और पार्किंग अलग। ड्राइवर को खाना दें, या ${mealAllowance} रोज़।`,
  ticketNote: 'ड्राइवर के लौटने का टिकट भी आपका।',
  priceDetails: 'कीमत कैसे बनी (English में)',
  whenTitle: 'ड्राइवर कब चाहिए?',
  startTitle: 'किस दिन से?',
  whenChoices: { now: 'जितनी जल्दी हो सके', today: 'आज', tomorrow: 'कल', date: 'दूसरी तारीख' },
  arrival: 'शहर में करीब 30 मिनट में पहुँचने की कोशिश',
  bookAhead: 'समय कॉल पर बताएँगे',
  date: 'कौन सी तारीख?',
  time: 'कितने बजे?',
  nightNote: `रात 12 से सुबह 5 बजे के बीच: ${nightExtra} अलग`,
  nightSum: (price, extra) => `${price} + रात के ${extra}`,
  city: 'शहर',
  otherCity: 'दूसरा',
  chooseTown: 'अपना शहर चुनें',
  pickup: 'ड्राइवर कहाँ आए?',
  area: 'या एरिया, पास की जगह लिखें',
  pickupPlaceholder: 'शिव मंदिर के पास, शंकर नगर',
  pickupOther: 'अपने शहर या गाँव का नाम भी लिखें।',
  locate: 'मेरी लोकेशन भेजें',
  located: 'लोकेशन मिल गई',
  showMap: 'मैप पर देखें',
  pin: 'मैप पर दिखाएँ',
  dragPin: 'पिन को खींचें, या मैप पर टैप करके सही जगह दिखाएँ।',
  remove: 'हटाएँ',
  noLocation: 'लोकेशन नहीं मिली। पता लिख दें।',
  youTitle: 'किस नंबर पर कॉल करें?',
  phone: 'मोबाइल नंबर',
  phonePlaceholder: '10 अंक का नंबर',
  name: 'आपका नाम',
  loggedIn: (name) => `${name}, आप लॉग इन हैं। यह बुकिंग My account में दिखेगी।`,
  next: 'आगे',
  back: 'पीछे',
  step: (n, of) => `${of} में से ${n}`,
  request: 'बुकिंग भेजें',
  sending: 'भेज रहे हैं…',
  noPayment: 'पेमेंट अभी नहीं। हम कॉल करके पक्का करेंगे।',
  driverDetails: 'ड्राइवर के निकलने से पहले उसकी जानकारी WhatsApp पर भेजते हैं।',
  slow: 'अभी भेज रहे हैं। नेट धीमा है। पक्का करने के लिए WhatsApp पर भी भेज दें या कॉल करें।',
  failed: 'रिक्वेस्ट सेव नहीं हो पाई',
  failedHelp: 'WhatsApp पर भेज दें या कॉल करें। आपकी जानकारी पहले से भरी है।',
  call: 'कॉल',
  callUs: 'DriveBuddy को कॉल करें',
  whatsapp: 'WhatsApp',
  errors: {
    pkg: 'पहले चुनें, ड्राइवर कितनी देर चाहिए।',
    dest: 'बताएँ, कहाँ जाना है।',
    sameCity: 'आप इसी शहर में हैं। पीछे जाकर घंटे चुनें।',
    city: 'अपना शहर चुनें।',
    days: 'चुनें, ड्राइवर कितने दिन चाहिए।',
    when: 'बताएँ, ड्राइवर कब चाहिए।',
    date: 'तारीख चुनें।',
    time: 'समय चुनें।',
    past: 'यह समय निकल गया है। आगे का समय चुनें।',
    pickup: 'अपना एरिया या पास की कोई जगह लिखें।',
    phone: (n) => (n ? `10 अंक डालें। अभी ${n} हैं।` : 'अपना मोबाइल नंबर डालें।'),
    phoneWrong: 'यह मोबाइल नंबर सही नहीं लग रहा। एक बार देख लें।',
    name: 'अपना नाम लिखें।',
    notes: 'नोट 500 अक्षरों से छोटा रखें।',
  },
  success: 'आपकी बुकिंग हमें मिल गई',
  successCall: (phone) => `पक्का करने के लिए हम ${phone} पर कॉल या WhatsApp करेंगे।`,
  successNote: 'कॉल के बाद ही बुकिंग पक्की होगी।',
  price: 'कीमत',
  about: (range) => `करीब ${range}`,
  payAfter: 'पेमेंट ट्रिप के बाद',
  onCall: 'कॉल पर बताएँगे',
  tripRow: 'सर्विस',
  whenRow: 'कब',
  pickupRow: 'कहाँ',
  sendCopy: 'WhatsApp पर भी भेजें',
  sendCopyNote: 'ज़रूरी नहीं। बुकिंग हमें मिल चुकी है।',
  another: 'एक और बुकिंग करें',
  waSent: 'नमस्ते DriveBuddy, मैंने आपकी वेबसाइट पर रिक्वेस्ट भेजी है।',
  waNew: 'नमस्ते DriveBuddy, मुझे ड्राइवर बुक करना है।',
  mobileRow: 'मोबाइल',
  nameRow: 'नाम',
  notesRow: 'नोट',
};

export const bookingText = { en, hi };

const TOWNS_HI: Record<string, string> = {
  Rajnandgaon: 'राजनांदगांव',
  Mahasamund: 'महासमुंद',
  'Janjgir-Champa': 'जांजगीर-चांपा',
  Dhamtari: 'धमतरी',
  Korba: 'कोरबा',
  Raigarh: 'रायगढ़',
  Ambikapur: 'अंबिकापुर',
  Jagdalpur: 'जगदलपुर',
  [OTHER_PLACE]: 'छत्तीसगढ़ में दूसरी जगह',
};

/** A booking city as the customer reads it; the saved value stays the English name (firestore.rules checks it). */
export function cityLabel(name: string, lang: Lang): string {
  if (lang === 'en') return name;
  const city = cities.find((c) => c.name === name);
  return city ? cityHi(city.slug).name : (TOWNS_HI[name] ?? name);
}

/** Areas suggested while typing the pickup, for the four cities. */
export function areasOf(name: string, lang: Lang): readonly string[] {
  const city = cities.find((c) => c.name === name);
  if (!city) return [];
  return lang === 'hi' ? cityHi(city.slug).areas : city.areas;
}

/** Every city the form offers, as saved. */
export const bookingCities = [...cities.map((c) => c.name), ...bookAheadTowns.map((t) => t.name), OTHER_PLACE];

/** The booking page with the choice already made: "/book/?pkg=3-hours-600&city=Bhilai". */
export function bookHref({ pkg, city, lang = 'en' }: { pkg?: string; city?: string; lang?: Lang } = {}): string {
  const q = new URLSearchParams({ ...(pkg && { pkg }), ...(city && { city }) }).toString();
  return `${lang === 'hi' ? '/hi' : ''}/book/${q && `?${q}`}`;
}

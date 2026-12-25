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

const { basic, premium, threeHours, oneHour, fullDay, twelveHours, nightFrom } = priceText;
const m = settings.monthly;
const monthlyFrom = rupees(m.basic.from);

const en = {
  /** The page title; the second part is gold. */
  heading: ['Book a driver', 'for your car'],
  lede: 'Tap what you need. We confirm on the phone. Pay after the trip.',
  tripTitle: 'How long do you need a driver?',
  /** The tiles, by package; 'outside' and 'monthly' open one more choice. */
  tiles: {
    '1-hour-300': ['1 hour', oneHour],
    '3-hours-600': ['3 hours', threeHours],
    'local-full-day': ['8 hours, full day', fullDay],
    'local-12-hours': ['12 hours', twelveHours],
    'night-driver': ['Night driver', `from ${nightFrom}, 8 PM to 6 AM`],
    outside: ['Outside the city', 'price by distance'],
    monthly: ['Monthly driver', `from ${monthlyFrom} a month`],
    'medical-emergency': ['Hospital', 'priority'],
    'wedding-event': ['Wedding or event', 'price on the call'],
  } as Record<string, [string, string]>,
  popular: 'Most popular',
  chargeNote: 'Driver charge only. The car and fuel are yours.',
  wedding: 'Wedding? WhatsApp us',
  hospital: 'Going to hospital? Call now',
  weddingMessage: 'Hi DriveBuddy, I need drivers for a wedding or event.',
  roundTrip: 'Go and come back',
  oneWay: 'One way only',
  where: 'Where do you want to go?',
  wherePlaceholder: 'Type a city, town or state',
  days: 'For how many days?',
  chooseDays: 'Choose days',
  day: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
  nonstop: 'Drive day and night, without a night’s rest',
  planTitle: 'Which plan?',
  plans: {
    ask: ['Not sure', 'tell me on the call'],
    'monthly-basic': ['Basic', `${basic} a month`],
    'monthly-premium': ['Premium', `${premium} a month`],
  } as Record<string, [string, string]>,
  joining: `One-time joining fee extra: ${m.joiningFeePercent}% (Basic) or ${m.premiumJoiningFeePercent}% (Premium) of one month.`,
  whenTitle: 'When do you need the driver?',
  startTitle: 'From which day?',
  whenChoices: { now: 'As soon as possible', today: 'Today', tomorrow: 'Tomorrow', date: 'Pick a date' } as Record<string, string>,
  arrival: 'We aim for about 30 minutes in the city. We confirm the time with you on the call.',
  bookAhead: 'Please book ahead here. We tell you the time and price on the call.',
  date: 'Which date?',
  time: 'What time?',
  chooseTime: 'Choose a time',
  timeGroups: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night', midnight: 'After midnight' } as Record<string, string>,
  noTimeLeft: 'No time is left today. Choose “As soon as possible” or tomorrow.',
  city: 'City',
  otherTowns: 'Other towns: please book ahead',
  pickup: 'Where should the driver come?',
  area: 'Area or landmark',
  pickupPlaceholder: 'Near Shiv Mandir, Shankar Nagar',
  pickupOther: 'Write your town or village too.',
  locate: 'Use my location',
  located: 'Location added',
  showMap: 'See it on the map',
  pin: 'Pin on map',
  dragPin: 'Drag the pin, or tap the map, to mark the exact spot.',
  remove: 'Remove',
  noLocation: 'We could not get your location. Please write the address.',
  phone: 'Your mobile number',
  phonePlaceholder: '10-digit number',
  phoneHint: 'We call this number to confirm.',
  name: 'Your name',
  addNote: 'Add a note (automatic car, extra stops…)',
  loggedIn: (name: string) => `Logged in as ${name}. This booking will show in My account.`,
  request: 'Request driver',
  sending: 'Sending…',
  noPayment: 'No payment now. We call you to confirm.',
  missing: 'Please fill in what is marked in red.',
  slow: 'Still sending. Your internet is slow. To be safe, please send it on WhatsApp or call us.',
  failed: 'We could not save your request',
  failedHelp: 'Please send it on WhatsApp or call us. Your details are already filled in.',
  call: 'Call',
  callUs: 'Call DriveBuddy',
  whatsapp: 'WhatsApp',
  errors: {
    pkg: 'Choose how long you need a driver.',
    dest: 'Tell us where you want to go.',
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
  success: 'Request received',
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
  heading: ['अपनी कार के लिए', 'ड्राइवर बुक करें'],
  lede: 'जो चाहिए उस पर टैप करें। पक्का फ़ोन पर होगा। पेमेंट ट्रिप के बाद।',
  tripTitle: 'ड्राइवर कितनी देर के लिए चाहिए?',
  tiles: {
    '1-hour-300': ['1 घंटा', oneHour],
    '3-hours-600': ['3 घंटे', threeHours],
    'local-full-day': ['8 घंटे, पूरा दिन', fullDay],
    'local-12-hours': ['12 घंटे', twelveHours],
    'night-driver': ['रात का ड्राइवर', `${nightFrom} से, रात 8 – सुबह 6`],
    outside: ['शहर से बाहर', 'कीमत दूरी के हिसाब से'],
    monthly: ['महीने भर का ड्राइवर', `${monthlyFrom} महीना से`],
    'medical-emergency': ['अस्पताल', 'सबसे पहले'],
    'wedding-event': ['शादी या इवेंट', 'कीमत कॉल पर'],
  },
  popular: 'सबसे ज़्यादा पसंद',
  chargeNote: 'सिर्फ़ ड्राइवर का चार्ज। गाड़ी और पेट्रोल आपका।',
  wedding: 'शादी है? WhatsApp करें',
  hospital: 'अस्पताल जाना है? अभी कॉल करें',
  weddingMessage: 'नमस्ते DriveBuddy, मुझे शादी या इवेंट के लिए ड्राइवर चाहिए।',
  roundTrip: 'आना-जाना',
  oneWay: 'सिर्फ़ जाना',
  where: 'कहाँ जाना है?',
  wherePlaceholder: 'शहर का नाम English में लिखें, जैसे Nagpur',
  days: 'कितने दिन के लिए?',
  chooseDays: 'दिन चुनें',
  day: (n) => `${n} दिन`,
  nonstop: 'दिन-रात चलें, रात में रुकें नहीं',
  planTitle: 'कौन सा प्लान?',
  plans: {
    ask: ['पता नहीं', 'कॉल पर बताएँ'],
    'monthly-basic': ['बेसिक', `${basic} महीना`],
    'monthly-premium': ['प्रीमियम', `${premium} महीना`],
  },
  joining: `एक बार की जॉइनिंग फ़ीस अलग: एक महीने का ${m.joiningFeePercent}% (बेसिक) या ${m.premiumJoiningFeePercent}% (प्रीमियम)।`,
  whenTitle: 'ड्राइवर कब चाहिए?',
  startTitle: 'किस दिन से?',
  whenChoices: { now: 'जितनी जल्दी हो सके', today: 'आज', tomorrow: 'कल', date: 'तारीख चुनें' },
  arrival: 'शहर में करीब 30 मिनट में पहुँचाने की कोशिश रहती है। सही समय कॉल पर बताएँगे।',
  bookAhead: 'यहाँ के लिए पहले से बुक करें। समय और कीमत कॉल पर बताएँगे।',
  date: 'कौन सी तारीख?',
  time: 'कितने बजे?',
  chooseTime: 'समय चुनें',
  timeGroups: { morning: 'सुबह', afternoon: 'दोपहर', evening: 'शाम', night: 'रात', midnight: 'आधी रात के बाद' },
  noTimeLeft: 'आज का समय निकल गया है। “जितनी जल्दी हो सके” या कल चुनें।',
  city: 'शहर',
  otherTowns: 'दूसरे शहर: पहले से बुक करें',
  pickup: 'ड्राइवर कहाँ आए?',
  area: 'एरिया या पास की जगह',
  pickupPlaceholder: 'शिव मंदिर के पास, शंकर नगर',
  pickupOther: 'अपने शहर या गाँव का नाम भी लिखें।',
  locate: 'मेरी लोकेशन लें',
  located: 'लोकेशन मिल गई',
  showMap: 'मैप पर देखें',
  pin: 'मैप पर दिखाएँ',
  dragPin: 'पिन को खींचें, या मैप पर टैप करके सही जगह दिखाएँ।',
  remove: 'हटाएँ',
  noLocation: 'लोकेशन नहीं मिली। पता लिख दें।',
  phone: 'आपका मोबाइल नंबर',
  phonePlaceholder: '10 अंक का नंबर',
  phoneHint: 'पक्का करने के लिए इसी नंबर पर कॉल करेंगे।',
  name: 'आपका नाम',
  addNote: 'कुछ और बताना है? (ऑटोमैटिक कार, रास्ते में रुकना…)',
  loggedIn: (name) => `${name}, आप लॉग इन हैं। यह बुकिंग My account में दिखेगी।`,
  request: 'ड्राइवर मँगाएँ',
  sending: 'भेज रहे हैं…',
  noPayment: 'अभी कोई पेमेंट नहीं। पक्का करने के लिए हम कॉल करेंगे।',
  missing: 'जो लाल रंग में लिखा है, वह भर दें।',
  slow: 'अभी भेज रहे हैं। नेट धीमा है। पक्का करने के लिए WhatsApp पर भी भेज दें या कॉल करें।',
  failed: 'रिक्वेस्ट सेव नहीं हो पाई',
  failedHelp: 'WhatsApp पर भेज दें या कॉल करें। आपकी जानकारी पहले से भरी है।',
  call: 'कॉल',
  callUs: 'DriveBuddy को कॉल करें',
  whatsapp: 'WhatsApp',
  errors: {
    pkg: 'पहले चुनें, ड्राइवर कितनी देर चाहिए।',
    dest: 'बताएँ, कहाँ जाना है।',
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
  success: 'रिक्वेस्ट मिल गई',
  successCall: (phone) => `पक्का करने के लिए हम ${phone} पर कॉल या WhatsApp करेंगे।`,
  successNote: 'हमारे पक्का करने के बाद ही ड्राइवर बुक माना जाएगा।',
  price: 'कीमत',
  about: (range) => `करीब ${range}`,
  payAfter: 'पेमेंट ट्रिप के बाद',
  onCall: 'कॉल पर बताएँगे',
  tripRow: 'सर्विस',
  whenRow: 'कब',
  pickupRow: 'कहाँ',
  sendCopy: 'WhatsApp पर भी भेजें',
  sendCopyNote: 'ज़रूरी नहीं। रिक्वेस्ट हमें मिल चुकी है।',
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

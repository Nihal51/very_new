/**
 * Hindi copy for /hi/ and /hi/cities/<city>/.
 *
 * A large share of searches in Chhattisgarh are typed or spoken in Hindi
 * ("रायपुर में ड्राइवर चाहिए"), and an English page cannot rank for a query it
 * never says. These pages are written in Hindi, not machine-translated: the same
 * facts as the English site, in the words people here actually use — with the
 * English loanwords (ड्राइवर, बुकिंग, एयरपोर्ट) left as they are spoken.
 *
 * Every price and promise here mirrors lib/content.ts. Change one, change both:
 * prices are read from `plans` so they cannot drift, but sentences that quote a
 * figure (the FAQ, the night rate) are plain text and must be edited by hand.
 */

import { cities, plans, services, type Faq } from './content';
import { priceText, settings } from './settings';

/* Like lib/content.ts, no price or phone number is typed here — they come from
   site-settings.ts, so the Hindi pages can never fall out of step with English. */
const phone = settings.contact.phone;
const m = settings.monthly;
const chhutti = (n: number) => (n === 1 ? 'छुट्टी' : 'छुट्टियाँ');

/* ------------------------------------------------------------------ cities */

export type CityHi = {
  name: string;
  badge: string;
  intro: string;
  coverage: string;
  popular: string;
  areas: string[];
  landmarks: string[];
  /** Typical wait, for the meta description. */
  wait: string;
};

export const citiesHi: Record<string, CityHi> = {
  raipur: {
    name: 'रायपुर',
    badge: 'मुख्यालय',
    intro:
      'DriveBuddy की शुरुआत रायपुर से हुई, और आज भी सबसे ज़्यादा ड्राइवर यहीं हैं। शंकर नगर से सुबह 6 बजे की एयरपोर्ट ड्रॉप हो या तेलीबांधा से देर रात की वापसी — वेरिफ़ाइड ड्राइवर आमतौर पर 15 से 20 मिनट की दूरी पर होता है।',
    coverage:
      'मुख्यालय होने की वजह से रायपुर में ड्राइवर सबसे ज़्यादा हैं और इंतज़ार सबसे कम — आमतौर पर 15 से 20 मिनट, रिंग रोड के अंदर अक्सर इससे भी कम। माना एयरपोर्ट की ड्रॉप यहाँ की सबसे आम बुकिंग है, इसलिए हमारे ड्राइवर टर्मिनल का समय अच्छी तरह जानते हैं।',
    popular: 'एयरपोर्ट ट्रांसफ़र और रोज़ का ऑफ़िस आना-जाना',
    areas: [
      'शंकर नगर',
      'तेलीबांधा',
      'देवेंद्र नगर',
      'सिविल लाइंस',
      'पंडरी',
      'आमानाका',
      'कबीर नगर',
      'वीआईपी रोड',
    ],
    landmarks: [
      'स्वामी विवेकानंद एयरपोर्ट (माना)',
      'रायपुर जंक्शन रेलवे स्टेशन',
      'एम्स रायपुर',
      'अंबुजा सिटी सेंटर मॉल',
      'मरीन ड्राइव, तेलीबांधा',
    ],
    wait: '15–20 मिनट',
  },
  bhilai: {
    name: 'भिलाई',
    badge: 'पूरा कवरेज',
    intro:
      'भिलाई शिफ़्ट पर चलता है, और हम भी। हमारे ड्राइवर सेक्टरों का रोड ग्रिड और स्टील प्लांट के गेट का समय जानते हैं, जिससे शिफ़्ट बदलने के समय का पिकअप और देर शाम की वापसी आसान हो जाती है।',
    coverage:
      'कवरेज पूरे सेक्टर ग्रिड के साथ सुपेला, स्मृति नगर और जुनवानी तक है। भिलाई का बड़ा हिस्सा प्लांट की शिफ़्ट के हिसाब से चलता है, इसलिए हम रात 8 से सुबह 6 बजे के लिए अतिरिक्त ड्राइवर रखते हैं — यहाँ नाइट बुकिंग सच में रात की सेवा है, अपवाद नहीं।',
    popular: 'नाइट सेफ़्टी ड्राइवर और शिफ़्ट बदलने का पिकअप',
    areas: [
      'सेक्टर 1 से सेक्टर 10',
      'नेहरू नगर',
      'सुपेला',
      'खुर्सीपार',
      'स्मृति नगर',
      'कोहका',
      'जुनवानी',
    ],
    landmarks: [
      'भिलाई स्टील प्लांट',
      'सेक्टर 9 अस्पताल',
      'सूर्या ट्रेज़र आइलैंड मॉल',
      'मैत्री बाग',
      'आईआईटी भिलाई',
    ],
    wait: 'लगभग 30 मिनट',
  },
  durg: {
    name: 'दुर्ग',
    badge: 'पूरा कवरेज',
    intro:
      'दुर्ग में बाज़ार की गलियाँ संकरी हैं और त्योहारों में ट्रैफ़िक भारी रहता है, इसलिए हम वही ड्राइवर भेजते हैं जो रोज़ यहीं गाड़ी चलाते हैं। रेलवे स्टेशन और ज़िला अस्पताल की बुकिंग यहाँ सबसे ज़्यादा होती है।',
    coverage:
      'दुर्ग शहर और भिलाई–दुर्ग कॉरिडोर को हम एक ज़ोन मानते हैं, इसलिए पद्मनाभपुर या मोहन नगर का पिकअप दोनों शहरों के ड्राइवरों से पूरा होता है। सामान्य ट्रैफ़िक में 20 से 25 मिनट लगते हैं, गंजपारा के आसपास त्योहारों के हफ़्तों में थोड़ा ज़्यादा।',
    popular: 'रेलवे स्टेशन और अस्पताल आना-जाना',
    areas: [
      'पद्मनाभपुर',
      'पोटिया',
      'बोरसी',
      'शांति नगर',
      'गंजपारा',
      'मोहन नगर',
      'पोलसाईपारा',
    ],
    landmarks: [
      'दुर्ग जंक्शन रेलवे स्टेशन',
      'ज़िला अस्पताल दुर्ग',
      'भिलाई–दुर्ग बाईपास',
      'पाटन रोड कॉरिडोर',
      'गवर्नमेंट इंजीनियरिंग कॉलेज',
    ],
    wait: '20–25 मिनट',
  },
  bilaspur: {
    name: 'बिलासपुर',
    badge: 'पूरा कवरेज',
    intro:
      'बिलासपुर में छात्रों की बड़ी आबादी है और एक व्यस्त मेडिकल कॉरिडोर भी। हमारे ड्राइवर दोनों संभालते हैं — बेवक़्त कैंपस आना-जाना और बुज़ुर्ग मरीज़ों के साथ आराम से अस्पताल की यात्रा।',
    coverage:
      'व्यापार विहार, सरकंडा, मंगला और तिफरा में हम सबसे जल्दी पहुँचते हैं; कोनी और यूनिवर्सिटी की तरफ़ कुछ मिनट ज़्यादा लगते हैं। सिम्स और अपोलो की वजह से यहाँ मेडिकल ट्रांसपोर्ट की बुकिंग सबसे ज़्यादा है, इसलिए धैर्यवान, आराम से चलाने वाले ड्राइवर ही भेजे जाते हैं।',
    popular: 'मेडिकल ट्रांसपोर्ट और यूनिवर्सिटी कैंपस आना-जाना',
    areas: ['व्यापार विहार', 'सरकंडा', 'तिफरा', 'मंगला', 'तोरवा', 'कोनी', 'नेहरू नगर'],
    landmarks: [
      'बिलासपुर जंक्शन रेलवे स्टेशन',
      'सिम्स अस्पताल (CIMS)',
      'गुरु घासीदास विश्वविद्यालय',
      'अपोलो अस्पताल बिलासपुर',
      'बिलासा देवी केवट एयरपोर्ट',
    ],
    wait: 'लगभग 30 मिनट',
  },
};

/** Hindi copy for a city. Throws at build time if a city has none, so a new English
    city can never ship a half-empty Hindi page. */
export function cityHi(slug: string): CityHi {
  const hi = citiesHi[slug];
  if (!hi) throw new Error(`lib/content-hi.ts: no Hindi copy for city "${slug}"`);
  return hi;
}

/** The four city names joined the Hindi way: "रायपुर, भिलाई, दुर्ग और बिलासपुर". */
export const cityListHi = (() => {
  const names = cities.map((c) => cityHi(c.slug).name);
  return `${names.slice(0, -1).join(', ')} और ${names.at(-1)}`;
})();

/* ---------------------------------------------------------------- services */

export const servicesHi: Record<string, { title: string; short: string }> = {
  'personal-driver': {
    title: 'पर्सनल ड्राइवर',
    short: 'आपकी कार, हमारा ड्राइवर — ऑफ़िस आना-जाना, स्कूल, बाज़ार और रोज़ के काम।',
  },
  'medical-transport': {
    title: 'अस्पताल / मेडिकल ड्राइवर',
    short: 'अस्पताल और क्लिनिक के लिए धैर्यवान ड्राइवर, जो अपॉइंटमेंट ख़त्म होने तक रुकते हैं।',
  },
  'night-safety-driver': {
    title: 'रात का सुरक्षित ड्राइवर',
    short: `रात 8 से सुबह 6 बजे तक, सामान्य कीमत पर; सिर्फ़ रात 12 से सुबह 5 के बीच ${priceText.nightExtra} अलग — महिलाओं, परिवारों और देर से लौटने वालों के लिए।`,
  },
  'airport-outstation': {
    title: 'एयरपोर्ट और आउटस्टेशन',
    short: 'फ़्लाइट ट्रैक करके एयरपोर्ट पिकअप, और लंबी यात्रा के लिए हाईवे के अनुभवी ड्राइवर।',
  },
  'monthly-driver': {
    title: 'मंथली ड्राइवर',
    short: `महीने भर के लिए नियमित, वेरिफ़ाइड ड्राइवर — बेसिक या प्रीमियम प्लान, ${priceText.basicFrom} से।`,
  },
  'wedding-event-driver': {
    title: 'शादी और इवेंट ड्राइवर',
    short: 'आपकी गाड़ियों के लिए ड्राइवर, या ड्राइवर के साथ हर तरह की गाड़ी (सेडान, SUV, लग्ज़री): बारात, मेहमानों का पिकअप और देर रात की ड्रॉप।',
  },
  'one-way-car-drop': {
    title: 'वन-वे कार ड्रॉप',
    short: 'हमारा ड्राइवर आपकी कार दूसरे शहर तक पहुँचाता है और ख़ुद वापस लौटता है।',
  },
};

export function serviceHi(slug: string): { title: string; short: string } {
  const hi = servicesHi[slug];
  if (!hi) throw new Error(`lib/content-hi.ts: no Hindi copy for service "${slug}"`);
  return hi;
}

/* Checked once at import, so a missing translation fails `next build`. */
for (const s of services) serviceHi(s.slug);

/* ----------------------------------------------------------------- pricing */

const planNamesHi: Record<string, { name: string; unit: string }> = {
  '1-hour': { name: '1 घंटा', unit: 'प्रति बुकिंग' },
  '3-hours': { name: '3 घंटे', unit: 'प्रति बुकिंग' },
  '12-hours': { name: 'शहर में 12 घंटे', unit: 'प्रति बुकिंग' },
  'full-day': { name: 'शहर में पूरा दिन (8 घंटे)', unit: 'प्रति दिन' },
  outstation: { name: 'आउटस्टेशन ट्रिप (वन-वे ड्रॉप: दूरी के हिसाब से)', unit: 'प्रति दिन' },
};

/** Price rows for the Hindi pages. Figures come from `plans`, so they cannot drift. */
export const pricesHi: { name: string; price: string; unit: string }[] = [
  ...plans.map((p) => {
    const hi = planNamesHi[p.id];
    if (!hi) throw new Error(`lib/content-hi.ts: no Hindi name for plan "${p.id}"`);
    return { name: hi.name, price: p.price, unit: hi.unit };
  }),
  { name: 'रात का चार्ज (रात 12 – सुबह 5)', price: `+ ${priceText.nightExtra}`, unit: '1, 3, 8 या 12 घंटे की कीमत में एक बार' },
  {
    name: 'मंथली ड्राइवर — बेसिक प्लान',
    price: priceText.basic,
    unit: m.joiningFeePercent > 0 ? 'प्रति माह + एक बार जॉइनिंग फ़ीस' : 'प्रति माह',
  },
  {
    name: 'मंथली ड्राइवर — प्रीमियम प्लान',
    price: priceText.premium,
    unit: m.premiumJoiningFeePercent > 0 ? 'प्रति माह + एक बार जॉइनिंग फ़ीस' : 'प्रति माह, कोई जॉइनिंग फ़ीस नहीं',
  },
  {
    name: 'वन-वे ड्रॉप — दूरी के हिसाब से, रास्ते की रातें और ट्रेन का इंतज़ार',
    price: `पहले ${priceText.oneWayFirstKm} ${priceText.oneWayFirst}`,
    unit: `${priceText.sameDayKm} तक (उसी दिन घर) पूरी ट्रिप की एक कीमत ${priceText.sameDayDrop}; उससे दूर: पहले ${priceText.oneWayFirstKm} ${priceText.oneWayFirst}, फिर ${priceText.oneWayPerKm}/किमी (${priceText.oneWayFartherKm} के बाद ${priceText.oneWayPerKmFarther}/किमी), रास्ते में हर रात ${priceText.oneWayNight}; ${priceText.oneWayWaitKm} से दूर ट्रेन का इंतज़ार — पहले ${priceText.oneWayWaitFree} मुफ़्त, फिर ${priceText.oneWayWaitHour}/घंटा, ज़्यादा से ज़्यादा ${priceText.oneWayWaitMax}; ट्रेन का सफ़र कभी नहीं जुड़ता; कम से कम ${priceText.oneWayMinimum}; टिकट आप बुक करें`,
  },
  { name: 'शादी / इवेंट', price: 'कॉल पर कोटेशन', unit: 'एक तय कीमत' },
];

/* ------------------------------------------------------------------ trust */

export const pillarsHi = [
  {
    title: 'पुलिस वेरिफ़िकेशन',
    body: 'हर ड्राइवर का सरकारी पहचान पत्र और पुलिस बैकग्राउंड चेक — जुड़ने से पहले, बिना किसी अपवाद के।',
  },
  {
    title: 'शराब पर पूरी रोक',
    body: 'हर शिफ़्ट से पहले ब्रेथ एनालाइज़र टेस्ट। एक भी उल्लंघन पर प्लेटफ़ॉर्म से हमेशा के लिए बाहर।',
  },
  {
    title: 'प्रोफ़ेशनल ट्रेनिंग',
    body: 'डिफ़ेंसिव ड्राइविंग, फ़र्स्ट एड और ग्राहक सेवा की ट्रेनिंग — पहली बुकिंग से पहले ज़रूरी।',
  },
  {
    title: '5+ साल का अनुभव',
    body: 'कम से कम पाँच साल की प्रोफ़ेशनल ड्राइविंग, और स्थानीय रास्तों की पूरी जानकारी।',
  },
];

/* --------------------------------------------------------------------- FAQ */

const arrival: Faq = {
  q: 'ड्राइवर कितनी देर में पहुँचता है?',
  a: 'रायपुर, भिलाई, दुर्ग और बिलासपुर में कहीं भी, बुकिंग पक्की होने के करीब 30 मिनट में ड्राइवर पहुँचाने की हमारी कोशिश रहती है। आमतौर पर ट्रैफ़िक और समय के हिसाब से 15 से 20 मिनट लगते हैं।',
};

const night: Faq = {
  q: 'क्या रात में भी ड्राइवर मिलता है?',
  a: `हाँ। DriveBuddy 24 घंटे, सातों दिन चलता है। रात 12 बजे तक सामान्य कीमत है। बुकिंग का कोई भी हिस्सा रात 12 से सुबह 5 बजे के बीच हो, तो एक बार ${priceText.nightExtra} जुड़ते हैं। अकेले सफ़र करने वाली महिलाएँ, परिवार और देर तक ऑफ़िस में रुकने वाले रात का ड्राइवर सबसे ज़्यादा बुक करते हैं।`,
};

const price: Faq = {
  q: 'ड्राइवर का चार्ज या खर्चा कितना है?',
  a: `1 घंटे के ${priceText.oneHour}, 3 घंटे के ${priceText.threeHours}, शहर में पूरे दिन (8 घंटे) के ${priceText.fullDay}, शहर में 12 घंटे के ${priceText.twelveHours} और आउटस्टेशन ट्रिप के ${priceText.outstationSpan} प्रति दिन (दूरी के हिसाब से — पास की जगह सस्ती)। मंथली ड्राइवर बेसिक प्लान में ${priceText.basic} और प्रीमियम में ${priceText.premium} प्रति माह। रात 12 से सुबह 5 बजे के बीच ${priceText.nightExtra} अलग। यह सिर्फ़ ड्राइवर का चार्ज है — गाड़ी और ईंधन आपका। कोई सर्ज प्राइसिंग या छुपा चार्ज नहीं।`,
};

const car: Faq = {
  q: 'क्या गाड़ी भी आप देते हैं?',
  a: 'नहीं। DriveBuddy सिर्फ़ ड्राइवर देता है, गाड़ी नहीं। कार, बीमा और आराम आपका — हम बस आपकी कार चलाने के लिए एक भरोसेमंद ड्राइवर भेजते हैं।',
};

const verified: Faq = {
  q: 'ड्राइवर का वेरिफ़िकेशन कैसे होता है?',
  a: 'हर ड्राइवर चार जाँच से गुज़रता है: सरकारी पहचान पत्र की जाँच, पुलिस बैकग्राउंड चेक, हर शिफ़्ट से पहले ब्रेथ एनालाइज़र टेस्ट, और कम से कम पाँच साल का प्रोफ़ेशनल ड्राइविंग अनुभव।',
};

const monthly: Faq = {
  q: 'क्या महीने भर के लिए ड्राइवर मिल सकता है?',
  a: `हाँ, दो प्लान हैं। बेसिक: ${priceText.basic} प्रति माह${m.joiningFeePercent > 0 ? ` और एक बार की जॉइनिंग फ़ीस (एक महीने का ${priceText.joiningFeePercent})` : ''}। प्रीमियम: ${priceText.premium} प्रति माह${m.premiumJoiningFeePercent > 0 ? ` और एक बार की जॉइनिंग फ़ीस (एक महीने का ${priceText.premiumJoiningFeePercent})` : ', कोई जॉइनिंग फ़ीस नहीं'} — ड्राइवर छुट्टी पर हो तो दूसरा ड्राइवर मुफ़्त, और ड्राइवर कभी भी काम छोड़े तो ${m.replacementDays} दिन में नया वेरिफ़ाइड ड्राइवर। दोनों में रोज़ ${m.hoursPerDay} घंटे, महीने में ${m.daysOffPerMonth} ${chhutti(m.daysOffPerMonth)}, और ज़्यादा घंटों के ${priceText.extraHour} प्रति घंटा। ये कीमतें सामान्य कार और 5+ साल के अनुभव वाले ड्राइवर के लिए हैं; लग्ज़री कार या 10+ साल के अनुभव वाले सीनियर ड्राइवर के लिए मंथली कीमत ज़्यादा होती है, जो कॉल पर बताई जाती है।`,
};

const payment: Faq = {
  q: 'पेमेंट कैसे करें?',
  a: 'कैश, UPI (GPay, PhonePe, Paytm) या बैंक ट्रांसफ़र। रेट बुकिंग के समय ही तय हो जाता है।',
};

const howToBook: Faq = {
  q: 'ड्राइवर कैसे बुक करें?',
  a: `वेबसाइट पर “बुक करें” दबाएँ, घंटे, दिन और जगह चुनें और मोबाइल नंबर डालें — पक्का करने के लिए हम कॉल करते हैं। चाहें तो ${phone} पर कॉल करें या WhatsApp पर पिकअप की जगह और समय भेज दें।`,
};

const number: Faq = {
  q: 'ड्राइवर का नंबर क्या है?',
  a: `ड्राइवर बुक करने के लिए ${phone} पर कॉल या WhatsApp करें, 24 घंटे।`,
};

const oneDay: Faq = {
  q: 'एक दिन के लिए ड्राइवर चाहिए, मिलेगा?',
  a: `हाँ। शहर में पूरे दिन (8 घंटे) के ${priceText.fullDay}, 12 घंटे के ${priceText.twelveHours}। शहर से बाहर ${priceText.outstationSpan} प्रति दिन, दूरी के हिसाब से। गाड़ी और ईंधन आपका।`,
};

export const faqsHi: Faq[] = [arrival, night, price, oneDay, car, verified, monthly, payment, howToBook, number];

/** The questions shown on each Hindi city page. */
export const cityFaqsHi: Faq[] = [arrival, night, verified, car, oneDay, number];

/** Pre-filled WhatsApp message for the Hindi pages. */
export const waMessageHi = (cityName?: string) =>
  cityName
    ? `नमस्ते DriveBuddy, मुझे ${cityName} में ड्राइवर चाहिए।`
    : 'नमस्ते DriveBuddy, मुझे ड्राइवर चाहिए।';

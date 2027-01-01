export type Lang = 'en' | 'si' | 'ta'
export const LANGS: [Lang, string][] = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']]

/** Each line is [English, Sinhala, Tamil]. Keep them short: the screens rely on pictures first. */
export const words = {
  home: ['Home', 'මුල් පිටුව', 'முகப்பு'], schedule: ['Schedule', 'කාලසටහන', 'அட்டவணை'], reports: ['Reports', 'පැමිණිලි', 'புகார்கள்'], map: ['Map', 'සිතියම', 'வரைபடம்'], profile: ['Profile', 'ගිණුම', 'கணக்கு'], stops: ['Stops', 'නැවතුම්', 'நிறுத்தங்கள்'],
  hello: ['Ayubowan', 'ආයුබෝවන්', 'வணக்கம்'], next: ['Next', 'ඊළඟ', 'அடுத்து'], start: ['Get started', 'පටන් ගමු', 'தொடங்கு'], back: ['Back', 'ආපසු', 'பின்'], save: ['Save', 'සුරකින්න', 'சேமி'], saved: ['Saved', 'සුරැකුණා', 'சேமிக்கப்பட்டது'], cancel: ['Cancel', 'අවලංගු', 'ரத்து'], yes: ['Yes', 'ඔව්', 'ஆம்'], no: ['No', 'නැහැ', 'இல்லை'], undo: ['Undo', 'ආපසු හරවන්න', 'செயல்தவிர்'], retry: ['Try again', 'නැවත බලන්න', 'மீண்டும் முயல்க'],
  onb1: ['A cleaner Sri Lanka', 'පිරිසිදු ලංකාවක්', 'தூய்மையான இலங்கை'], onb2: ['Know your pickup day', 'කසළ ගන්න දවස දැනගන්න', 'சேகரிப்பு நாளை அறியுங்கள்'], onb3: ['Report a missed pickup', 'නොගත් කසළ දන්වන්න', 'தவறிய சேகரிப்பை அறிவியுங்கள்'],
  login: ['Log in', 'පිවිසෙන්න', 'உள்நுழை'], logout: ['Log out', 'ඉවත් වන්න', 'வெளியேறு'], register: ['Create account', 'ගිණුමක් සාදන්න', 'கணக்கை உருவாக்கு'], email: ['Email', 'විද්‍යුත් තැපෑල', 'மின்னஞ்சல்'], password: ['Password', 'මුරපදය', 'கடவுச்சொல்'], passwordHint: ['8 or more characters', 'අකුරු 8ක් හෝ වැඩි', '8 அல்லது அதிக எழுத்துகள்'], name: ['Full name', 'සම්පූර්ණ නම', 'முழுப் பெயர்'], phone: ['Phone', 'දුරකථනය', 'தொலைபேசி'], address: ['Address', 'ලිපිනය', 'முகவரி'], driverId: ['Driver ID', 'රියදුරු අංකය', 'ஓட்டுநர் எண்'], driverLogin: ['Driver login', 'රියදුරු පිවිසුම', 'ஓட்டுநர் உள்நுழைவு'], badLogin: ['Wrong login or password.', 'පිවිසුම හෝ මුරපදය වැරදියි.', 'உள்நுழைவு அல்லது கடவுச்சொல் தவறு.'], wrongApp: ['This account is for another CleenFleet app.', 'මේ ගිණුම වෙනත් CleenFleet යෙදුමකට.', 'இந்தக் கணக்கு வேறு CleenFleet செயலிக்கானது.'],
  yourHome: ['Where is your home?', 'ඔබේ නිවස කොහෙද?', 'உங்கள் வீடு எங்கே?'], street: ['Street', 'පාර', 'தெரு'], useGps: ['Use my location', 'මගේ ස්ථානය ගන්න', 'என் இருப்பிடம்'], noGps: ['Location is off', 'ස්ථානය අක්‍රියයි', 'இருப்பிடம் முடக்கம்'],
  offline: ['Offline', 'සම්බන්ධතාව නෑ', 'இணைப்பு இல்லை'], today: ['Today', 'අද', 'இன்று'], tomorrow: ['Tomorrow', 'හෙට', 'நாளை'], nextPickup: ['Next pickup', 'ඊළඟ වාරය', 'அடுத்த சேகரிப்பு'], noPickup: ['No pickup today', 'අද කසළ ගන්නේ නෑ', 'இன்று சேகரிப்பு இல்லை'],
  wet: ['Wet & Organic', 'දිරන කසළ', 'ஈரக் கழிவு'], recycle: ['Recyclables', 'ප්‍රතිචක්‍රීකරණ', 'மறுசுழற்சி'], general: ['General waste', 'සාමාන්‍ය කසළ', 'பொதுக் கழிவு'], wetBin: ['Green bin', 'කොළ බඳුන', 'பச்சைத் தொட்டி'], recycleBin: ['Blue bin', 'නිල් බඳුන', 'நீலத் தொட்டி'], generalBin: ['Grey bin', 'අළු බඳුන', 'சாம்பல் தொட்டி'],
  sPlanned: ['Planned', 'සැලසුම්', 'திட்டம்'], sOnway: ['On the way', 'එමින් පවතී', 'வருகிறது'], sNear: ['Nearby', 'ළඟයි', 'அருகில்'], sCollected: ['Collected', 'ගත්තා', 'சேகரிக்கப்பட்டது'], sMissed: ['Missed', 'ගත්තේ නෑ', 'தவறியது'], sSkipped: ['No bins seen', 'බඳුන් දුටුවේ නෑ', 'தொட்டி இல்லை'], sBlocked: ['Road blocked', 'පාර අවහිරයි', 'பாதை தடை'],
  about: ['About', 'ආසන්නව', 'சுமார்'], paused: ['Arrival time paused', 'පැමිණෙන වේලාව දැනට නෑ', 'வருகை நேரம் இடைநிறுத்தம்'], late: ['Running late', 'ප්‍රමාදයි', 'தாமதம்'], notCollected: ['Not collected?', 'ගත්තේ නැද්ද?', 'சேகரிக்கவில்லையா?'], putOut: ['Put bags out now', 'දැන් කසළ එළියට දාන්න', 'இப்போது வெளியே வைக்கவும்'],
  report: ['Report', 'දන්වන්න', 'அறிவி'], guide: ['Waste guide', 'කසළ මාර්ගෝපදේශය', 'கழிவு வழிகாட்டி'], goesIn: ['Goes in', 'දාන්න', 'போடலாம்'], keepOut: ['Keep out', 'දාන්න එපා', 'போடக்கூடாது'],
  what: ['What happened?', 'මොකද වුණේ?', 'என்ன நடந்தது?'], missed: ['Missed pickup', 'කසළ ගත්තේ නෑ', 'சேகரிப்பு தவறியது'], overflow: ['Bin is full', 'බඳුන පිරිලා', 'தொட்டி நிரம்பியது'], dumping: ['Illegal dumping', 'නීති විරෝධී කසළ', 'சட்டவிரோதக் குப்பை'], other: ['Other', 'වෙනත්', 'மற்றவை'], otherWhat: ['Tell us in a few words', 'කෙටියෙන් කියන්න', 'சுருக்கமாகச் சொல்லுங்கள்'], whichWaste: ['Which waste?', 'මොන කසළද?', 'எந்தக் கழிவு?'],
  camera: ['Camera', 'කැමරාව', 'கேமரா'], gallery: ['Gallery', 'ගැලරිය', 'கேலரி'], photo: ['Photo', 'ඡායාරූපය', 'புகைப்படம்'], note: ['Note (optional)', 'සටහන (අත්‍යවශ්‍ය නෑ)', 'குறிப்பு (விரும்பினால்)'], send: ['Send report', 'යවන්න', 'புகாரை அனுப்பு'], sent: ['Report sent', 'යැව්වා', 'புகார் அனுப்பப்பட்டது'], noReports: ['No reports yet', 'තාම පැමිණිලි නෑ', 'புகார்கள் இல்லை'],
  open: ['Sent', 'යැව්වා', 'அனுப்பப்பட்டது'], assigned: ['Crew coming', 'කණ්ඩායම එනවා', 'குழு வருகிறது'], resolved: ['Fixed', 'විසඳුවා', 'தீர்க்கப்பட்டது'], closed: ['Closed', 'වසා ඇත', 'மூடப்பட்டது'], fixed: ['Is it fixed?', 'විසඳුණාද?', 'சரியானதா?'], notYet: ['Not yet', 'තාම නෑ', 'இன்னும் இல்லை'], thanks: ['Thank you!', 'ස්තූතියි!', 'நன்றி!'], reopened: ['Sent back to the council', 'නැවත සභාවට යැව්වා', 'மீண்டும் சபைக்கு அனுப்பப்பட்டது'], council: ['Council', 'සභාව', 'சபை'],
  reminders: ['Pickup reminders', 'මතක් කිරීම්', 'நினைவூட்டல்கள்'], nightBefore: ['Night before, 8 PM', 'පෙර දින රාත්‍රී 8', 'முந்தைய இரவு 8'], morning: ['30 min before', 'මිනිත්තු 30කට පෙර', '30 நிமிடம் முன்'], truckAlerts: ['Truck alerts', 'ට්‍රක් දැනුම්දීම්', 'வண்டி அறிவிப்புகள்'], nearAlert: ['Within 500 m', 'මීටර් 500ක් ඇතුළත', '500 மீட்டருக்குள்'], addCalendar: ['Add pickup days to calendar', 'දින දර්ශනයට එක් කරන්න', 'நாட்காட்டியில் சேர்'], calendarDone: ['Added to your calendar', 'දින දර්ශනයට එක් කළා', 'நாட்காட்டியில் சேர்க்கப்பட்டது'], alertsOff: ['Turn on notifications in phone settings', 'දුරකථන සැකසුම් වලින් දැනුම්දීම් සක්‍රිය කරන්න', 'தொலைபேசி அமைப்பில் அறிவிப்பை இயக்கவும்'],
  alerts: ['Alerts', 'දැනුම්දීම්', 'அறிவிப்புகள்'], noAlerts: ['Nothing new', 'අලුත් දෙයක් නෑ', 'புதியது இல்லை'], language: ['Language', 'භාෂාව', 'மொழி'], darkMode: ['Dark mode', 'අඳුරු තේමාව', 'இருண்ட பயன்முறை'], editHome: ['Change home', 'නිවස වෙනස් කරන්න', 'வீட்டை மாற்று'],
  nStarted: ['Collection has started', 'කසළ එකතුව පටන් ගත්තා', 'சேகரிப்பு தொடங்கியது'], nNear: ['Truck is about 500 m away', 'ට්‍රක් එක මීටර් 500ක් විතර දුරින්', 'வண்டி சுமார் 500 மீ தொலைவில்'], nDelay: ['Truck is running late', 'ට්‍රක් එක ප්‍රමාදයි', 'வண்டி தாமதமாகிறது'], nSchedule: ['Pickup days changed', 'කසළ ගන්න දවස් වෙනස් වුණා', 'சேகரிப்பு நாட்கள் மாறின'],
  noTruck: ['No truck on the road now', 'දැන් ට්‍රක් එකක් නෑ', 'இப்போது வண்டி இல்லை'], stopsAway: ['stops away', 'නැවතුම් දුරින්', 'நிறுத்தங்கள் தொலைவில்'], updated: ['Updated', 'යාවත්කාලීන', 'புதுப்பிப்பு'],
  onDuty: ['On duty', 'රාජකාරියේ', 'பணியில்'], offDuty: ['Off duty', 'රාජකාරියේ නෑ', 'பணியில் இல்லை'], startRoute: ['Start route', 'ගමන අරඹන්න', 'பாதையைத் தொடங்கு'], endRoute: ['End route', 'ගමන අවසන්', 'பாதையை முடி'], endAsk: ['End the route?', 'ගමන අවසන් කරන්නද?', 'பாதையை முடிக்கவா?'], stopsLeft: ['stops left', 'නැවතුම් ඉතිරියි', 'நிறுத்தங்கள் மீதம்'], nextStop: ['Next stop', 'ඊළඟ නැවතුම', 'அடுத்த நிறுத்தம்'], done: ['Done', 'හරි', 'முடிந்தது'], pickupDone: ['Collected', 'ගත්තා', 'சேகரித்தேன்'], noBins: ['No bins', 'බඳුන් නෑ', 'தொட்டி இல்லை'], blocked: ['Blocked', 'අවහිරයි', 'தடை'], allDone: ['All stops done', 'ඔක්කොම ඉවරයි', 'அனைத்தும் முடிந்தது'], navigate: ['Navigate', 'මග පෙන්වන්න', 'வழிகாட்டு'], problem: ['Problem', 'ගැටලුවක්', 'சிக்கல்'], parked: ['Tap only when parked', 'නවත්තලා ඉද්දී විතරක් ඔබන්න', 'நிறுத்திய பின் மட்டும் தொடவும்'], noRoute: ['No route today', 'අද ගමනක් නෑ', 'இன்று பாதை இல்லை'], callCouncil: ['Ask your council supervisor', 'සභා අධීක්ෂකගෙන් අහන්න', 'சபை மேற்பார்வையாளரிடம் கேளுங்கள்'], extra: ['Extra pickups', 'අමතර නැවතුම්', 'கூடுதல் சேகரிப்பு'],
  gpsOn: ['Sharing location', 'ස්ථානය බෙදාගනී', 'இருப்பிடம் பகிர்கிறது'], gpsOff: ['GPS is off', 'GPS අක්‍රියයි', 'GPS முடக்கம்'], gpsWhy: ['Only while on duty. Turns off when the route ends.', 'රාජකාරියේදී විතරයි. ගමන ඉවර වුණාම නවතිනවා.', 'பணியின் போது மட்டும். பாதை முடிந்ததும் நிற்கும்.'], waiting: ['waiting to sync', 'යැවීමට ඇත', 'அனுப்பக் காத்திருக்கிறது'], demoGps: ['Demo GPS (not real)', 'ආදර්ශ GPS (සැබෑ නොවේ)', 'மாதிரி GPS (உண்மையல்ல)'],
  tellCouncil: ['Tell the council', 'සභාවට දන්වන්න', 'சபைக்கு அறிவி'],
  weather: ['Bad weather', 'අයහපත් කාලගුණය', 'மோசமான வானிலை'], traffic: ['Traffic', 'වාහන තදබදය', 'போக்குவரத்து நெரிசல்'], roadblock: ['Road blocked', 'පාර අවහිරයි', 'பாதை தடை'], breakdown: ['Breakdown', 'ට්‍රක් දෝෂයක්', 'வண்டி பழுது'], emergency: ['Emergency', 'හදිසි අවස්ථාවක්', 'அவசரநிலை'], howLong: ['How long?', 'කොච්චර වෙලාද?', 'எவ்வளவு நேரம்?'], told: ['Council and residents told', 'සභාවට සහ පදිංචිකරුවන්ට දැනුම් දුන්නා', 'சபைக்கும் குடியிருப்பாளருக்கும் தெரிவிக்கப்பட்டது'], toldCouncil: ['Council told', 'සභාවට දැනුම් දුන්නා', 'சபைக்கு தெரிவிக்கப்பட்டது'], movingAgain: ['Moving again', 'ආයෙත් යනවා', 'மீண்டும் நகர்கிறது'], needSignal: ['This needs a connection', 'මේකට සම්බන්ධතාව ඕන', 'இதற்கு இணைப்பு தேவை'], call119: ['Call 119', '119 අමතන්න', '119 அழைக்க'],
} satisfies Record<string, [string, string, string]>
export type Word = keyof typeof words
export const translate = (lang: Lang, w: Word) => words[w][lang === 'en' ? 0 : lang === 'si' ? 1 : 2]

const locale = { en: 'en-GB', si: 'si-LK', ta: 'ta-LK' }
const DAYS = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], si: ['ඉරිදා', 'සඳුදා', 'අඟහ.', 'බදාදා', 'බ්‍රහස්.', 'සිකු.', 'සෙන.'], ta: ['ஞாயிறு', 'திங்கள்', 'செவ்.', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'] }
// Short labels for narrow seven-column calendars. Keep full names for accessibility.
const SHORT_DAYS = { en: DAYS.en, si: ['ඉරි', 'සඳු', 'අඟ', 'බදා', 'බ්‍රහ', 'සිකු', 'සෙන'], ta: ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'] }
export const shortDay = (lang: Lang, dow: number) => SHORT_DAYS[lang][dow]
export const dayName = (lang: Lang, dow: number) => DAYS[lang][dow]
export function clock(d: string | Date) {
  const x = new Date(d), h = x.getHours()
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
/** '07:00:00' becomes '07:00 AM'. */
export const timeText = (t: string) => { const [h, m] = t.split(':').map(Number); return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
/** '07:00:00' and '10:00:00' become '07:00 AM – 10:00 AM'. */
export const spanText = (a: string, b: string) => `${timeText(a)} – ${timeText(b)}`
/** '07:00:00' and '10:00:00' become '7 – 10 AM'. */
export function windowText(a: string, b: string) {
  const p = (t: string) => { const [h, m] = t.split(':').map(Number); return { t: `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}`, s: h < 12 ? 'AM' : 'PM' } }
  const x = p(a), y = p(b)
  return x.s === y.s ? `${x.t} – ${y.t} ${y.s}` : `${x.t} ${x.s} – ${y.t} ${y.s}`
}
const LONG = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], si: ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'], ta: ['ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை', 'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை'] }
export const longDay = (lang: Lang, dow: number) => LONG[lang][dow]
/** '21 Nov', or '21 Nov 2026' with the year. */
export function dayMonth(lang: Lang, d: string | Date, year = false) { const x = new Date(d); return `${x.getDate()} ${monthName(lang, x)}${year ? ` ${x.getFullYear()}` : ''}` }
export function monthName(lang: Lang, x: Date, long = false) { try { return x.toLocaleDateString(locale[lang], { month: long ? 'long' : 'short' }) } catch { return String(x.getMonth() + 1) } }
export function dateText(lang: Lang, d: string | Date) {
  const x = new Date(d)
  let month: string
  try { month = x.toLocaleDateString(locale[lang], { month: 'short' }) } catch { month = String(x.getMonth() + 1) }
  return `${dayName(lang, x.getDay())} ${x.getDate()} ${month}`
}

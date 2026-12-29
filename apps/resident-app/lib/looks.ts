import type { ComplaintStatus, ComplaintType, Waste } from '@cleenfleet/types'
import type { Tone } from '@cleenfleet/shared'
import { art, type useApp } from '@cleenfleet/ui'
import { Leaf, Recycle, Trash2, type LucideIcon } from 'lucide-react-native'

type X = ReturnType<typeof useApp>['x']
export const WASTES: Waste[] = ['wet', 'recycle', 'general']
export const waste: Record<Waste, { icon: LucideIcon; tone: Tone; color: string; pic: number }> = {
  wet: { icon: Leaf, tone: 'green', color: '#16a34a', pic: art.wet }, recycle: { icon: Recycle, tone: 'blue', color: '#2563eb', pic: art.recycle }, general: { icon: Trash2, tone: 'grey', color: '#475569', pic: art.general },
}
export const wasteName = (x: X, w: Waste, short = false) => ({ wet: short ? x('Wet & Organic', 'දිරන කසළ', 'ஈரக் கழிவு') : x('Wet & Organic Waste', 'දිරන කසළ', 'ஈரக் கழிவு'), recycle: x('Recyclables', 'ප්‍රතිචක්‍රීකරණ', 'மறுசுழற்சி'), general: x('General Waste', 'සාමාන්‍ය කසළ', 'பொதுக் கழிவு') })[w]
export const binName = (x: X, w: Waste) => ({ wet: x('Green Bin', 'කොළ බඳුන', 'பச்சைத் தொட்டி'), recycle: x('Blue Bin', 'නිල් බඳුන', 'நீலத் தொட்டி'), general: x('Grey Bin', 'අළු බඳුන', 'சாம்பல் தொட்டி') })[w]
export const issueName = (x: X, k: ComplaintType) => ({ missed: x('Missed Collection', 'කසළ ගත්තේ නෑ', 'சேகரிப்பு தவறியது'), overflow: x('Overflowing Bin', 'බඳුන පිරිලා', 'தொட்டி நிரம்பியது'), dumping: x('Illegal Dumping', 'නීති විරෝධී කසළ', 'சட்டவிரோதக் குப்பை'), other: x('Other', 'වෙනත්', 'மற்றவை') })[k]
export const issueState = (x: X, s: ComplaintStatus): [string, Tone] => ({ open: [x('Pending', 'විසඳා නෑ', 'நிலுவையில்'), 'amber'], assigned: [x('Crew assigned', 'කණ්ඩායම එනවා', 'குழு வருகிறது'), 'blue'], resolved: [x('Resolved', 'විසඳුවා', 'தீர்க்கப்பட்டது'), 'green'], closed: [x('Closed', 'වසා ඇත', 'மூடப்பட்டது'), 'grey'] })[s] as [string, Tone]
/** What goes in and what stays out, as [English, Sinhala, Tamil]. */
export const sorting: Record<Waste, { yes: [string, string, string][]; no: [string, string, string][]; about: [string, string, string]; kinds?: [string, string, string] }> = {
  wet: { about: ['Food scraps, tea leaves, coconut shells, and garden waste. Keep free of polythene bags.', 'ඉතිරි ආහාර, තේ කොළ, පොල් කටු සහ වත්තේ කසළ. පොලිතින් දාන්න එපා.', 'உணவு, தேயிலை, தேங்காய் ஓடு, தோட்டக் கழிவு. பாலித்தீன் வேண்டாம்.'],
    yes: [['Food scraps', 'ඉතිරි ආහාර', 'உணவு மீதி'], ['Fruit & veg peels', 'පලතුරු එළවළු ලෙලි', 'பழ, காய்கறித் தோல்கள்'], ['Garden leaves', 'වත්තේ කොළ', 'தோட்ட இலைகள்'], ['Tea & coffee grounds', 'තේ, කෝපි රොඩු', 'தேயிலை, காபித் தூள்']], no: [['Plastic', 'ප්ලාස්ටික්', 'பிளாஸ்டிக்'], ['Glass & metal', 'වීදුරු, ලෝහ', 'கண்ணாடி, உலோகம்'], ['Batteries', 'බැටරි', 'பேட்டரி']] },
  recycle: { about: ['Clean dry PET bottles, flattened cardboard, newspapers, aluminum & tin cans.', 'පිරිසිදු බෝතල්, නැමූ කාඩ්බෝඩ්, පත්තර, ඇලුමිනියම් සහ ටින්.', 'சுத்தமான போத்தல், மடித்த அட்டை, செய்தித்தாள், அலுமினியம், டின்.'], kinds: ['(Plastics, Paper, Metal)', '(ප්ලාස්ටික්, කඩදාසි, ලෝහ)', '(பிளாஸ்டிக், காகிதம், உலோகம்)'],
    yes: [['PET bottles', 'PET බෝතල්', 'PET போத்தல்கள்'], ['Cardboard & paperboard', 'කාඩ්බෝඩ්', 'அட்டை'], ['Clean dry newspapers', 'වියළි පත්තර', 'உலர்ந்த செய்தித்தாள்'], ['Aluminum & tin cans', 'ඇලුමිනියම්, ටින්', 'அலுமினியம், டின்']], no: [['Food waste', 'ආහාර කසළ', 'உணவுக் கழிவு'], ['Contaminated items', 'අපිරිසිදු දේවල්', 'அழுக்கான பொருட்கள்']] },
  general: { about: ['Sanitary waste, food wrappers, ceramics, and soiled non-recyclable items.', 'සනීපාරක්ෂක කසළ, ආහාර දවටන, පිඟන් කෑලි සහ කිලිටි දේවල්.', 'சுகாதாரக் கழிவு, உணவு உறை, பீங்கான், அழுக்கான பொருட்கள்.'],
    yes: [['Food wrappers', 'ආහාර දවටන', 'உணவு உறைகள்'], ['Sanitary waste', 'සනීපාරක්ෂක කසළ', 'சுகாதாரக் கழிவு'], ['Broken ceramics', 'බිඳුණු පිඟන්', 'உடைந்த பீங்கான்'], ['Dust & sweepings', 'දූවිලි', 'தூசி']], no: [['Food waste', 'ආහාර කසළ', 'உணவுக் கழிவு'], ['Batteries', 'බැටරි', 'பேட்டரி'], ['Electronics', 'විද්‍යුත් උපකරණ', 'மின்சாதனம்']] },
}

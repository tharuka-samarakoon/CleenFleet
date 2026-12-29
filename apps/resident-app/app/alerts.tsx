import { Card, Head, Row, Screen, SwitchRow, T, useAct, useApp } from '@cleenfleet/ui'
import { AlarmClock, CalendarClock, ClipboardCheck, Moon, Timer, TriangleAlert, Truck, type LucideIcon } from 'lucide-react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import type { Alerts } from '../lib/reminders'
export default function AlertsPage() {
  const { x, c } = useApp(), { alerts, setAlert, home } = useResident(), [, act] = useAct()
  const group = (title: string, rows: [keyof Alerts, LucideIcon, string][], icon?: LucideIcon) => { const Icon = icon; return <Card style={{ gap: 12 }}><Row gap={8}>{Icon && <Icon size={18} color={c.accent} />}<T f="M8" s={16}>{title}</T></Row>{rows.map(([k, I, label], i) => <SwitchRow key={k} first={!i} icon={I} label={label} on={alerts[k]} set={(v) => act(k, () => setAlert(k, v))} />)}</Card> }
  return (
    <Screen tab="profile" head={<Head center chevron title={x('Notifications', 'දැනුම්දීම්', 'அறிவிப்புகள்')} back={() => goBack('/profile')} />}>
      {group(x('Truck Alerts', 'ට්‍රක් එක ගැන', 'வண்டி அறிவிப்புகள்'), [['near', Truck, `${x('Truck Nearby', 'ට්‍රක් එක ළඟයි', 'வண்டி அருகில்')} (${home.data!.near_m} m)`], ['soon', Timer, x('15-Min Arrival Alert', 'විනාඩි 15කට කලින්', '15 நிமிட அறிவிப்பு')], ['delay', TriangleAlert, x('Route Delay Updates', 'ප්‍රමාද වුණොත්', 'தாமதத் தகவல்')]], Truck)}
      {group(x('Pickup Reminders', 'මතක් කිරීම්', 'நினைவூட்டல்கள்'), [['night', CalendarClock, x('Night-Before Reminder (8:00 PM)', 'කලින් දවසේ රෑ (8:00)', 'முந்தைய இரவு (8:00)')], ['morning', AlarmClock, x('Morning 30-Min Alert', 'උදේ විනාඩි 30කට කලින්', 'காலை 30 நிமிடம் முன்')]])}
      {group(x('Reports & Quiet Hours', 'පැමිණිලි සහ නිහඬ වේලාව', 'புகார், அமைதி நேரம்'), [['reports', ClipboardCheck, x('Report Status Updates', 'පැමිණිලි තත්ත්වය', 'புகார் நிலை')], ['quiet', Moon, x('Quiet Hours (10 PM – 6 AM)', 'නිහඬ වේලාව (රෑ 10 – උදේ 6)', 'அமைதி நேரம் (இரவு 10 – காலை 6)')]])}
    </Screen>
  )
}

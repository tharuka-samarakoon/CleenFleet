import type { Waste } from '@cleenfleet/types'
import { Ok, Screen, T, useApp } from '@cleenfleet/ui'
import { Leaf, Recycle, Trash2, type LucideIcon } from 'lucide-react-native'
import { useDriver } from '../lib/data'
import { Bar, Chip, goBack, Tap } from '../lib/parts'

export default function WastePage() {
  const { x, c, t } = useApp(), d = useDriver(), { route, truck, slot, slots } = d.w!
  const rows: [Waste, LucideIcon, string][] = [['wet', Leaf, x('Food scraps, leaves and garden waste', 'කෑම, කොළ, වතු කසළ', 'உணவு, இலை, தோட்டக் கழிவு')], ['recycle', Recycle, x('Paper, plastic, glass and metal', 'කඩදාසි, ප්ලාස්ටික්, වීදුරු, ලෝහ', 'காகிதம், பிளாஸ்டிக், கண்ணாடி, உலோகம்')], ['general', Trash2, x('Everything that cannot be recycled', 'ප්‍රතිචක්‍රීකරණය කරන්න බැරි දේවල්', 'மறுசுழற்சி செய்ய முடியாதவை')]]
  return (
    <Screen tab="home" head={<Bar title={x('Choose waste type', 'කසළ වර්ගය', 'கழிவு வகை')} sub={`${x('Route', 'මාර්ගය', 'பாதை')} ${route?.code} · ${truck?.code}`} chip={<Chip bg={c.soft} fg={c.accent} text={x('Route setup', 'සැකසීම', 'அமைப்பு')} />} />}>
      <T f="M8" s={20}>{x('What are you collecting today?', 'අද ගන්නේ මොන කසළද?', 'இன்று எதைச் சேகரிக்கிறீர்கள்?')}</T>
      {rows.map(([id, Icon, sub]) => { const on = d.waste === id, used = !slot || slots.some((s) => s.waste === id); return <Tap key={id} icon={Icon} on={on} off={!used} title={t(id)} sub={slot?.waste === id ? x(`Scheduled for Route ${route?.code} today`, `අද ${route?.code} ට නියමිතයි`, `இன்று ${route?.code} க்கு`) : used ? sub : x('Not collected on this route', 'මේ මාර්ගයේ ගන්නේ නෑ', 'இந்தப் பாதையில் இல்லை')} right={on ? <Ok /> : undefined} onPress={() => { d.setPlan((p) => ({ ...p, waste: id })); goBack() }} /> })}
    </Screen>
  )
}

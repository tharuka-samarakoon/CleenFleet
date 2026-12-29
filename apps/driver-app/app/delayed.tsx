import { clock } from '@cleenfleet/shared'
import type { Incident } from '@cleenfleet/types'
import { Hero, Screen, useApp } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { CircleCheck, Clock, Navigation } from 'lucide-react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Facts } from '../lib/parts'

export default function Delayed() {
  const { kind = 'other', min = '0', told = '0' } = useLocalSearchParams<{ kind: Incident; min: string; told: string }>(), { x, t } = useApp(), d = useDriver(), r = d.w!.route, until = d.trip?.delay_until
  return (
    <Screen tab="report" head={<Bar title={x('Delay reported', 'දැනුම් දුන්නා', 'தாமதம் அறிவிக்கப்பட்டது')} sub={`${r?.code} · ${r?.ward}`} chip={<Chip tone="amber" icon={Clock} text={x('Delayed', 'ප්‍රමාදයි', 'தாமதம்')} />} />} dock={<B icon={Navigation} title={x('Return to route', 'ගමනට ආපහු', 'பாதைக்குத் திரும்பு')} onPress={() => router.dismissTo('/map')} />}>
      <Hero tone="green" icon={CircleCheck} title={x('Delay broadcast sent', 'ප්‍රමාදය දැනුම් දුන්නා', 'தாமதம் அனுப்பப்பட்டது')} text={x(`Residents on Route ${r?.code} have the new ETA. The council sees it on the live board.`, `${r?.code} පදිංචිකරුවන්ට අලුත් වෙලාව ගියා. සභාවටත් පේනවා.`, `${r?.code} மக்களுக்கு புதிய நேரம் சென்றது.`)} />
      <Facts title={x('Delay summary', 'සාරාංශය', 'சுருக்கம்')} lines={[[x('Reason', 'හේතුව', 'காரணம்'), t(kind)], [x('Added time', 'එකතු වුණ කාලය', 'கூடுதல் நேரம்'), <Chip key="c" tone="amber" text={Number(min) < 60 ? `+${min} min` : `+${Number(min) / 60} h`} />], [x('Moving again by', 'ආයෙ යන්නේ', 'மீண்டும் நகர்வது'), until ? `${d.next ? `${d.next.name} · ` : ''}${clock(until)}` : '–'], [x('Residents notified', 'දැනුම් දුන් නිවාස', 'அறிவிக்கப்பட்டவர்கள்'), x(`${told} households`, `නිවාස ${told}`, `${told} வீடுகள்`)]]} />
    </Screen>
  )
}

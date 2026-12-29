import { Hero, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowRight, ShieldCheck } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Chip, Facts, Initials, LogoBar, spanShort } from '../lib/parts'

export default function Verified() {
  const { x, c } = useApp(), { w } = useDriver(), { me, driver, truck, route, slot, council } = w!
  return (
    <Screen tab="home" head={<LogoBar chip={<Chip icon={ShieldCheck} text={x('Authorized', 'අවසර ඇත', 'அனுமதிக்கப்பட்டது')} />} />} dock={<B after={ArrowRight} title={x('Open driver dashboard', 'මුල් පිටුවට', 'முகப்பைத் திற')} onPress={() => router.dismissTo('/')} />}>
      <Hero tone="green" icon={ShieldCheck} title={x('Driver account verified', 'ගිණුම තහවුරුයි', 'கணக்கு சரிபார்க்கப்பட்டது')} text={x(`${council.name} confirmed your employee account and today's route.`, `${council.name} ඔබේ ගිණුම සහ අද මාර්ගය තහවුරු කළා.`, `${council.name} உங்கள் கணக்கையும் இன்றைய பாதையையும் உறுதிசெய்தது.`)} />
      <Facts title={x('Council assignment', 'සභාවේ පැවරුම', 'சபை ஒதுக்கீடு')} lines={[[x('Depot', 'ඩිපෝව', 'டிப்போ'), council.depot ?? '–'], [x('Shift', 'වාරය', 'பணி நேரம்'), slot ? `${x('Today', 'අද', 'இன்று')} · ${spanShort(slot.start_time, slot.end_time)}` : x('Rest day', 'නිවාඩු', 'ஓய்வு')], [x('Face photo', 'ඡායාරූපය', 'முகப் படம்'), <Chip key="c" tone={w!.check?.status === 'passed' ? 'green' : 'blue'} text={w!.check?.status === 'passed' ? x('Verified', 'තහවුරුයි', 'சரி') : x('With supervisor', 'අධීක්ෂක ළඟ', 'மேற்பார்வையாளரிடம்')} />]]}>
        <Row style={{ paddingVertical: 8 }}><Initials name={me.full_name} size={46} /><View style={{ flex: 1 }}><T f="M7" s={16}>{me.full_name}</T><T s={12} color={c.muted}>{driver.code} · {truck?.code} · {route?.code}</T></View></Row>
      </Facts>
    </Screen>
  )
}

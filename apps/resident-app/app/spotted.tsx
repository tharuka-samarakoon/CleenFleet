import { Btn, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { useResident } from '../lib/data'
import { Branded, DoneCard } from '../lib/Done'
import { areaText } from '../lib/parts'
export default function Spotted() {
  const { x } = useApp(), { home } = useResident()
  return <Branded title={x('Sighting sent', 'දැනුම් දුන්නා', 'தகவல் அனுப்பப்பட்டது')}><DoneCard tag={x('COMMUNITY REPORT', 'ප්‍රජා වාර්තාව', 'சமூகத் தகவல்')} title={x('Sighting shared', 'දැක්ක බව බෙදාගත්තා', 'பகிரப்பட்டது')} text={x('Your sighting is marked as a community report. Live ETA stays paused until fresh truck GPS is available.', 'අසල්වැසියන්ට මේක පේනවා. GPS ආයෙ එනකං එන වේලාව පෙන්නන්නේ නෑ.', 'இது சமூகத் தகவலாகக் காட்டப்படும். GPS வரும் வரை வரும் நேரம் காட்டப்படாது.')} foot={areaText(home.data!)} /><Btn title={x('View pickup schedule', 'දවස් බලන්න', 'அட்டவணையைப் பார்')} onPress={() => router.dismissTo('/schedule')} /><Btn kind="plain" title={x('Back to Home', 'මුල් පිටුවට', 'முகப்புக்கு')} onPress={() => router.dismissTo('/')} /></Branded>
}

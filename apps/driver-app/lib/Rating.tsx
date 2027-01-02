import { Card, Dot, Sheet, T, useApp } from '@cleenfleet/ui'
import { useFocusEffect } from 'expo-router'
import { Star } from 'lucide-react-native'
import { useCallback, useState } from 'react'
import { useDriver } from './data'

/** Drivers can inspect their average. Only the resident can rate a resolved report. */
export function Rating({ compact = false }: { compact?: boolean }) {
  const { x, c } = useApp(), { w, reload } = useDriver()
  const [open, setOpen] = useState(false)
  useFocusEffect(useCallback(() => { void reload() }, [reload]))
  const { rating, rating_count: count } = w!.stats
  const title = x('Resident rating', 'පදිංචිකරුවන්ගේ අගය', 'மக்கள் மதிப்பீடு')
  return <>
    <Card pad={compact ? 12 : 16} label={title} onPress={() => { setOpen(true); void reload() }}
      style={{ flex: 1, alignItems: compact ? 'center' : 'flex-start', gap: compact ? 0 : 6 }}>
      {!compact && <Dot icon={Star} size={34} />}
      <T f="M8" s={compact ? 20 : 22}>{rating == null ? '–' : rating}</T>
      <T center s={12} color={c.accent}>{compact ? x('Rating', 'අගය', 'மதிப்பீடு') : title}</T>
    </Card>
    <Sheet open={open} close={() => setOpen(false)} title={title} icon={Star}>
      <T f="M7" s={18}>{rating == null
        ? x('No ratings yet', 'තවම අගයන් නැහැ', 'இன்னும் மதிப்பீடுகள் இல்லை')
        : `${rating} / 5 · ${x('Ratings', 'ඇගයීම්', 'மதிப்பீடுகள்')} ${count ?? ''}`}</T>
      <T color={c.muted}>{x('Residents rate completed follow-ups in My Reports. This is your average across all shifts.',
        'පදිංචිකරුවන් විසඳූ පැමිණිලි සඳහා අගය දෙන්නේ “මගේ පැමිණිලි” තුළින්. මෙය සියලු වාරවල සාමාන්‍යයයි.',
        'தீர்ந்த புகார்களுக்கு மக்கள் “என் புகார்கள்” பகுதியில் மதிப்பிடுவர். இது எல்லாப் பணிகளின் சராசரி.')}</T>
    </Sheet>
  </>
}

import type { PickupStatus, Point } from '@cleenfleet/types'
import type { StyleProp, ViewStyle } from 'react-native'
export interface MapProps { stops?: (Point & { id: string; name: string; status?: PickupStatus | null })[]; truck?: Point | null; home?: Point | null; style?: StyleProp<ViewStyle>; onPick?: (p: Point) => void; /** Space kept free for a card at the bottom. */ under?: number; truckLabel?: string; homeLabel?: string; /** Dashed line: the truck's own signal is lost. */ lost?: boolean; follow?: boolean; traffic?: boolean; spots?: (Point & { id: string; n: number; label?: string })[] }
export const pinColor = (s?: PickupStatus | null) => (s === 'collected' ? '#16a34a' : s === 'skipped' ? '#d97706' : s === 'blocked' ? '#dc2626' : '#94a3b8')

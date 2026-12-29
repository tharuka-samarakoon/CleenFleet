import { House } from 'lucide-react-native'
import { useEffect, useRef } from 'react'
import { Text, View } from 'react-native'
import { SvgXml } from 'react-native-svg'
import MapView, { Marker, Polyline } from 'react-native-maps'
import { drawings } from './drawings'
import { pinColor, type MapProps } from './map-types'

const at = (p: { lat: number; lng: number }) => ({ latitude: p.lat, longitude: p.lng })
/** Google Maps on Android, Apple Maps on iPhone. */
export default function Map({ stops = [], truck, home, style, onPick, under = 0, truckLabel, homeLabel, lost, follow, traffic }: MapProps) {
  const ref = useRef<MapView>(null)
  const shape = `${stops.length}|${Boolean(truck)}|${Boolean(home)}`
  const fit = () => { const pts = [...stops, ...(truck ? [truck] : []), ...(home ? [home] : [])]; if (pts.length > 1) ref.current?.fitToCoordinates(pts.map(at), { edgePadding: { top: 60, right: 60, bottom: 60 + under, left: 60 }, animated: false }) }
  useEffect(fit, [shape]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (follow && truck) ref.current?.animateCamera({ center: at(truck) }) }, [follow, truck?.lat, truck?.lng]) // eslint-disable-line react-hooks/exhaustive-deps
  const first = home ?? stops[0] ?? { lat: 6.911, lng: 79.865 }
  return (
    <MapView ref={ref} style={style} showsTraffic={traffic} onMapReady={fit} initialRegion={{ ...at(first), latitudeDelta: 0.02, longitudeDelta: 0.02 }} onPress={(e) => onPick?.({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}>
      {stops.length > 1 && <Polyline coordinates={stops.map(at)} strokeColor={lost ? '#dc2626' : '#16a34a'} strokeWidth={5} lineDashPattern={lost ? [10, 10] : undefined} />}
      {stops.map((s) => <Marker key={`${s.id}${s.status}`} coordinate={at(s)} title={s.name} anchor={{ x: 0.5, y: 0.5 }}><View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#fff', backgroundColor: pinColor(s.status) }} /></Marker>)}
      {home && <Marker coordinate={at(home)} anchor={{ x: 0.5, y: 0.5 }}>{homeLabel && <Name text={homeLabel} />}<Pin color="#14532d" icon={House} /></Marker>}
      {truck && <Marker coordinate={at(truck)} anchor={{ x: 0.5, y: 0.5 }} zIndex={9}>{truckLabel && <Name text={truckLabel} dark />}<SvgXml xml={drawings.truck} width={64} height={44} /></Marker>}
    </MapView>
  )
}
const Pin = ({ color, icon: Icon }: { color: string; icon: typeof House }) => <View style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: '#fff', backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color="#fff" /></View>
const Name = ({ text, dark }: { text: string; dark?: boolean }) => <View style={{ alignSelf: 'center', marginBottom: 3, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: dark ? '#14532d' : '#fff' }}><Text style={{ fontFamily: 'Inter_700Bold', fontSize: 11, color: dark ? '#fff' : '#0f172a' }}>{text}</Text></View>

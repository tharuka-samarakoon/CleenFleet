import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { View } from 'react-native'
import { drawings } from './drawings'
import { pinColor, type MapProps } from './map-types'
import { useApp } from './theme'

// Browser preview only: the phone apps use Map.tsx. This is the part of leaflet.css the map needs.
const CSS = `.leaflet-pane,.leaflet-tile,.leaflet-marker-icon,.leaflet-tile-container,.leaflet-pane>svg,.leaflet-layer{position:absolute;left:0;top:0}.leaflet-container{overflow:hidden;font:11px sans-serif;outline-offset:1px}.leaflet-tile,.leaflet-marker-icon{user-select:none;-webkit-user-drag:none}.leaflet-tile{visibility:hidden;max-width:none!important}.leaflet-tile-loaded{visibility:inherit}.leaflet-zoom-animated{transform-origin:0 0}.leaflet-pane{z-index:400}.leaflet-tile-pane{z-index:200}.leaflet-overlay-pane{z-index:400}.leaflet-marker-pane{z-index:600}.leaflet-overlay-pane svg{max-width:none!important}.leaflet-bottom{position:absolute;bottom:0;right:0;z-index:800}.leaflet-top{display:none}.leaflet-control-attribution{background:#ffffffcc;color:#334155;padding:1px 6px}.leaflet-dragging .leaflet-grab{cursor:move}.cf-dark .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.85)}.cf-pin{border-radius:50%;border:3px solid #fff;display:grid;place-items:center;box-sizing:border-box;box-shadow:0 1px 6px #0006}`
if (typeof document !== 'undefined' && !document.getElementById('cf-map')) { const s = document.createElement('style'); s.id = 'cf-map'; s.textContent = CSS; document.head.append(s) }
const svg = (d: string) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
const HOME = svg('<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')
const pin = (size: number, color: string, html = '') => L.divIcon({ className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2], html: `<div class="cf-pin" style="width:${size}px;height:${size}px;background:${color};${size < 20 ? 'border-width:2px' : ''}">${html}</div>` })

const safeText = (t: string) => t.replace(/[<>&"]/g, '')
const named = (label: string | undefined, html: string, w: number, h = w, dark = false) => L.divIcon({ className: '', iconSize: [w, h], iconAnchor: [w / 2, h / 2], html: `<div style="position:relative;width:${w}px;height:${h}px">${label ? `<b style="position:absolute;bottom:100%;left:50%;transform:translate(-50%,-2px);white-space:nowrap;border-radius:99px;padding:3px 9px;font:700 11px Inter_700Bold,sans-serif;background:${dark ? '#14532d' : '#fff'};color:${dark ? '#fff' : '#0f172a'};box-shadow:0 1px 4px #0003">${safeText(label)}</b>` : ''}${html}</div>` })

export default function Map({ stops = [], truck, home, style, onPick, under = 0, truckLabel, homeLabel, lost, follow }: MapProps) {
  const el = useRef<any>(null), map = useRef<L.Map | null>(null), layer = useRef<L.LayerGroup | null>(null), shape = useRef(''), fit = useRef(() => {}), pick = useRef(onPick), { isDark } = useApp()
  pick.current = onPick
  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false }).setView([6.911, 79.865], 15)
    m.attributionControl.setPrefix(false)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m)
    m.on('click', (e) => pick.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }))
    layer.current = L.layerGroup().addTo(m); map.current = m
    const ro = new ResizeObserver(() => { m.invalidateSize({ animate: false }); fit.current() }); ro.observe(el.current)
    return () => { ro.disconnect(); m.remove(); shape.current = '' }
  }, [])
  useEffect(() => {
    const g = layer.current!; g.clearLayers()
    L.polyline(stops.map((s) => [s.lat, s.lng]), { color: lost ? '#dc2626' : '#16a34a', weight: 5, opacity: 0.85, dashArray: lost ? '10 10' : undefined }).addTo(g)
    stops.forEach((s) => L.marker([s.lat, s.lng], { icon: pin(16, pinColor(s.status)), title: s.name, keyboard: false }).addTo(g))
    if (home) L.marker([home.lat, home.lng], { icon: named(homeLabel, `<div class="cf-pin" style="width:36px;height:36px;background:#14532d">${HOME}</div>`, 36), title: 'Home', zIndexOffset: 300 }).addTo(g)
    if (truck) L.marker([truck.lat, truck.lng], { icon: named(truckLabel, drawings.truck, 64, 44, true), title: 'Truck', zIndexOffset: 500 }).addTo(g)
    const pts = [...stops, ...(truck ? [truck] : []), ...(home ? [home] : [])], now = `${stops.length}|${Boolean(truck)}|${Boolean(home)}|${under}`
    const gap = Math.min(36, el.current.clientHeight / 7), top = under ? 130 : gap
    fit.current = () => { if (pts.length) map.current?.fitBounds(pts.map((p) => [p.lat, p.lng] as [number, number]), { paddingTopLeft: [gap, top], paddingBottomRight: [gap, gap + under], maxZoom: 17, animate: false }) }
    if (follow && truck && shape.current === now) map.current?.panInside([truck.lat, truck.lng], { paddingTopLeft: [50, top + 20], paddingBottomRight: [50, under + 50], animate: false })
    if (shape.current !== now) { fit.current(); shape.current = now }
  })
  return <View style={[{ zIndex: 0 }, style]}><div ref={el} className={isDark ? 'cf-dark' : ''} style={{ width: '100%', height: '100%' }} /></View>
}

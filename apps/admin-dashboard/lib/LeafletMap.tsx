'use client'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'

export interface Pin { id: string; lat: number; lng: number; kind: 'truck' | 'late' | 'idle' | 'stop' | 'done' | 'mark'; label?: string; text?: string; go?: () => void }
export interface MapProps { pins: Pin[]; lines?: [number, number][][]; size?: 'tall-map' | 'mini'; onPick?: (lat: number, lng: number) => void; onMove?: (id: string, lat: number, lng: number) => void; fit: string }
const TRUCK = '<svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2m10 0H9m10 0h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>'
const MARK = '<svg viewBox="0 0 24 24"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>'

/** OpenStreetMap needs no key or card. To use Google Maps, replace the tile layer here. */
export default function LeafletMap({ pins, lines = [], size, onPick, onMove, fit }: MapProps) {
  const el = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null), layer = useRef<L.LayerGroup | null>(null), last = useRef(''), box = useRef(() => {}), pick = useRef(onPick), move = useRef(onMove)
  pick.current = onPick; move.current = onMove
  useEffect(() => {
    const m = L.map(el.current!, { preferCanvas: true, scrollWheelZoom: false, zoomControl: size !== 'mini' }).setView([6.911, 79.865], 15); m.attributionControl.setPrefix(false)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m)
    m.on('click', (e) => pick.current?.(e.latlng.lat, e.latlng.lng))
    layer.current = L.layerGroup().addTo(m); map.current = m
    const ro = new ResizeObserver(() => { m.invalidateSize({ animate: false }); box.current() }); ro.observe(el.current!)
    return () => { ro.disconnect(); m.remove(); last.current = '' }
  }, [size])
  useEffect(() => {
    const g = layer.current!; g.clearLayers()
    for (const l of lines) L.polyline(l, { color: '#16a34a', weight: 6, opacity: 0.6 }).addTo(g)
    for (const p of pins) {
      const small = p.kind === 'stop' || p.kind === 'done', px = small ? (p.text ? 26 : 16) : 36, icon = small ? p.text ?? '' : p.kind === 'mark' ? MARK : TRUCK
      const mk = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<span class="pin ${p.kind}" style="width:${px}px;height:${px}px;${small && p.text ? 'background:#14532d' : ''}">${icon}</span>`, iconSize: [px, px], iconAnchor: [px / 2, px / 2] }), draggable: Boolean(move.current), zIndexOffset: small ? 0 : 500, title: small ? p.label : undefined }).addTo(g)
      const name = document.createElement('span'); name.textContent = p.label ?? ''
      if (p.label && !small) mk.bindTooltip(name, { permanent: true, direction: 'right', offset: [18, 0], className: `name ${p.kind}` })
      if (p.go) mk.on('click', p.go)
      mk.on('dragend', () => { const { lat, lng } = mk.getLatLng(); move.current?.(p.id, lat, lng) })
    }
    const pts = [...lines.flat(), ...pins.map((p) => [p.lat, p.lng] as [number, number])]
    box.current = () => { if (pts.length) map.current?.fitBounds(pts, { padding: [40, 40], maxZoom: 16, animate: false }) }
    if (pts.length && last.current !== fit) { box.current(); last.current = fit }
  })
  return <div ref={el} className={`map ${size ?? ''} ${onPick ? 'pick' : ''}`} />
}

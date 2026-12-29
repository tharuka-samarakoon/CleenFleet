'use client'
import dynamic from 'next/dynamic'
import type { Fleet } from './types'

export const Map = dynamic(() => import('./LeafletMap'), { ssr: false, loading: () => <div className="map" /> })
export const truckPins = (fleet: Fleet[]) => fleet.filter((f) => f.status === 'active' && f.lat != null).map((f) => ({ id: f.route_id, lat: f.lat!, lng: f.lng!, kind: f.delay_until || f.stale ? 'late' as const : 'truck' as const, label: `${f.truck}${f.delay_until ? ' · Delayed' : f.stale ? ' · No signal' : ''}` }))

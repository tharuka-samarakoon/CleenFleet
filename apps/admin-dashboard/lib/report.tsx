'use client'
import { must } from '@cleenfleet/shared'
import type { Profile } from '@cleenfleet/types'
import { Camera, Clock, MapPin, Truck, User } from 'lucide-react'
import { db } from './db'
import type { Fleet, Report } from './types'
import { at, shift, typeOf, WASTE, when } from './types'
import { Fact, Photo } from './ui'

export type Full = Report & { who?: Profile }
export async function loadReport(id: string): Promise<Full> {
  const c = await must<Report>(db.from('complaints').select('*').eq('id', id).single()), [who] = await must<Profile[]>(db.from('profiles').select('*').eq('id', c.resident_id))
  return { ...c, who }
}
/** The left side of a report: photo and facts as the resident sent them. */
export function ReportCard({ r, route }: { r: Full; route?: Fleet }) {
  return <section className="card tall"><Photo path={r.photo_path} alt="Photo from the resident" fallback="/ob-bins.webp" /><small className="row" style={{ gap: 6 }}><Camera style={{ width: 14 }} />{r.photo_path ? `Resident photo · ${when(r.created_at)}` : 'The resident sent no photo'}</small>
    {r.more_photos.length > 0 && <div className="two">{r.more_photos.map((p) => <Photo key={p} path={p} alt="Another photo from the resident" fallback="/ob-bins.webp" />)}</div>}
    <h3>{typeOf(r)}</h3>
    <div className="facts"><Fact icon={MapPin} label="Address">{r.address}{route?.ward && ` · ${route.ward}`}</Fact><Fact icon={Truck} label="Route">{route ? `${route.code} · ${route.truck ?? 'No truck'}${route.start_time ? ` · ${shift(route.start_time, route.end_time)}` : ''}` : 'No route'}</Fact><Fact icon={User} label="Reported by">{r.who?.full_name || 'Resident'}{r.who?.phone && <> · <a href={`tel:${r.who.phone.replace(/\s/g, '')}`}>{r.who.phone}</a></>}</Fact><Fact icon={Clock} label="Reported">{when(r.created_at)}{r.waste && ` · ${WASTE[r.waste][1]}`}</Fact></div>
    {r.note && <div className="note quiet"><span><b className="muted">Resident note</b>“{r.note}”</span></div>}</section>
}
export const slotText = (r: Report) => { if (!r.slot_start) return 'No time set'; const d = new Date(r.slot_start), t = new Date(), day = d.toDateString() === t.toDateString() ? 'Today' : d.toDateString() === new Date(Date.now() + 864e5).toDateString() ? 'Tomorrow' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); return `${day}, ${at(r.slot_start)}${r.slot_end ? ` – ${at(r.slot_end)}` : ''}` }

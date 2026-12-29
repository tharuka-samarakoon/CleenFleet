'use client'
import { must } from '@cleenfleet/shared'
import type { Crew, Driver, DriverCheck, Profile, Trip, Truck } from '@cleenfleet/types'
import { db } from './db'
import { today, type Fleet } from './types'

export type Person = Driver & { name: string; phone: string | null; photo: string | null; route?: Fleet; check?: DriverCheck }
export interface Fleetbook { drivers: Person[]; trucks: (Truck & { route?: Fleet })[]; crew: Crew[]; trips: Trip[] }
/** Drivers, trucks and crew of the council, joined to today's routes. */
export async function loadCrew(fleet: Fleet[]): Promise<Fleetbook> {
  const [drivers, profiles, trucks, crew, checks, trips] = await Promise.all([must<Driver[]>(db.from('drivers').select('*').order('code')), must<Profile[]>(db.from('profiles').select('*').eq('role', 'driver')), must<Truck[]>(db.from('trucks').select('*').order('code')), must<Crew[]>(db.from('crew').select('*').order('code')), must<DriverCheck[]>(db.from('driver_checks').select('*').eq('day', today())), must<Trip[]>(db.from('trips').select('*').eq('trip_date', today()).order('started_at', { ascending: false }))])
  return { crew, trips, trucks: trucks.map((t) => ({ ...t, route: fleet.find((f) => f.truck_id === t.id) })), drivers: drivers.map((d) => { const p = profiles.find((x) => x.id === d.id); return { ...d, name: p?.full_name || d.code, phone: p?.phone ?? null, photo: p?.avatar_path ?? null, route: fleet.find((f) => f.driver_id === d.id), check: checks.find((c) => c.driver_id === d.id) } }) }
}
export const free = (d: Person) => d.active && !d.on_leave && !d.route
export function dutyOf(d: Person): [string, 'green' | 'blue' | 'amber' | 'grey'] {
  return !d.active ? ['Account off', 'grey'] : d.on_leave ? ['On leave', 'amber'] : d.route?.status === 'active' ? ['On shift', 'green'] : d.route ? [d.route.waste && d.route.status === 'none' ? 'Due today' : 'Off duty', 'grey'] : ['Available', 'blue']
}

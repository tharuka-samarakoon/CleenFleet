import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Slot } from '@cleenfleet/types'

/** Works only with supabase/local. Real projects set their own key in .env. */
export const LOCAL_ANON_KEY = 'local-anonymous'
export interface Store { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>; removeItem(k: string): Promise<void> }

export function makeClient(url: string, key: string, storage?: Store): SupabaseClient {
  return createClient(url, key, { auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
}
export const isOffline = (e: unknown) => /network|fetch|timeout|abort|load failed/i.test(String((e as Error)?.message ?? e))

/** Returns the data or throws, so callers need one try/catch. */
export async function must<T>(p: PromiseLike<{ data: T | null; error: { message: string; code?: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p
  if (error) throw Object.assign(new Error(error.message), { code: error.code })
  return data as NonNullable<T>
}
/** Drivers type "DR-204"; the account behind it is an address that never receives mail. */
export const driverEmail = (code: string) => `${code.trim().toLowerCase()}@drivers.cleenfleet.lk`

export interface PickupDay { date: Date; slot: Slot | null }
/** The next days of a weekly timetable, starting today. */
export function upcoming(slots: Slot[], days = 14, from = new Date()): PickupDay[] {
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(from); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() + i)
    return { date, slot: slots.find((s) => s.dow === date.getDay()) ?? null }
  })
}
/** A weekly calendar file with pickup reminders only. Truck alerts cannot live in a calendar. */
export function calendarFile(slots: Slot[], title: (s: Slot) => string, alarms: { night: boolean; morning: boolean }) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const events = upcoming(slots, 7).filter((d) => d.slot).map(({ date, slot }) => {
    const s = slot!, day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`, h = Number(s.start_time.slice(0, 2)), m = Number(s.start_time.slice(3, 5))
    const alarm = (min: number) => `BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${title(s)}\r\nTRIGGER:-PT${min}M\r\nEND:VALARM\r\n`
    return `BEGIN:VEVENT\r\nUID:${s.id}@cleenfleet\r\nDTSTAMP:${day}T000000Z\r\nDTSTART;TZID=Asia/Colombo:${day}T${pad(h)}${pad(m)}00\r\nDTEND;TZID=Asia/Colombo:${day}T${s.end_time.slice(0, 5).replace(':', '')}00\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:${title(s)}\r\n${alarms.night ? alarm((h + 4) * 60 + m) : ''}${alarms.morning ? alarm(30) : ''}END:VEVENT\r\n`
  })
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CleenFleet//EN\r\nBEGIN:VTIMEZONE\r\nTZID:Asia/Colombo\r\nBEGIN:STANDARD\r\nDTSTART:19700101T000000\r\nTZOFFSETFROM:+0530\r\nTZOFFSETTO:+0530\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n${events.join('')}END:VCALENDAR\r\n`
}

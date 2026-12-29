import AsyncStorage from '@react-native-async-storage/async-storage'
import { calendarFile, translate, upcoming, type Lang } from '@cleenfleet/shared'
import type { Slot } from '@cleenfleet/types'
import * as Calendar from 'expo-calendar/legacy'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { db } from '@cleenfleet/ui'

/** Kept on the server too (profiles.alerts), because push messages are sent from there. */
export interface Alerts { near: boolean; soon: boolean; delay: boolean; night: boolean; morning: boolean; reports: boolean; quiet: boolean }
export const defaults: Alerts = { near: true, soon: true, delay: true, night: true, morning: false, reports: true, quiet: true }
export const allowed = (a: Alerts, kind: string) => {
  const h = new Date().getHours()
  if (a.quiet && (h >= 22 || h < 6)) return false
  return kind === 'near' ? a.near : kind === 'soon' ? a.soon : kind === 'delay' || kind === 'started' ? a.delay : ['assigned', 'resolved', 'closed'].includes(kind) ? a.reports : true
}
const web = Platform.OS === 'web'
// Set when the project has an Expo (EAS) id. Alerts then also arrive while the app is closed. See docs/SETUP.md.
const pushProject = process.env.EXPO_PUBLIC_EAS_PROJECT_ID

if (!web) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) })

export async function askToNotify(): Promise<boolean> {
  if (web) return 'Notification' in window && (await Notification.requestPermission()) === 'granted'
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'CleenFleet', importance: Notifications.AndroidImportance.HIGH })
  return (await Notifications.requestPermissionsAsync()).granted
}
/** Tells the server where to send alerts for this person. */
export async function joinPush(user: string, lang: Lang) {
  if (web || !pushProject) return
  try { const { data } = await Notifications.getExpoPushTokenAsync({ projectId: pushProject }); await db.from('profiles').update({ push_token: data, lang }).eq('id', user) } catch { /* Tried again the next time the app opens. */ }
}
/** Before logging out, so the next person on this phone does not get these alerts. */
export const leavePush = async (user: string) => { if (!web && pushProject) await db.from('profiles').update({ push_token: null }).eq('id', user) }

export async function alertNow(title: string, body = '', inSeconds = 0) {
  if (!web && pushProject && !inSeconds) return // The push message already shows it.
  try {
    if (web) setTimeout(() => { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body }) }, inSeconds * 1000)
    else await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: inSeconds ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: inSeconds } : null })
  } catch { /* Blocked by the phone. The alerts page still shows it. */ }
}
const name = (lang: Lang, s: Slot) => `${translate(lang, s.waste)} · ${translate(lang, `${s.waste}Bin`)}`

/** Sets weekly reminders on the phone itself, so they ring without a connection. */
export async function planReminders(slots: Slot[], a: Alerts, lang: Lang) {
  if (web) return
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return
    await Notifications.cancelAllScheduledNotificationsAsync()
    const weekly = (dow: number, hour: number, minute: number, title: string, body: string) =>
      Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: ((dow + 7) % 7) + 1, hour, minute } })
    for (const s of slots) {
      const [h, m] = s.start_time.split(':').map(Number), early = h * 60 + m - 30
      if (a.night) await weekly(s.dow - 1, 20, 0, `${translate(lang, 'tomorrow')}: ${translate(lang, s.waste)}`, translate(lang, `${s.waste}Bin`))
      if (a.morning && early >= (a.quiet ? 360 : 0)) await weekly(s.dow, Math.floor(early / 60), early % 60, translate(lang, 'putOut'), name(lang, s))
    }
  } catch { /* Not available here, for example without Google Play services. */ }
}

/** Pickup days go in the calendar with pickup reminders only. Live truck alerts cannot. */
export async function addToCalendar(slots: Slot[], a: { night: boolean; morning: boolean }, lang: Lang): Promise<boolean> {
  if (web) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([calendarFile(slots, (s) => name(lang, s), a)], { type: 'text/calendar' }))
    link.download = 'cleenfleet-pickups.ics'; link.click(); URL.revokeObjectURL(link.href)
    return true
  }
  if (!(await Calendar.requestCalendarPermissionsAsync()).granted) return false
  const own = (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).filter((c) => c.allowsModifications)
  const id = (Platform.OS === 'ios' ? (await Calendar.getDefaultCalendarAsync()).id : (own.find((c) => c.isPrimary) ?? own[0])?.id)
  if (!id) return false
  const old: string[] = JSON.parse((await AsyncStorage.getItem('cf.calendar')) || '[]')
  for (const e of old) await Calendar.deleteEventAsync(e).catch(() => {})
  const made: string[] = []
  for (const { date, slot } of upcoming(slots, 7)) if (slot) {
    const at = (t: string) => { const d = new Date(date), [h, m] = t.split(':').map(Number); d.setHours(h, m, 0, 0); return d }
    const start = at(slot.start_time), alarms = [...(a.night ? [{ relativeOffset: -((start.getHours() + 4) * 60 + start.getMinutes()) }] : []), ...(a.morning ? [{ relativeOffset: -30 }] : [])]
    made.push(await Calendar.createEventAsync(id, { title: name(lang, slot), startDate: start, endDate: at(slot.end_time), timeZone: 'Asia/Colombo', alarms, recurrenceRule: { frequency: Calendar.Frequency.WEEKLY } }))
  }
  await AsyncStorage.setItem('cf.calendar', JSON.stringify(made))
  return true
}

// Sends a phone alert for each new row in public.notifications, also while the app is closed.
// Called by a Supabase Database Webhook (INSERT on notifications). Setup: docs/SETUP.md.
import { createClient } from 'npm:@supabase/supabase-js@2'

type Lang = 'en' | 'si' | 'ta'
const TEXT: Record<string, Record<Lang, [string, string]>> = {
  near: { en: ['Your garbage truck is approaching!', 'It is close to your home. Please put your waste out.'], si: ['කසළ ට්‍රක් එක ළඟයි!', 'දැන් කසළ එළියට දාන්න.'], ta: ['குப்பை வண்டி நெருங்குகிறது!', 'கழிவை வெளியே வைக்கவும்.'] },
  soon: { en: ['The truck is on its way to you', 'It is a few stops away.'], si: ['ට්‍රක් එක ඔබ පැත්තට එනවා', 'තව නැවතුම් කීපයයි.'], ta: ['வண்டி உங்களை நோக்கி வருகிறது', 'இன்னும் சில நிறுத்தங்கள்.'] },
  started: { en: ['Collection has started', ''], si: ['කසළ එකතුව පටන් ගත්තා', ''], ta: ['சேகரிப்பு தொடங்கியது', ''] },
  delay: { en: ['Truck is running late', ''], si: ['ට්‍රක් එක ප්‍රමාදයි', ''], ta: ['வண்டி தாமதமாகிறது', ''] },
  schedule: { en: ['Pickup days changed', ''], si: ['කසළ ගන්න දවස් වෙනස් වුණා', ''], ta: ['சேகரிப்பு நாட்கள் மாறின', ''] },
  assigned: { en: ['A crew is coming', ''], si: ['කණ්ඩායම එනවා', ''], ta: ['குழு வருகிறது', ''] },
  resolved: { en: ['Your report is fixed', ''], si: ['ඔබේ පැමිණිල්ල විසඳුවා', ''], ta: ['உங்கள் புகார் தீர்க்கப்பட்டது', ''] },
  closed: { en: ['Your report is closed', ''], si: ['ඔබේ පැමිණිල්ල වසා ඇත', ''], ta: ['உங்கள் புகார் மூடப்பட்டது', ''] },
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('PUSH_SECRET')
  if (!secret || req.headers.get('x-push-secret') !== secret) return new Response('No', { status: 401 })
  const { record } = await req.json()
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: who } = await db.from('profiles').select('push_token, lang, alerts').eq('id', record.user_id).single()
  // Each person can turn groups of alerts off in the app. Nothing is sent from 22:00 to 06:00 while quiet hours are on, which is the default.
  const on = (k: string) => who?.alerts?.[k] !== false, group = ({ near: 'near', soon: 'soon', delay: 'delay', started: 'delay', assigned: 'reports', resolved: 'reports', closed: 'reports' } as Record<string, string>)[record.kind]
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', hourCycle: 'h23' }).format(new Date()))
  if (!who?.push_token || (group && !on(group)) || (on('quiet') && (hour >= 22 || hour < 6))) return new Response('skipped')
  const [title, body] = record.kind === 'announcement' ? [record.data.title, record.data.body ?? ''] : TEXT[record.kind]?.[who.lang as Lang] ?? []
  if (!title) return new Response('skipped')
  const res = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: who.push_token, title, body: body || record.data.code || undefined, sound: 'default', priority: 'high', channelId: 'default' }) })
  const out = await res.json().catch(() => null)
  // The app was removed from that phone.
  if (out?.data?.details?.error === 'DeviceNotRegistered') await db.from('profiles').update({ push_token: null }).eq('id', record.user_id)
  return new Response(res.ok ? 'sent' : 'failed', { status: res.ok ? 200 : 502 })
})

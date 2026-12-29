'use client'
import { BatteryLow, CircleCheck, Clock, KeyRound, Send, ShieldCheck, TriangleAlert, Truck, Users, WifiOff, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { AlertAction } from '@/lib/alert'
import { db } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { at, type Alert } from '@/lib/types'
import { Btn, done, Dot, Field, FormDialog, Kpi, Nothing, Tag, toast, Top } from '@/lib/ui'

const ICON: Record<Alert['kind'], LucideIcon> = { handover: Users, signal: WifiOff, emergency: TriangleAlert, delay: Clock, battery: BatteryLow, driver: Users, late: Clock, sla: TriangleAlert, password: KeyRound }
export default function Alerts() {
  const { alerts, fleet, handovers, council, canEdit } = useDesk(), [send, setSend] = useState(false), run = fleet.filter((f) => f.status === 'active'), now = alerts.filter((a) => a.now).length, low = run.filter((f) => f.battery != null && f.battery <= 20), quiet = run.filter((f) => f.stale)
  const steps: [string, string, string, string][] = [
    ['Phone GPS', 'Live tracking every 15 s', `${run.length - quiet.length} live`, 'green'], ['Offline stop list', 'Stops are saved on the phone and sent later', `${quiet.length} silent`, 'blue'], ['Battery saver', 'Position once a minute below 20%', `${low.length} low`, 'grey'],
    ['Dead-phone check-in', 'Driver shows a QR code at the depot', 'By hand', 'amber'], ['Driver handover', 'Another driver finishes the route', `${handovers.length} pending`, 'red']]
  return <>
    <Top over="Safety" title="Live alerts" sub={`Problems from drivers, trucks and reports · updated ${at(new Date().toISOString())}`}>{canEdit && <Btn icon={Send} onClick={() => setSend(true)}>Broadcast update</Btn>}</Top>
    <div className="body">
      <div className="kpis"><Kpi label="Open alerts" value={alerts.length} note={now ? `${now} need action now` : 'Nothing urgent'} noteTone={now ? 'red' : 'green'} icon={TriangleAlert} tone="red" /><Kpi label="Trucks without signal" value={quiet.length} note={quiet.map((f) => f.truck).join(', ') || `Silent for over ${council.stale_min} min`} icon={WifiOff} tone="blue" /><Kpi label="Low phone battery" value={low.length} note={low.map((f) => `${f.driver_code} at ${f.battery}%`).join(' · ') || 'All above 20%'} icon={BatteryLow} tone="amber" noteTone={low.length ? 'amber' : 'green'} /><Kpi label="Trucks on route" value={run.length} note={`${fleet.filter((f) => f.waste).length} routes collect today`} icon={Truck} noteTone="accent" /></div>
      <div className="cols">
        <section className="card under"><div className="row between"><div><h2>Alert queue</h2><small>Most urgent first</small></div><Tag tone={alerts.length ? 'red' : 'green'}>{alerts.length} open</Tag></div>
          {alerts.length ? alerts.map((a) => <article key={a.id} className={`alert a-${a.tone}`}><Dot icon={ICON[a.kind]} size="b" tone={a.tone} /><span className="grow"><b>{a.title}</b><small>{a.text}</small></span><span className="side-r"><Tag tone={a.tone}>{a.tag}</Tag><AlertAction a={a} /></span></article>) : <Nothing icon={CircleCheck} title="No open alerts" text="Every truck and report is on track." />}</section>
        <section className="card under"><div><h2>Fail-safe ladder</h2><small>What happens when something fails</small></div>
          <div className="stack" style={{ gap: 18, marginTop: 4 }}>{steps.map(([a, b, c, tone], i) => <div className="row" key={a}><span className={`rank ${tone}`} style={{ borderRadius: 99 }}>{i + 1}</span><span className="grow"><b>{a}</b><small>{b}</small></span><b className={`t-${tone}`} style={{ fontSize: 12 }}>{c}</b></div>)}</div>
          <div className="foot"><div className="note green"><ShieldCheck /><span>Residents see the truck, its ETA and the driver’s name. Phone numbers and check-in photos stay in this workspace.</span></div></div></section>
      </div>
    </div>
    {send && <FormDialog title="Broadcast update" text="Tell residents about a delay or a change to their collection." ok="Send to residents" close={() => setSend(false)} save={async (f) => { await done(db.from('announcements').insert({ council_id: council.id, route_id: f.route || null, title: f.title.trim(), body: f.body.trim() })); toast('Update sent', 'Residents see it in the app') }}>
      <Field label="Send to"><select name="route"><option value="">Every route</option>{fleet.map((r) => <option key={r.route_id} value={r.route_id}>{r.code} · {r.area} · {r.ward}</option>)}</select></Field><Field label="Title" name="title" maxLength={80} placeholder="e.g. Trucks are running late" required /><Field label="Message"><textarea name="body" maxLength={300} placeholder="Please keep your bins out." /></Field></FormDialog>}
  </>
}

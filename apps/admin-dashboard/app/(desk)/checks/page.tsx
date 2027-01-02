'use client'
import { Download, IdCard, ScanFace, ShieldCheck, TriangleAlert, Truck, User, Users, X } from 'lucide-react'
import { useState } from 'react'
import { loadCrew, type Person as P } from '@/lib/crew'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { at, saveCsv } from '@/lib/types'
import { Btn, done, Dot, Face, Kpi, Loading, Nothing, Person, Photo, Tag, toast, Top, useAct } from '@/lib/ui'

export default function Checks() {
  const { fleet, canEdit } = useDesk(), [busy, act] = useAct(), [pick, setPick] = useState('')
  const { data, error, reload } = useLive(`checks-${fleet.length}`, () => loadCrew(fleet), ['driver_checks', 'trips'])
  if (!data) return <Loading error={error} />
  const crewOf = (d: P) => { const all = data.crew.filter((c) => c.route_id === d.route?.route_id).length, t = data.trips.find((x) => x.driver_id === d.id); return { all, on: t ? t.crew.length : null } }
  const rows = data.drivers.filter((d) => d.check || (d.route && d.active)).sort((a, b) => Number(b.check?.status === 'waiting') - Number(a.check?.status === 'waiting')), signed = rows.filter((d) => d.check), wait = signed.filter((d) => d.check!.status === 'waiting'), bad = signed.filter((d) => d.check!.status === 'failed'), d = rows.find((x) => x.id === pick) ?? rows[0], c = d?.check
  const crews = rows.map(crewOf).filter((x) => x.on != null), full = crews.filter((x) => x.on! >= x.all).length
  const stateOf = (x: P): [string, 'green' | 'red' | 'amber' | 'grey'] => !x.check ? ['Not signed in', 'grey'] : x.check.status === 'passed' ? ['Verified', 'green'] : x.check.status === 'failed' ? ['Rejected', 'red'] : ['Needs review', 'amber']
  const decide = (ok: boolean) => act(ok ? 'ok' : 'no', async () => { await done(db.rpc('decide_check', { p_id: c!.id, p_ok: ok })); await reload(); toast(ok ? 'Driver verified' : 'Photo rejected', d.name, ok ? undefined : 'warn') })
  const line = (icon: typeof User, a: string, b: string, tag: string, tone: 'green' | 'red' | 'amber' | 'grey') => <div><Dot icon={icon} tone={tone === 'grey' ? undefined : tone} /><span className="grow"><b>{a}</b><small>{b}</small></span><Tag tone={tone}>{tag}</Tag></div>
  return <>
    <Top over="People" title="Driver verification" sub="Shift sign-ins today · sign-in method, face photo and crew"><Btn icon={Download} onClick={() => saveCsv('sign-ins', [['Driver', 'ID', 'Truck', 'Signed in', 'Method', 'Photo', 'Crew', 'Status'], ...rows.map((x) => [x.name, x.code, x.route?.truck, x.check && at(x.check.created_at), x.check?.method, x.check?.photo_path ? 'yes' : 'no', crewOf(x).on, stateOf(x)[0]])])}>Export log</Btn></Top>
    <div className="body">
      <div className="kpis"><Kpi label="Signed in today" value={`${signed.length} / ${rows.length}`} note={wait.length ? `${wait.length} waiting for your review` : 'All reviewed'} icon={ShieldCheck} noteTone={wait.length ? 'amber' : 'green'} /><Kpi label="Verified" value={signed.length - wait.length - bad.length} note="Approved by staff" icon={User} tone="green" /><Kpi label="Full crews" value={`${full} / ${crews.length}`} note={crews.length ? 'Of the trucks that left' : 'No truck has left yet'} icon={Users} tone="amber" /><Kpi label="Rejected today" value={bad.length} note={bad.map((x) => x.code).join(', ') || 'None'} icon={TriangleAlert} tone="red" noteTone={bad.length ? 'red' : 'green'} /></div>
      <div className="cols">
        <section className="card under"><div className="row between"><div><h2>Sign-ins today</h2><small>Every driver shows who they are before the shift</small></div><Tag tone="green">Live</Tag></div>
          {rows.length ? <div className="grid"><table><thead><tr>{['Driver', 'Truck', 'Signed in with', 'Photo', 'Crew', 'Status'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((x) => { const [n, t] = stateOf(x), k = crewOf(x); return <tr key={x.id} className={`pick ${t === 'red' ? 'red' : x === d ? 'on' : ''}`} onClick={() => setPick(x.id)}><td><button aria-label={`Show ${x.name}`} onClick={() => setPick(x.id)}><Person name={x.name} photo={x.photo} sub={`${x.code}${x.check ? ` · ${at(x.check.created_at)}` : ''}`} /></button></td><td><b>{x.route?.truck ?? '—'}</b></td><td className="muted">{x.check ? x.check.method === 'fingerprint' ? 'Fingerprint' : 'Password' : '—'}</td><td className="muted">{x.check ? x.check.photo_path ? 'Sent' : 'None' : '—'}</td><td className="muted">{k.on == null ? '—' : `${k.on} / ${k.all}`}</td><td><Tag tone={t}>{n}</Tag></td></tr> })}</tbody></table></div> : <Nothing icon={ShieldCheck} title="No sign-ins yet" />}
          <div className="foot"><div className="note green grow"><ShieldCheck /><span>The app does not judge faces. A person compares the photo with the driver, and only council staff can open it.</span></div></div></section>
        {d && <section className="card under"><div className="row between"><div><h2>{c?.status === 'waiting' ? 'Needs review' : 'Sign-in details'}</h2><small>{d.code}{d.route ? ` · Route ${d.route.code}` : ''}</small></div><Tag tone={stateOf(d)[1]}>{stateOf(d)[0]}</Tag></div>
          <div className="tiles"><div><Face name={d.name} photo={d.photo} /><span><b>{d.name}</b><small>{[d.code, d.route?.truck, d.route && `Route ${d.route.code}`].filter(Boolean).join(' · ')}</small></span></div></div>
          {c?.photo_path && <Photo path={c.photo_path} alt={`Check-in photo of ${d.name}`} fallback="/truck-photo.webp" />}
          <span className="cap">Checks</span><div className="lines">{line(IdCard, 'Sign-in', c ? `${c.method === 'fingerprint' ? 'Fingerprint on the phone' : 'Employee ID and password'} · ${at(c.created_at)}` : 'Has not signed in today', c ? 'Passed' : 'Waiting', c ? 'green' : 'grey')}{line(ScanFace, 'Face photo', c?.photo_path ? c.decided_by ? `Checked by ${c.decided_by}` : 'Compare it with the driver' : 'No photo sent', c?.status === 'passed' ? c.photo_path ? 'Passed' : 'Approved without photo' : c?.status === 'failed' ? 'Rejected' : c?.photo_path ? 'Check' : 'Missing', c?.status === 'passed' ? 'green' : c?.status === 'failed' ? 'red' : 'amber')}{d.route && line(Users, 'Crew', crewOf(d).on == null ? `${crewOf(d).all} planned` : `${crewOf(d).on} of ${crewOf(d).all} on board`, crewOf(d).on == null ? 'Waiting' : crewOf(d).on! >= crewOf(d).all ? 'Full' : 'Short', crewOf(d).on == null ? 'grey' : crewOf(d).on! >= crewOf(d).all ? 'green' : 'red')}{d.route?.truck && line(Truck, `Truck ${d.route.truck}`, d.route.model ?? '', data.trucks.find((t) => t.id === d.route!.truck_id)?.status === 'repair' ? 'In repair' : 'Ready', data.trucks.find((t) => t.id === d.route!.truck_id)?.status === 'repair' ? 'red' : 'green')}</div>
          {canEdit && c?.status === 'waiting' && <div className="foot"><Btn className="fill" icon={ShieldCheck} busy={busy === 'ok'} onClick={() => decide(true)}>Approve driver</Btn><Btn kind="plain" icon={X} busy={busy === 'no'} onClick={() => decide(false)}>Reject</Btn></div>}{c?.status === 'failed' && <p>The driver must submit a new check-in before approval.</p>}</section>}
      </div>
    </div>
  </>
}

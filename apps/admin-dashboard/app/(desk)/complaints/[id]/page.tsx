'use client'
import { must } from '@cleenfleet/shared'
import { CalendarPlus, Check, LayoutDashboard, MessageCircle, Star, TriangleAlert, X } from 'lucide-react'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { loadReport, ReportCard, slotText } from '@/lib/report'
import { due, reportState, span, typeOf, when, type Stats } from '@/lib/types'
import { Btn, done, Dot, Loading, Opt, Photo, Steps, SwitchLine, Tag, toast, Top, useAct, type Step } from '@/lib/ui'

type Pick = 'resolve' | 'follow' | 'close'
export default function ReportPage() {
  const { id } = useParams<{ id: string }>(), router = useRouter(), { council, fleet, reload: refresh, canEdit } = useDesk(), [busy, act] = useAct(), [pick, setPick] = useState<Pick | null>(null), [why, setWhy] = useState(''), [tell, setTell] = useState(true)
  const { data, error, reload } = useLive(`report-${id}`, async () => { const [r, s] = await Promise.all([loadReport(id), must<Stats>(db.rpc('council_stats', { p_days: 7 }))]); return { r, s } }, ['complaints'])
  if (!data) return <Loading error={error} />
  const { r, s } = data, route = fleet.find((f) => f.route_id === r.route_id), crew = [r.crew_truck, r.crew_driver].filter(Boolean).join(' · '), first = r.who?.full_name.split(' ')[0] || 'The resident', live = r.status === 'open' || r.status === 'assigned', choice = pick ?? (r.status === 'assigned' ? 'resolve' : 'follow')

  if (!live) { const ok = r.status === 'resolved', took = new Date(r.resolved_at!).getTime() - new Date(r.created_at).getTime(), late = r.resolved_at! > r.due_at, spot = s.hotspots.find((h) => h.n >= 3 && r.address.includes(h.street)); return <>
    <Top over="Complaints" title={ok ? 'Report resolved' : 'Report closed'} sub={`${r.code} · ${r.address}${route ? ` · ${route.ward}` : ''}`} back="/complaints"><Tag tone={ok ? 'green' : 'grey'}>{ok ? 'Resolved' : 'Not valid'}</Tag></Top>
    <div className="body"><div className="cols c420">
      <section className="card tall"><div className="row" style={{ gap: 16 }}><Dot icon={ok ? Check : X} size="big" tone={ok ? 'green' : undefined} /><div><h3 style={{ fontSize: 24 }}>{ok ? 'Marked as resolved' : 'Closed as not valid'}</h3><p className="muted">{ok ? 'The resident can confirm it in the app and rate the service.' : `Reason given: ${r.reply}`}</p></div></div>
        <div className="table-kv"><div><span>Report</span><b>{r.code} · {typeOf(r)}</b></div>{ok && <div><span>Resolution</span><b>{crew && r.resolved_by === r.crew_driver ? `Collected by ${crew}` : 'Marked by the council'}</b></div>}<div><span>Finished</span><b>{when(r.resolved_at!)}</b></div><div><span>Time taken</span><b>{span(took)}</b><Tag tone={late ? 'amber' : 'green'}>{late ? 'After the deadline' : `Within ${council.sla_hours} h`}</Tag></div>{ok && <><div><span>Resident says</span><b>{r.confirmed ? 'It is fixed' : 'No answer yet'}</b><Tag tone={r.confirmed ? 'green' : 'grey'}>{r.confirmed ? 'Confirmed' : 'Waiting'}</Tag></div><div><span>Rating</span><b>{r.stars ? <span className="row" style={{ gap: 4 }}><Star style={{ width: 15, fill: 'currentColor' }} />{r.stars} of 5{r.tags.length > 0 && ` · ${r.tags.join(', ')}`}</span> : `Asked from ${first}`}</b>{!r.stars && <Tag>Waiting</Tag>}</div></>}</div>
        <div className="foot"><Btn icon={LayoutDashboard} href="/">Back to fleet overview</Btn><Btn kind="plain" href="/complaints">Back to reports</Btn></div></section>
      <section className="card tall"><div className="row between"><div><h2>{r.proof_path ? 'Photo proof' : 'Resident photo'}</h2><small>{r.proof_path ? `From ${r.crew_driver ?? 'the crew'}` : 'The crew sent no photo'}</small></div>{r.proof_path && <Tag tone="green">From the crew</Tag>}</div><Photo path={r.proof_path ?? r.photo_path} alt={r.proof_path ? 'Photo from the crew' : 'Photo from the resident'} fallback="/truck-photo.webp" />
        {spot && <div className="note amber"><TriangleAlert /><span><b>{spot.street} is a hotspot</b>{spot.n} reports in 7 days. Think about an extra pickup there.</span></div>}
        <b>What happens next</b><Steps items={[{ title: 'Report closed', text: `${when(r.resolved_at!)}${r.resolved_by ? ` · by ${r.resolved_by}` : ''}`, state: 'done' }, ...(ok ? [{ title: 'Resident confirms and rates', text: r.confirmed ? 'Done' : 'If it is not fixed, the report opens again', state: r.confirmed ? 'done' : 'now' } as Step] : [])]} /></section>
    </div></div>
  </> }

  const early = choice === 'resolve' && r.status === 'assigned' && !!r.slot_start && Date.parse(r.slot_start) > Date.now()
  const send = () => { if (early) return; if (choice === 'follow') return router.push(`/followups/${r.id}`); act('send', async () => { await done(db.rpc('handle_complaint', { p_id: r.id, p_action: choice, p_reply: why.trim() || null, p_tell: tell })); await reload(); refresh(); toast(choice === 'resolve' ? 'Report resolved' : 'Report closed', tell ? 'The resident was told' : undefined) }) }
  const steps: Step[] = [{ title: 'Reported by resident', text: when(r.created_at), state: 'done' }, ...(route ? [{ title: `Matched to Route ${route.code}`, text: 'From the resident’s home', state: 'done' } as Step] : []), ...(r.confirmed === false ? [{ title: 'Resident says it is not fixed', text: 'The report was opened again', state: 'bad' } as Step] : []), ...(r.status === 'assigned' ? [{ title: `Follow-up sent${crew ? ` · ${crew}` : ''}`, text: `${slotText(r)}${r.handled_by ? ` · by ${r.handled_by}` : ''}`, state: 'done' } as Step] : []), { title: 'Resolution', text: r.status === 'assigned' ? 'Waiting for the crew, or for you' : 'Waiting for your decision', state: 'now' }]
  const [name] = reportState(r), [left, tone] = due(r)
  return <>
    <Top over="Complaints" title={`Report ${r.code}`} sub={`${typeOf(r)} · ${r.address}`} back="/complaints"><Tag tone={tone === 'grey' ? 'blue' : tone}>{name === 'Overdue' ? left : `${name} · ${left}`}</Tag></Top>
    <div className="body"><div className="cols form"><ReportCard r={r} route={route} />
      <section className="card tall"><h3>Resolve report</h3><span className="cap">Activity</span><Steps items={steps} />
        {canEdit && <><span className="cap">Resolution</span><div className="stack" role="radiogroup" aria-label="Resolution"><Opt first on={choice === 'resolve'} pick={() => setPick('resolve')} title="Collected — mark as resolved" text={r.proof_path ? 'The crew sent a photo' : crew ? `${crew} was sent` : 'Use this when you know it is done'} /><Opt first on={choice === 'follow'} pick={() => setPick('follow')} title={r.status === 'assigned' ? 'Send another crew' : 'Schedule a follow-up pickup'} text="Choose a truck and a time" /><Opt first on={choice === 'close'} pick={() => setPick('close')} title="Not a valid report" text="The resident sees your reason" /></div>
          {choice === 'close' && <label className="field">Reason for the resident<span className="box"><textarea value={why} maxLength={300} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. The bins were put out after the truck passed." /></span></label>}
          {early && <p role="status">You can mark this pickup as resolved when its time slot starts ({slotText(r)}).</p>}
          {choice !== 'follow' && <SwitchLine icon={MessageCircle} title="Notify resident" text={`${first} gets an update in the app${choice === 'resolve' ? ' and can rate the service' : ''}.`} on={tell} set={setTell} />}
          <div className="foot right"><Btn kind="plain" href="/complaints">Back to reports</Btn><Btn icon={choice === 'follow' ? CalendarPlus : choice === 'close' ? X : Check} busy={busy === 'send'} disabled={early || (choice === 'close' && !why.trim())} onClick={send}>{choice === 'resolve' ? 'Mark as resolved' : choice === 'follow' ? 'Schedule follow-up' : 'Close report'}</Btn></div></>}</section>
    </div></div>
  </>
}

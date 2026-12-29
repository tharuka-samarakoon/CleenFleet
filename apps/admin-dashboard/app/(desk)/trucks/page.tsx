'use client'
import type { Truck as TruckRow } from '@cleenfleet/types'
import { CircleCheck, Plus, Settings, TriangleAlert, Truck } from 'lucide-react'
import { useState } from 'react'
import { loadCrew } from '@/lib/crew'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { day, pct, span } from '@/lib/types'
import { Btn, done, Field, FormDialog, Kpi, Loading, Menu, Nothing, Person, Search, Tag, toast, Top, wardItems } from '@/lib/ui'

const PAGE = 8, MODELS = ['Tata Compactor', 'Isuzu Compactor', 'Tipper', 'Tractor trailer']
export default function Trucks() {
  const { council, fleet, wards, canEdit, reload: refresh } = useDesk(), [q, setQ] = useState(''), [ward, setWard] = useState(''), [kind, setKind] = useState(''), [state, setState] = useState(''), [page, setPage] = useState(0), [edit, setEdit] = useState<TruckRow | 'new' | null>(null)
  const { data, error, reload } = useLive(`trucks-${fleet.length}`, () => loadCrew(fleet), ['trips'])
  if (!data) return <Loading error={error} />
  const late = (t: TruckRow) => (t.next_service ? Date.now() - new Date(`${t.next_service}T23:59`).getTime() : -1), stateOf = (t: (typeof data.trucks)[number]): [string, 'green' | 'red' | 'blue' | 'amber' | 'grey', string] => t.status === 'repair' ? ['Maintenance', 'amber', 'repair'] : late(t) > 0 ? ['Service due', 'red', 'due'] : t.route?.status === 'active' ? ['Active', 'green', 'active'] : t.route ? ['Assigned', 'grey', 'assigned'] : ['Available', 'blue', 'free']
  const all = data.trucks, list = all.filter((t) => (!q || `${t.code} ${t.plate}`.toLowerCase().includes(q.toLowerCase())) && (!ward || t.route?.ward === ward) && (!kind || t.model === kind) && (!state || stateOf(t)[2] === state)), pages = Math.max(1, Math.ceil(list.length / PAGE)), now = Math.min(page, pages - 1)
  const act = all.filter((t) => t.route?.status === 'active').length, rep = all.filter((t) => t.status === 'repair'), dueList = all.filter((t) => late(t) > 0), reset = <T,>(f: (v: T) => void) => (v: T) => { f(v); setPage(0) }
  const save = async (f: Record<string, string>) => {
    const row = { plate: f.plate.trim().toUpperCase(), model: f.model, last_service: f.last || null, next_service: f.next || null }
    await done(edit === 'new' ? db.from('trucks').insert({ ...row, council_id: council.id, code: f.code.trim().toUpperCase() }) : db.from('trucks').update({ ...row, status: f.status }).eq('id', (edit as TruckRow).id)); await reload(); refresh(); toast(edit === 'new' ? 'Truck added' : 'Truck saved', edit === 'new' ? 'It is ready to assign to a route' : undefined)
  }
  const e = edit === 'new' ? null : edit
  return <>
    <Top over="Fleet records" title="Truck management" sub={`${all.length} registered trucks · ${council.name}`}><Search label="Search truck ID or plate" value={q} set={reset(setQ)} />{canEdit && <Btn icon={Plus} onClick={() => setEdit('new')}>Add truck</Btn>}</Top>
    <div className="body">
      <div className="kpis"><Kpi label="Registered trucks" value={all.length} note={`Across ${wards.length} wards`} icon={Truck} noteTone="accent" /><Kpi label="Active today" value={act} note={`${pct(act, all.length)} of the fleet`} icon={CircleCheck} tone="green" /><Kpi label="In maintenance" value={rep.length} note={rep.map((t) => t.code).join(', ') || 'None'} icon={Settings} tone="amber" /><Kpi label="Service due" value={dueList.length} note={dueList[0] ? `${dueList[0].code} overdue ${span(late(dueList[0]))}` : 'All up to date'} icon={TriangleAlert} tone="red" noteTone={dueList.length ? 'red' : 'green'} /></div>
      <section className="card"><div className="row wrap" style={{ gap: 10 }}><Menu left label="Ward" items={wardItems(wards)} value={ward} set={reset(setWard)} /><Menu left label="Truck type" items={[{ id: '', name: 'All truck types' }, ...[...new Set(all.map((t) => t.model))].map((m) => ({ id: m, name: m || 'Not set' }))]} value={kind} set={reset(setKind)} /><Menu left label="Status" items={[['', 'Status: All'], ['active', 'Active'], ['assigned', 'Assigned'], ['free', 'Available'], ['repair', 'Maintenance'], ['due', 'Service due']].map(([id, name]) => ({ id, name }))} value={state} set={reset(setState)} /><span className="muted" style={{ marginLeft: 'auto' }}>Showing {list.length} of {all.length}</span></div>
        {list.length ? <div className="grid"><table><thead><tr>{['Truck', 'Type', 'Ward', 'Driver', 'Last service', 'Status', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{list.slice(now * PAGE, now * PAGE + PAGE).map((t) => { const [name, tone, id] = stateOf(t); return <tr key={t.id} className={id === 'due' ? 'red' : ''}><td><span className="row"><img className="thumb" src="/truck-photo.webp" alt="" /><span><b>{t.code}</b><small>{t.plate}</small></span></span></td><td className="muted">{t.model || '–'}</td><td className="muted">{t.route?.ward || '–'}</td><td><Person size="s" name={t.route?.driver} photo={t.route?.photo} /></td><td><b>{t.last_service ? day(t.last_service) : 'Not saved'}</b>{t.next_service && <small>{late(t) > 0 ? `Overdue ${span(late(t))}` : `Next: ${day(t.next_service)}`}</small>}</td><td><Tag tone={tone}>{name}</Tag></td><td>{id === 'free' && canEdit ? <Btn small href="/assignments">Assign</Btn> : <Btn small kind={id === 'due' ? '' : 'plain'} onClick={() => setEdit(t)}>{id === 'due' ? 'Update' : 'View'}</Btn>}</td></tr> })}</tbody></table></div> : <Nothing icon={Truck} title="No trucks match" />}
        <div className="row between"><span className="muted">Page {now + 1} of {pages}</span><span className="row" style={{ gap: 8 }}><Btn small kind="plain" disabled={!now} onClick={() => setPage(now - 1)}>Previous</Btn><Btn small kind="plain" disabled={now >= pages - 1} onClick={() => setPage(now + 1)}>Next</Btn></span></div></section>
    </div>
    {edit && <FormDialog title={e ? `Truck ${e.code}` : 'Add truck'} text={e ? 'Service dates and condition.' : 'Register a council vehicle for collection routes.'} ok={e ? 'Save changes' : 'Add truck'} close={() => setEdit(null)} save={save}>
      {!e && <Field label="Truck ID" name="code" placeholder="e.g. GT-118" pattern="[A-Za-z0-9\-]{3,12}" required />}<Field label="Plate number" name="plate" placeholder="e.g. WP LG-4821" defaultValue={e?.plate} required maxLength={14} /><Field label="Truck type"><select name="model" defaultValue={e?.model}>{[...new Set([...MODELS, ...(e?.model ? [e.model] : [])])].map((m) => <option key={m}>{m}</option>)}</select></Field>
      <div className="two"><Field label="Last service" name="last" type="date" defaultValue={e?.last_service ?? ''} /><Field label="Next service" name="next" type="date" defaultValue={e?.next_service ?? ''} /></div>{e && <Field label="Condition"><select name="status" defaultValue={e.status}><option value="ready">Ready to use</option><option value="repair">In maintenance</option></select></Field>}</FormDialog>}
  </>
}

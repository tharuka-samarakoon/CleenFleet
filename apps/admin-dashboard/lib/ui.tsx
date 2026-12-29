'use client'
import type { Tone } from '@cleenfleet/shared'
import { ArrowLeft, Bell, Check, ChevronDown, Eye, EyeOff, LoaderCircle, Search as Lens, TriangleAlert, User, X, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { db, usePhoto } from './db'
import { useDesk } from './desk'
import { when } from './types'

export const Tag = ({ tone = 'grey', children }: { tone?: Tone; children: ReactNode }) => <span className={`tag ${tone}`}><i />{children}</span>
export const Dot = ({ icon: I, tone, size = '' }: { icon: LucideIcon; tone?: Tone; size?: '' | 'b' | 'big' }) => <span className={`dot ${tone ?? ''} ${size}`}><I /></span>
export const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).filter((c) => /\p{L}/u.test(c ?? '')).slice(0, 2).join('').toUpperCase()
export function Face({ name, photo, size = '' }: { name?: string | null; photo?: string | null; size?: '' | 's' | 'l' }) {
  const url = usePhoto(photo)
  return !name ? <span className={`face none ${size}`}><User /></span> : url ? <img className={`face ${size}`} src={url} alt="" /> : <span className={`face ${size}`} aria-hidden>{initials(name)}</span>
}
export const Person = ({ name, sub, photo, size }: { name?: string | null; sub?: string | null; photo?: string | null; size?: '' | 's' }) => <span className="row"><Face name={name} photo={photo} size={size} /><span>{name ? <b>{name}</b> : <span className="muted">No driver</span>}{sub && <small>{sub}</small>}</span></span>
export function Kpi({ label, value, note, tone, icon, noteTone }: { label: string; value: ReactNode; note?: string; tone?: Tone; icon: LucideIcon; noteTone?: Tone | 'accent' }) {
  return <div className="card kpi"><div className="row between"><span>{label}</span><Dot icon={icon} tone={tone} /></div><span className="num">{value}</span><small className={`t-${noteTone ?? (tone && tone !== 'grey' ? tone : 'accent')}`}>{note ?? '\u00a0'}</small></div>
}
export const Loading = ({ error }: { error?: string }) => <div className="empty">{error ? <><b>Could not load this page</b>{error}</> : <LoaderCircle className="spin big" aria-label="Loading" />}</div>
export const Nothing = ({ icon: I, title, text }: { icon: LucideIcon; title: string; text?: string }) => <div className="empty"><Dot icon={I} size="big" /><b>{title}</b>{text}</div>
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { icon?: LucideIcon; after?: LucideIcon; busy?: boolean; kind?: '' | 'plain' | 'line' | 'redbtn'; small?: boolean; href?: string }
export function Btn({ icon: I, after: A, busy, kind = '', small, href, children, className = '', ...p }: BtnProps) {
  const cls = `btn ${kind} ${small ? 's' : ''} ${className}`, body = <>{busy ? <LoaderCircle className="spin" /> : I && <I />}{children}{A && <A />}</>
  return href ? href.startsWith('tel:') ? <a className={cls} href={href}>{body}</a> : <Link className={cls} href={href}>{body}</Link> : <button type="button" {...p} disabled={p.disabled || busy} className={cls}>{body}</button>
}

/** Page header with the bell every page has. */
export function Top({ over, title, sub, children, back }: { over: string; title: string; sub?: string; children?: ReactNode; back?: string }) {
  return <header className="top">{back && <Link className="icon" href={back} aria-label="Back"><ArrowLeft /></Link>}<div className="grow"><span className="eyebrow">CleenFleet · {over}</span><h1>{title}</h1>{sub && <p>{sub}</p>}</div><BellMenu />{children}</header>
}
const NEWS: Record<string, [string, string]> = { complaint: ['New resident report', '/complaints'], handover: ['Handover requested', '/alerts'], incident: ['Problem on a route', '/alerts'], password: ['Password request', '/alerts'], sighting: ['A resident saw the truck', '/fleet'] }
function BellMenu() {
  const { notices, reload } = useDesk(), { open, set, ref } = usePop(), fresh = notices.filter((n) => !n.read_at)
  const flip = async () => { set(!open); const ids = fresh.filter((n) => n.kind !== 'password').map((n) => n.id); if (!open && ids.length) { await db.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids); setTimeout(reload, 1500) } }
  return <div className="menu" ref={ref}><button className="icon" style={{ display: 'grid', padding: 0, minHeight: 44, borderRadius: 12 }} aria-label={`Notifications, ${fresh.length} new`} aria-expanded={open} onClick={flip}><Bell style={{ width: 18, height: 18, color: 'var(--ink)' }} />{fresh.length > 0 && <span className="on" />}</button>
    {open && <div className="pop news">{notices.length ? notices.slice(0, 8).map((n) => { const [name, href] = NEWS[n.kind] ?? ['Update', '/alerts'], d = n.data; return <Link key={n.id} href={n.kind === 'complaint' && d.complaint_id ? `/complaints/${d.complaint_id}` : href} onClick={() => set(false)}><span className="grow"><b>{d.again ? 'Resident says it is not fixed' : name}</b><small>{[d.code ?? d.route ?? d.driver, when(n.created_at)].filter(Boolean).join(' · ')}</small></span>{!n.read_at && <Tag tone="red">New</Tag>}</Link> }) : <div className="empty" style={{ padding: 20 }}>Nothing new</div>}</div>}</div>
}
function usePop() {
  const [open, set] = useState(false), ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) set(false) }, esc = (e: KeyboardEvent) => e.key === 'Escape' && set(false)
    addEventListener('mousedown', out); addEventListener('keydown', esc); return () => { removeEventListener('mousedown', out); removeEventListener('keydown', esc) }
  }, [open])
  return { open, set, ref }
}
export interface Item<T extends string> { id: T; name: string; off?: boolean }
export function Menu<T extends string>({ label, items, value, set, icon: I, left, wide }: { label: string; items: Item<T>[]; value: T; set: (v: T) => void; icon?: LucideIcon; left?: boolean; wide?: { icon: LucideIcon; sub?: string } }) {
  const { open, set: show, ref } = usePop(), name = items.find((i) => i.id === value)?.name ?? '–'
  return <div className={`menu ${wide ? 'wide' : ''}`} ref={ref}><button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${name}`} onClick={() => show(!open)}>{I && <I />}{wide ? <><Dot icon={wide.icon} /><span className="grow"><b>{name}</b>{wide.sub && <small>{wide.sub}</small>}</span></> : name}<ChevronDown /></button>
    {open && <div className={`pop ${left ? 'left' : ''}`} role="listbox" aria-label={label}>{items.map((i) => <button key={i.id} type="button" role="option" aria-selected={i.id === value} disabled={i.off} onClick={() => { set(i.id); show(false) }}>{i.name}{i.id === value && <Check />}</button>)}</div>}</div>
}
export const wardItems = (wards: string[]): Item<string>[] => [{ id: '', name: 'All wards' }, ...wards.map((w) => ({ id: w, name: w }))]
export const wasteItems: Item<string>[] = [{ id: '', name: 'All waste types' }, { id: 'wet', name: 'Wet & Organic' }, { id: 'recycle', name: 'Recyclables' }, { id: 'general', name: 'General waste' }]
export const Search = ({ label, value, set }: { label: string; value: string; set: (v: string) => void }) => <label className="find"><Lens /><input aria-label={label} placeholder={label} value={value} onChange={(e) => set(e.target.value)} /></label>
export function Seg<T extends string>({ items, value, set, label, tabs }: { items: [T, string, number?][]; value: T; set: (v: T) => void; label: string; tabs?: boolean }) {
  return <div className={`seg ${tabs ? 'tabs' : ''}`} role="group" aria-label={label}>{items.map(([id, name, n]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => set(id)}>{name}{n != null && <span className={`tag ${id === value ? 'green' : 'grey'}`} style={{ padding: '1px 7px', fontSize: 11 }}>{n}</span>}</button>)}</div>
}
export const Switch = ({ on, set, label, disabled }: { on: boolean; set: (v: boolean) => void; label: string; disabled?: boolean }) => <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => set(!on)}><i /></button>
export const SwitchLine = ({ icon: I, title, text, dot, ...p }: { icon: LucideIcon; title: string; text: string; dot?: boolean; on: boolean; set: (v: boolean) => void; disabled?: boolean }) => <div className="line">{dot ? <Dot icon={I} /> : <I />}<span className="grow"><b>{title}</b><small>{text}</small></span><Switch {...p} label={title} /></div>
export const Fact = ({ icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) => <div><Dot icon={icon} /><span><small>{label}</small><b>{children}</b></span></div>
/** One choice of a radio list. */
export const Opt = ({ on, pick, icon: I, face, title, text, tag, first, disabled }: { on: boolean; pick: () => void; icon?: LucideIcon; face?: ReactNode; title: string; text?: string; tag?: [string, Tone]; first?: boolean; disabled?: boolean }) => <button type="button" role="radio" aria-checked={on} disabled={disabled} className={`opt ${first ? 'first' : ''}`} onClick={pick}>{I && <Dot icon={I} size="b" />}{face}<span className="grow"><b>{title}</b>{text && <small>{text}</small>}</span>{tag && <Tag tone={tag[1]}>{tag[0]}</Tag>}</button>
export interface Step { title: string; text?: string; state?: 'done' | 'now' | 'bad' }
export const Steps = ({ items }: { items: Step[] }) => <ul className="steps">{items.map((s) => <li key={s.title} className={s.state}><i>{s.state === 'done' ? <Check /> : s.state === 'bad' ? <X /> : null}</i><span><b>{s.title}</b>{s.text && <small>{s.text}</small>}</span></li>)}</ul>
export function Photo({ path, alt, fallback }: { path?: string | null; alt: string; fallback: string }) { const url = usePhoto(path); return path ? url ? <a href={url} target="_blank" rel="noreferrer"><img className="pic" src={url} alt={alt} /></a> : <div className="pic" /> : <img className="pic" src={fallback} alt="" /> }

/** An input with an icon, as in the design. */
export function Field({ label, icon: I, children, secret, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; icon?: LucideIcon; secret?: boolean; children?: ReactNode }) {
  const [show, set] = useState(false)
  return <label className="field">{label}<span className="box">{I && <I />}{children ?? <input {...p} type={secret ? (show ? 'text' : 'password') : p.type} />}{secret && <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => set(!show)}>{show ? <EyeOff /> : <Eye />}</button>}</span></label>
}
export function Dialog({ close, kind = 'modal', children }: { close: () => void; kind?: 'modal' | 'drawer'; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} className={kind} onCancel={(e) => { e.preventDefault(); close() }} onMouseDown={(e) => e.target === ref.current && close()}><div>{children}</div></dialog>
}
/** A small form over the page. The parent mounts it only while it is open. */
export function FormDialog({ title, text, ok, close, save, children, danger }: { title: string; text?: string; ok: string; close: () => void; save: (f: Record<string, string>) => Promise<unknown>; children?: ReactNode; danger?: boolean }) {
  const [busy, act] = useAct()
  return <Dialog close={close}><form onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; act('save', async () => { await save(f); close() }) }}><div><h3>{title}</h3>{text && <p className="muted" style={{ marginTop: 4 }}>{text}</p>}</div>{children}<div className="foot right" style={{ paddingTop: 4 }}><Btn kind="plain" onClick={close}>Cancel</Btn><Btn type="submit" kind={danger ? 'redbtn' : ''} busy={busy === 'save'}>{ok}</Btn></div></form></Dialog>
}

interface Msg { text: string; sub?: string; tone?: 'bad' | 'warn' }
let show: (t: Msg | null) => void = () => {}
export const toast = (text: string, sub?: string, tone?: Msg['tone']) => show({ text, sub, tone })
export function Toasts() {
  const [m, set] = useState<Msg | null>(null), ref = useRef<HTMLDivElement>(null)
  useEffect(() => { show = set; return () => { show = () => {} } }, [])
  // A popover sits above open dialogs.
  useEffect(() => { const el = ref.current; if (!m || !el) return; try { el.hidePopover(); } catch { /* not open yet */ } el.showPopover(); const k = setTimeout(() => set(null), m.tone === 'bad' ? 6000 : 3500); return () => clearTimeout(k) }, [m])
  return <div className="toast-at" popover="manual" ref={ref}>{m && <div className={`toast ${m.tone ?? ''}`} role={m.tone === 'bad' ? 'alert' : 'status'}><Dot icon={m.tone ? TriangleAlert : Check} /><span><b>{m.text}</b>{m.sub && <small>{m.sub}</small>}</span></div>}</div>
}
const plain = (m: string) => /duplicate key/i.test(m) ? (/driver/i.test(m) ? 'That driver already has a route.' : /truck_id/i.test(m) ? 'That truck already has a route.' : 'That code is already used.') : /fetch|network/i.test(m) ? 'No connection. Try again.' : /row-level security|permission denied/i.test(m) ? 'Your account cannot change this.' : m
export function useAct(): [string, (key: string, fn: () => Promise<unknown>) => Promise<void>] {
  const [busy, set] = useState('')
  return [busy, async (key, fn) => { set(key); try { await fn() } catch (e) { toast(plain((e as Error).message), undefined, 'bad') } finally { set('') } }]
}
/** For changes that return no rows. */
export async function done(p: PromiseLike<{ error: { message: string } | null }>) { const { error } = await p; if (error) throw new Error(error.message) }

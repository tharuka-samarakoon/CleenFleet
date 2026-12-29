import type { PickupStatus } from '@cleenfleet/types'
import type { SupabaseClient } from '@supabase/supabase-js'
import { isOffline, must, type Store } from './data'

export interface QueuedStop { trip: string; stop: string; status: PickupStatus | null; at: string }
const KEY = 'cf.queue'

/** Stops marked without signal wait here, in order, and are sent when the connection returns. */
export class StopQueue {
  items: QueuedStop[] = []
  onChange = () => {}
  private busy = false
  constructor(private db: SupabaseClient, private store: Store) {}
  async load() { this.items = JSON.parse((await this.store.getItem(KEY)) || '[]'); this.onChange() }
  async add(q: QueuedStop) { this.items = [...this.items.filter((x) => x.trip !== q.trip || x.stop !== q.stop), q]; await this.keep(); return this.flush() }
  private async keep() { await this.store.setItem(KEY, JSON.stringify(this.items)); this.onChange() }
  /** Returns a message when the server refused a stop; that stop is dropped so it cannot block the rest. */
  async flush(): Promise<string | null> {
    if (this.busy) return null
    this.busy = true
    let refused: string | null = null
    try {
      while (this.items.length) {
        const q = this.items[0]
        try { await must(this.db.rpc('log_pickup', { p_trip: q.trip, p_stop: q.stop, p_status: q.status, p_at: q.at })) }
        catch (e) { if (isOffline(e)) break; refused = (e as Error).message }
        this.items = this.items.filter((x) => x !== q); await this.keep()
      }
    } finally { this.busy = false }
    return refused
  }
}

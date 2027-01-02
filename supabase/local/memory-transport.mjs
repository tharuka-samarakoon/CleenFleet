// Run the same Supabase request and realtime handlers without opening TCP ports.
import { EventEmitter } from 'node:events'

export function memoryTransport(request, connect) {
  async function fetch(input, init) {
    const req = new Request(input, init), u = new URL(req.url)
    const body = Buffer.from(await req.arrayBuffer()), headers = new Headers()
    let response
    await request({
      url: u.pathname + u.search, method: req.method, headers: Object.fromEntries(req.headers),
      async *[Symbol.asyncIterator]() { if (body.length) yield body }
    }, {
      statusCode: 200,
      setHeader(key, value) { headers.set(key, value) },
      end(data) { response = new Response(data, { status: this.statusCode, headers }) }
    })
    return response
  }

  class Socket {
    readyState = 0
    peer = new EventEmitter()
    constructor(url) {
      const peer = this.peer
      peer.send = data => queueMicrotask(() => this.onmessage?.({ data }))
      peer.terminate = () => this.close()
      queueMicrotask(() => {
        if (this.readyState !== 0) return
        this.readyState = peer.readyState = 1
        connect(peer, { url })
        this.onopen?.({})
      })
    }
    send(data) { queueMicrotask(() => this.peer.emit('message', data)) }
    close() {
      if (this.readyState === 3) return
      this.readyState = this.peer.readyState = 3
      this.peer.emit('close')
      this.onclose?.({ code: 1000, wasClean: true, reason: '' })
    }
  }
  return { fetch, transport: Socket }
}

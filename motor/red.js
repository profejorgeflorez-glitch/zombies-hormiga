// MULTIJUGADOR: celular a celular (WebRTC). El anfitrión lleva la partida; los demás envían golpes y reciben el estado.
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIJO = 'zhormiga-v1-', MAX = 6
const limpio = n => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Jugador'

export class Red {
  constructor(avisos) { this.on = avisos; this.jugadores = []; this.con = new Map(); this.yo = 'local'; this.rol = null
    setInterval(() => this.latido(), 2000); addEventListener('pagehide', () => this.salir()) }
  // Detecta a quien se fue sin despedirse (pantalla apagada, sin señal)
  latido() {
    const ya = Date.now()
    if (this.rol === 'anfitrion') { this.enviar({ t: 'hola' }); for (const c of this.con.values()) if (ya - c.visto > 20000) c.fuera() }
    if (this.rol === 'invitado' && this.anfitrion?.visto) { this.alAnfitrion({ t: 'hola' }); if (ya - this.anfitrion.visto > 8000) this.cae() }
  }
  opciones() { // ?senal=9000 usa un servidor de prueba en este mismo equipo
    const p = Number(new URLSearchParams(location.search).get('senal'))
    return p && ['localhost', '127.0.0.1'].includes(location.hostname) ? { host: location.hostname, port: p, path: '/', secure: false } : {}
  }
  abrir(id) {
    return new Promise((ok, mal) => {
      if (!window.Peer) return mal(new Error('sin-red'))
      const p = id ? new window.Peer(id, this.opciones()) : new window.Peer(this.opciones())
      const t = setTimeout(() => { p.destroy(); mal(new Error('tiempo')) }, 15000)
      p.on('open', () => { clearTimeout(t); ok(p) })
      p.on('error', e => { clearTimeout(t); mal(e); this.alFallar?.(e) })
      p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => !p.destroyed && p.disconnected && p.reconnect(), 1500) })
    })
  }
  async crear(nombre) {
    for (let i = 0; ; i++) {
      const v = crypto.getRandomValues(new Uint8Array(5)); this.codigo = [...v].map(x => ABC[x % ABC.length]).join('')
      try { this.peer = await this.abrir(PREFIJO + this.codigo); break } catch (e) { if (e.type !== 'unavailable-id' || i > 3) throw e }
    }
    this.rol = 'anfitrion'; this.yo = 'j0'; this.sig = 1
    this.jugadores = [{ id: 'j0', nombre: limpio(nombre), listo: true }]
    this.peer.on('connection', c => this.recibir(c))
    return this.codigo
  }
  recibir(c) {
    c.on('open', () => {
      if (this.jugadores.length >= MAX) { c.send({ t: 'lleno' }); return setTimeout(() => c.close(), 500) }
      const id = 'j' + this.sig++
      this.con.set(id, c); this.jugadores.push({ id, nombre: limpio(c.metadata?.nombre), listo: false })
      c.send({ t: 'tu', id }); this.repartir()
      c.visto = Date.now()
      c.on('data', m => {
        c.visto = Date.now()
        if (!m || typeof m !== 'object') return
        if (m.t === 'golpe' && Number.isInteger(m.id)) this.on.golpe?.(id, m.id)
        if (m.t === 'listo') { const j = this.jugadores.find(x => x.id === id); if (j) j.listo = true; this.repartir() }
      })
      const fuera = () => { if (this.con.delete(id)) { this.jugadores = this.jugadores.filter(j => j.id !== id); this.repartir(); c.close() } }; c.fuera = fuera
      c.on('close', fuera); c.on('error', fuera)
      c.peerConnection?.addEventListener('connectionstatechange', () => ['failed', 'closed'].includes(c.peerConnection.connectionState) && fuera())
    })
  }
  repartir() { this.enviar({ t: 'sala', jugadores: this.jugadores, extra: this.extra }); this.on.sala?.(this.jugadores, this.extra) }
  enviar(m) { for (const c of this.con.values()) if (c.open) c.send(m) }

  async unir(codigo, nombre) {
    this.peer = await this.abrir()
    this.codigo = codigo; this.rol = 'invitado'
    const c = this.peer.connect(PREFIJO + codigo, { reliable: true, metadata: { nombre: limpio(nombre) } })
    this.anfitrion = c
    await new Promise((ok, mal) => {
      const t = setTimeout(() => mal(new Error('tiempo')), 15000)
      this.alFallar = e => { clearTimeout(t); mal(e) }
      c.on('data', m => {
        c.visto = Date.now()
        if (!m || typeof m !== 'object') return
        if (m.t === 'tu') { this.yo = m.id; clearTimeout(t); ok() }
        else if (m.t === 'lleno') { clearTimeout(t); mal(new Error('lleno')) }
        else if (m.t === 'sala') { this.jugadores = m.jugadores; this.extra = m.extra; this.on.sala?.(m.jugadores, m.extra) }
        else this.on.mensaje?.(m)
      })
    }).catch(e => { this.salir(); throw e })
    this.alFallar = null
    const cae = () => { if (this.rol) { this.salir(); this.on.caida?.() } }; this.cae = cae
    c.on('close', cae); c.on('error', cae)
    c.peerConnection?.addEventListener('connectionstatechange', () => c.peerConnection.connectionState === 'failed' && cae())
  }
  alAnfitrion(m) { if (this.anfitrion?.open) this.anfitrion.send(m) }
  salir() { this.rol = null; this.con.clear(); this.jugadores = []; this.yo = 'local'; try { this.peer?.destroy() } catch {} ; this.peer = this.anfitrion = null }
}

// REGLAS: la partida completa, sin gráficos ni red. Corre en el celular del anfitrión.
export const CUERPO = { cerca: 1.35, combo: 1600, bonoEquipo: 1.5 }
const TAU = Math.PI * 2

export function arma(cfg, muertes) {
  const a = cfg.arma, nivel = Math.floor(muertes / a.muertesPorNivel), n = a.niveles.length
  const b = a.niveles[Math.min(nivel, n - 1)], extra = Math.max(0, nivel - n + 1)
  return { ...b, nivel: nivel + 1, dano: b.dano * (1 + extra * a.extraPorNivel), extra,
    progreso: muertes % a.muertesPorNivel, falta: a.muertesPorNivel - muertes % a.muertesPorNivel }
}

export class Partida {
  constructor(cfg, idDificultad, jugadores = 1, azar = Math.random) {
    this.cfg = cfg
    this.dif = cfg.dificultades.find(d => d.id === idDificultad) || cfg.dificultades[0]
    this.azar = azar
    this.jugadores = jugadores
    this.t = 0; this.sig = 1; this.espera = 1.2
    this.fondo = 0; this.muertes = 0; this.vida = cfg.vida.max
    this.zombies = []; this.jefe = null; this.fin = null; this.etapa = 0
    this.porTipo = {}; this.porJugador = {}
    this.eventos = [{ e: 'etapa', n: 0 }]
  }
  get escalaEquipo() { return 1 + .6 * (this.jugadores - 1) }
  tipo(id) { return id === 'esbirro' ? this.cfg.jefe.esbirro : this.cfg.enemigos[id] }
  sacarEventos() { const e = this.eventos; this.eventos = []; return e }

  crear(tipo, x, z) {
    const d = this.tipo(tipo), f = tipo === 'esbirro' ? 2.4 : this.cfg.etapas[this.etapa].fuerza
    if (x === undefined) {
      const arco = this.dif.arco * Math.PI / 180, a = (this.azar() - .5) * arco, r = 6 + this.azar() * 2
      x = Math.sin(a) * r; z = -Math.cos(a) * r
    }
    const vida = Math.max(1, Math.round(d.vida * f * this.dif.fuerza * (1 + .25 * (this.jugadores - 1))))
    this.zombies.push({ id: this.sig++, tipo, x, z, vida, max: vida, muerde: 0, golpe: null })
  }

  // objetivo = dónde está parado el jugador (en equipo, el centro común)
  avanzar(dt, objetivo = { x: 0, z: 0 }) {
    if (this.fin) return
    dt = Math.min(dt, .1); this.t += dt
    const { cfg, dif } = this
    if (!this.jefe && (this.espera -= dt) <= 0) {
      const tope = Math.min(14, dif.max + 2 * (this.jugadores - 1))
      if (this.zombies.length < tope) {
        const l = cfg.etapas[this.etapa].enemigos
        this.crear(l[Math.floor(this.azar() * l.length)])
      }
      this.espera = dif.cada / (1 + .45 * (this.jugadores - 1)) * (.7 + this.azar() * .6)
    }
    for (const z of this.zombies) {
      const d = this.tipo(z.tipo), dx = objetivo.x - z.x, dz = objetivo.z - z.z, r = Math.hypot(dx, dz) || .001
      if (r > CUERPO.cerca) {
        const v = d.vel * dif.vel * dt
        z.x += dx / r * v; z.z += dz / r * v; z.muerde = Math.min(z.muerde, .9)
      } else if ((z.muerde += dt) > 1.5) { z.muerde = 0; this.herir(d.dano * dif.dano, z.id) }
    }
    if (this.jefe) this.avanzarJefe(dt)
  }

  avanzarJefe(dt) {
    const j = this.jefe, c = this.cfg.jefe
    j.t += dt
    if (j.entrada > 0) { j.entrada -= dt; j.z += (-6 - j.z) * Math.min(1, dt); return }
    if (j.cobro > 0) { // hay que hacerle `falta` de daño antes de que termine
      j.cobro -= dt
      j.x += (0 - j.x) * dt; j.z += (-4.2 - j.z) * dt
      if (j.falta <= 0) { j.cobro = 0; j.sigCobro = 11; this.eventos.push({ e: 'frenado' }) }
      else if (j.cobro <= 0) { j.cobro = 0; j.sigCobro = 11; this.herir(22 * this.dif.dano, 0) }
      return
    }
    const a = Math.sin(j.t * .45) * .75
    j.x += (Math.sin(a) * 6 - j.x) * dt * 1.5; j.z += (-Math.cos(a) * 6 - j.z) * dt * 1.5
    if ((j.sigCobro -= dt) <= 0) {
      j.cobro = 6; j.falta = j.umbral = this.jefe.max * .11
      this.eventos.push({ e: 'cobro' })
    }
    if ((j.sigCuota -= dt) <= 0) {
      j.sigCuota = 3.6 / this.dif.vel
      if (this.zombies.length < 7) for (const s of [-1, 1]) this.crear('esbirro', j.x + s * .9, j.z + .5)
    }
    if ((j.sigInteres -= dt) <= 0) {
      j.sigInteres = 7
      if (j.vida < j.max) { j.vida = Math.min(j.max, j.vida + j.max * .015); this.eventos.push({ e: 'interes' }) }
    }
  }

  herir(n, id) {
    if (this.fin) return
    this.vida = Math.max(0, this.vida - n)
    this.eventos.push({ e: 'mordida', id })
    if (this.vida <= 0) { this.fin = 'pierde'; this.eventos.push({ e: 'fin', gana: false }) }
  }

  // quien = id del jugador; id 0 = jefe
  golpear(quien, id) {
    if (this.fin) return
    const w = arma(this.cfg, this.muertes)
    const b = id === 0 ? this.jefe : this.zombies.find(z => z.id === id)
    if (!b || (id === 0 && b.entrada > 0)) return
    const equipo = b.golpe && b.golpe.quien !== quien && (this.t - b.golpe.t) * 1000 < CUERPO.combo
    b.golpe = { quien, t: this.t }
    const dano = w.dano * (equipo ? CUERPO.bonoEquipo : 1)
    if (id === 0) {
      b.vida -= dano; if (b.cobro > 0) b.falta -= dano
      if (b.vida <= 0) {
        b.vida = 0; this.zombies = []; this.fin = 'gana'
        this.eventos.push({ e: 'jefeMuere' }, { e: 'fin', gana: true })
      }
      return
    }
    this.danar(b, dano, quien, equipo)
    if (w.radio) for (const o of [...this.zombies]) {
      if (o !== b && Math.hypot(o.x - b.x, o.z - b.z) < w.radio) this.danar(o, dano * .5, quien, false)
    }
  }

  danar(z, dano, quien, equipo) {
    z.vida -= dano
    if (z.vida > 0 || !this.zombies.includes(z)) return
    this.zombies.splice(this.zombies.indexOf(z), 1)
    const valor = Math.round(this.tipo(z.tipo).valor * (equipo ? CUERPO.bonoEquipo : 1))
    const antes = arma(this.cfg, this.muertes).nivel
    this.muertes++
    this.porTipo[z.tipo] = (this.porTipo[z.tipo] || 0) + 1
    this.porJugador[quien] = (this.porJugador[quien] || 0) + 1
    this.fondo = Math.min(this.dif.meta, this.fondo + valor)
    this.eventos.push({ e: 'muere', id: z.id, x: z.x, z: z.z, tipo: z.tipo, valor, equipo: !!equipo })
    const w = arma(this.cfg, this.muertes)
    if (w.nivel > antes) this.eventos.push({ e: 'arma', nivel: w.nivel })
    if (this.jefe) return
    const p = this.fondo / this.dif.meta, et = this.cfg.etapas
    if (p >= 1) return this.traerJefe()
    let n = 0; et.forEach((x, i) => { if (p >= x.desde) n = i })
    if (n > this.etapa) { this.etapa = n; this.eventos.push({ e: 'etapa', n }) }
  }

  traerJefe() {
    const vida = Math.round(this.dif.jefe * this.escalaEquipo)
    this.zombies = []
    this.vida = Math.min(this.cfg.vida.max, this.vida + 25)
    this.jefe = { x: 0, z: -9, vida, max: vida, t: 0, entrada: 3, cobro: 0, falta: 0, umbral: 1, sigCobro: 9, sigCuota: 3, sigInteres: 7, golpe: null }
    this.eventos.push({ e: 'jefe' })
  }

  // Estado compacto que viaja a los demás celulares
  foto() {
    const r = n => Math.round(n * 100) / 100, j = this.jefe
    return {
      d: this.dif.id, n: this.jugadores, f: this.fondo, m: this.muertes, v: r(this.vida), et: this.etapa, fin: this.fin, s: this.sig,
      z: this.zombies.map(z => [z.id, z.tipo, r(z.x), r(z.z), r(z.vida), z.max]),
      j: j && [r(j.x), r(j.z), r(j.vida), j.max, r(j.entrada), r(j.cobro), r(j.falta), j.umbral],
      pt: this.porTipo, pj: this.porJugador
    }
  }
  cargar(f) {
    this.dif = this.cfg.dificultades.find(d => d.id === f.d) || this.dif
    Object.assign(this, { jugadores: f.n, fondo: f.f, muertes: f.m, vida: f.v, etapa: f.et, fin: f.fin, sig: f.s, porTipo: f.pt, porJugador: f.pj })
    this.zombies = f.z.filter(a => this.tipo(a[1])).map(([id, tipo, x, z, vida, max]) => ({ id, tipo, x, z, vida, max, muerde: 0, golpe: null }))
    this.jefe = f.j && { t: 0, sigCobro: 9, sigCuota: 3, sigInteres: 7, golpe: null, ...this.jefe,
      x: f.j[0], z: f.j[1], vida: f.j[2], max: f.j[3], entrada: f.j[4], cobro: f.j[5], falta: f.j[6], umbral: f.j[7] }
    return this
  }
}

// JUEGO: une reglas, gráficos, realidad aumentada, red y pantallas.
import * as T from '../vendor/three.module.min.js'
import { Partida, arma } from './reglas.js'
import { crearMonstruo, crearEtiqueta, crearEscenario } from './monstruos.js'
import { Mirada } from './ar.js'
import { Red } from './red.js'
import { sonido, vibrar } from './sonido.js'

const $ = id => document.getElementById(id)
const url = new URLSearchParams(location.search)
const pedido = /^[a-z0-9-]{1,40}$/.test(url.get('juego') || '') ? url.get('juego') : 'gastos-hormiga'
const cfg = (await import(`../juegos/${pedido}.js`).catch(() => import('../juegos/gastos-hormiga.js'))).default
const dinero = n => cfg.meta.simbolo + Math.round(n).toLocaleString(cfg.meta.regional) + (cfg.meta.sufijo || '')
const guarda = { leer(k, d) { try { return localStorage.getItem('zh-' + k) ?? d } catch { return d } }, poner(k, v) { try { localStorage.setItem('zh-' + k, v) } catch {} } }
const enMarco = window !== window.top // vista previa incrustada: sin cámara ni red

// ---------- Escena ----------
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.xr.enabled = true; $('lienzo').append(renderer.domElement)
const escena = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, .05, 60)
escena.add(camera, new T.HemisphereLight('#fff6df', '#6f7f63', 2.1))
const sol = new T.DirectionalLight('#fff', 2.2); sol.position.set(2, 5, 3); escena.add(sol)
const mundo = new T.Group(); escena.add(mundo)
const calle = crearEscenario(); calle.visible = false; mundo.add(calle)
const cielo = new T.Color('#f2b56b')
const mirada = new Mirada(renderer, camera, $('camara'), $('app'))
const hayXR = await Mirada.hayXR()

function medir() {
  if (renderer.xr.isPresenting) return
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight
  camera.fov = camera.aspect < 1 ? 62 : 50; camera.updateProjectionMatrix(); billete()
}
addEventListener('resize', medir)

// Fondo del inicio: rosetas grabadas como las de un billete
function billete() {
  const c = $('billete'), e = Math.min(devicePixelRatio, 2), w = c.width = innerWidth * e, h = c.height = innerHeight * e, x = c.getContext('2d')
  x.fillStyle = '#dfe9cb'; x.fillRect(0, 0, w, h); x.lineWidth = e * .8
  const rosa = (cx, cy, r, n, k, col) => {
    x.strokeStyle = col
    for (let j = 0; j < 14; j++) {
      x.beginPath()
      for (let i = 0; i <= 360; i++) { const a = i / 180 * Math.PI, q = r * (.45 + j * .045 + .13 * Math.sin(n * a + j * k)); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q) }
      x.stroke()
    }
  }
  rosa(w / 2, h * .44, Math.max(w * .62, h * .3), 12, .5, '#7fae7f'); rosa(w * .02, h * .1, w * .3, 8, .4, '#d9a58a'); rosa(w, h * .3, w * .28, 9, .6, '#a9c48f')
}

// ---------- Alcancía lanzamonedas ----------
const pistola = new T.Group(); camera.add(pistola); pistola.position.set(0, -.25, -.62); pistola.scale.setScalar(.16)
const cochino = new T.MeshToonMaterial({ color: '#ff9db4' }), detalle = new T.MeshToonMaterial({ color: '#ffd75e' })
{
  const b = new T.SphereGeometry(1, 20, 16), p = (g, m, a, s, r) => { const o = new T.Mesh(g, m); o.position.set(...a); o.scale.set(...s); if (r) o.rotation.set(...r); pistola.add(o); return o }
  p(b, cochino, [0, 0, 0], [.52, .46, .62]); p(new T.CylinderGeometry(.2, .24, .35, 16), detalle, [0, .06, -.66], [1, 1, 1], [Math.PI / 2, 0, 0])
  p(new T.CylinderGeometry(.13, .13, .02, 16), new T.MeshBasicMaterial({ color: '#2a120f' }), [0, .06, -.845], [1, 1, 1], [Math.PI / 2, 0, 0])
  for (const s of [-1, 1]) p(new T.ConeGeometry(.15, .28, 4), cochino, [s * .28, .42, -.25], [1, 1, .5], [-.2, 0, s * -.4])
  p(new T.BoxGeometry(.06, .03, .34), new T.MeshBasicMaterial({ color: '#5e1f2d' }), [0, .452, .08], [1, 1, 1])
  p(new T.TorusGeometry(.1, .03, 8, 16), cochino, [0, .1, .64], [1, 1, 1])
}
const alas = [-1, 1].map(s => { const o = new T.Mesh(new T.CylinderGeometry(.1, .12, .7, 12), detalle); o.rotation.x = Math.PI / 2; o.position.set(s * .5, .05, -.3); pistola.add(o); return o })
let retroceso = 0

// ---------- Monedas: proyectiles y premio ----------
const MAXM = 150, monedas = new T.InstancedMesh(new T.CylinderGeometry(1, 1, .28, 12), new T.MeshToonMaterial({ color: '#fff' }), MAXM)
monedas.frustumCulled = false; monedas.count = MAXM; escena.add(monedas)
const part = Array.from({ length: MAXM }, () => ({ v: 0 })); let sigP = 0
const aux = new T.Object3D(), V = new T.Vector3(), W = new T.Vector3(), tinte = new T.Color()
function moneda(p, vel, r, vida, color, meta) {
  const i = sigP++ % MAXM; part[i] = { p: p.clone(), vel, r, v: vida, meta, g: Math.random() * 6 }; monedas.setColorAt(i, tinte.set(color)); monedas.instanceColor.needsUpdate = true
}
function reventar(p, n, color, fuerza = 2.4, r = .035) {
  for (let i = 0; i < n; i++) moneda(p, new T.Vector3((Math.random() - .5) * fuerza, Math.random() * fuerza, (Math.random() - .5) * fuerza), r * (.7 + Math.random() * .7), .5 + Math.random() * .4, color)
}
function moverMonedas(dt) {
  part.forEach((o, i) => {
    if (o.v > 0) {
      o.v -= dt; o.g += dt * 14
      if (o.meta) o.p.lerp(o.meta, Math.min(1, dt * 26)); else { o.vel.y -= 7 * dt; o.p.addScaledVector(o.vel, dt) }
      aux.position.copy(o.p); aux.rotation.set(o.g, o.g * .7, 0); aux.scale.setScalar(o.r * Math.min(1, Math.max(0, o.v * 6)))
    } else aux.scale.setScalar(0)
    aux.updateMatrix(); monedas.setMatrixAt(i, aux.matrix)
  })
  monedas.instanceMatrix.needsUpdate = true
}

// ---------- Estado ----------
const J = { pantalla: 'inicio', p: null, dif: cfg.dificultades[0].id, vis: new Map(), muriendo: [], pausa: false, entro: false, pid: 0, reloj: 0 }
const red = new Red({
  golpe: (quien, id) => J.p && J.p.golpear(quien, id),
  sala: (jug, extra) => {
    pintarSala()
    if (red.rol === 'anfitrion') { if (J.p) J.p.jugadores = jug.length; return }
    if (extra?.jugando && extra.pid !== J.pid) { J.pid = extra.pid; empezar(extra.dif) }
  },
  mensaje: m => {
    if (!J.p || red.rol !== 'invitado') return
    if (m.t === 'foto') J.p.cargar(m.f)
    if (m.t === 'ev' && Array.isArray(m.ev)) m.ev.forEach(evento)
  },
  caida: () => {
    if (J.pantalla === 'hud' || J.pantalla === 'menu') { J.p.jugadores = 1; aviso('El anfitrión se fue', 'Sigues tú con la partida'); J.pid = 0 }
    else { ver('inicio'); $('nota').textContent = 'Se cerró la sala.' }
  }
})
const manda = () => red.rol !== 'invitado' // este celular lleva la partida

function ver(n) {
  J.pantalla = n; const hudAtras = n === 'menu' || n === 'fin'
  $('app').dataset.pantalla = n
  for (const s of ['inicio', 'sala', 'menu', 'fin']) $(s).hidden = s !== n
  $('hud').hidden = !(n === 'hud' || hudAtras)
}

// ---------- Inicio ----------
document.title = cfg.titulo; $('titulo').textContent = cfg.titulo; $('lema').textContent = cfg.lema
const elegir = id => {
  J.dif = id; guarda.poner('dif', id)
  for (const b of $('dificultad').children) b.setAttribute('aria-checked', b.dataset.id === id)
}
for (const d of cfg.dificultades) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.id = d.id; b.setAttribute('role', 'radio'); b.textContent = d.nombre
  const s = document.createElement('small'); s.textContent = d.detalle; b.append(s); b.onclick = () => elegir(d.id); $('dificultad').append(b)
}
const difGuardada = guarda.leer('dif', 'facil'); elegir(cfg.dificultades.some(d => d.id === difGuardada) ? difGuardada : cfg.dificultades[0].id)
$('nombre').value = guarda.leer('nombre', ''); $('nombre').oninput = e => guarda.poner('nombre', e.target.value)
$('modo').value = guarda.leer('modo', 'auto'); $('modo').onchange = e => guarda.poner('modo', e.target.value)
$('sonido').checked = guarda.leer('sonido', '1') === '1'; const conSonido = () => $('sonido').checked
$('sonido').onchange = e => { guarda.poner('sonido', e.target.checked ? 1 : 0); sonido.silenciar(!e.target.checked) }; sonido.silenciar(!conSonido())
const vibra = p => conSonido() && vibrar(p)
const nombre = () => $('nombre').value.trim() || 'Jugador'
if (enMarco) { $('crear').disabled = $('unirme').disabled = true; document.querySelector('.par').hidden = true; $('modo').parentElement.hidden = true; $('nota').textContent = 'Vista previa sin cámara: arrastra para mirar alrededor. La cámara y las salas funcionan en la versión publicada.' }

// Cámara y sensores solo se pueden pedir dentro de un toque
async function activarAR() {
  sonido.iniciar(); try { navigator.wakeLock?.request('screen').catch(() => {}) } catch {}
  const m = await mirada.activar(enMarco ? 'arrastre' : $('modo').value, hayXR)
  J.motivo = mirada.motivo; mirada.centrar(); return m
}
let ocupado = false
const unaVez = f => async (...a) => { if (ocupado) return; ocupado = true; try { await f(...a) } finally { ocupado = false } }
$('jugar').onclick = unaVez(async () => { $('nota').textContent = ''; await activarAR(); J.entro = true; empezar(J.dif) })

// ---------- Sala ----------
const FALLA = { lleno: 'La sala ya tiene 6 jugadores.', tiempo: 'No hubo respuesta. Revisa el internet e intenta otra vez.', 'peer-unavailable': 'No existe una sala con ese código.' }
const falla = e => FALLA[e.type] || FALLA[e.message] || 'No se pudo conectar. Prueba con otra red o con datos móviles.'
function abrirSala(dentro) { ver('sala'); $('formUnir').hidden = dentro; $('salaDentro').hidden = !dentro; $('salaNota').textContent = '' }
const enlace = () => { const u = new URL(location.href.split(/[?#]/)[0]); if (pedido !== 'gastos-hormiga') u.searchParams.set('juego', pedido); if (url.get('senal')) u.searchParams.set('senal', url.get('senal')); u.searchParams.set('sala', red.codigo); return u.href }
$('crear').onclick = unaVez(async () => {
  $('nota').textContent = 'Creando la sala…'; sonido.iniciar()
  try {
    red.extra = { dif: J.dif, jugando: false, pid: 0 }; await red.crear(nombre()); $('nota').textContent = ''
    abrirSala(true); $('codigoVer').textContent = red.codigo
    const q = qrcode(0, 'M'); q.addData(enlace()); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); pintarSala()
  } catch (e) { red.salir(); $('nota').textContent = falla(e) }
})
$('unirme').onclick = () => { abrirSala(false); $('salaTitulo').textContent = 'Unirme'; $('codigo').value = ''; $('codigo').focus() }
$('formUnir').onsubmit = e => { e.preventDefault(); entrar() }
const entrar = unaVez(async () => {
  const c = $('codigo').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { $('salaNota').textContent = 'El código tiene 5 letras o números.'; return }
  $('salaNota').textContent = 'Conectando…'; J.entro = false; sonido.iniciar(); $('listo').disabled = false; $('listo').textContent = 'Estoy listo'
  try { await red.unir(c, nombre()); if (J.pantalla === 'sala') { abrirSala(true); pintarSala() } } catch (e) { $('salaNota').textContent = falla(e) }
})
function pintarSala() {
  if (!red.rol) return
  const host = red.rol === 'anfitrion', d = cfg.dificultades.find(x => x.id === (red.extra?.dif || J.dif))
  $('salaTitulo').textContent = host ? 'Tu sala' : `Sala ${red.codigo}`; $('invitacion').hidden = !host; $('empezar').hidden = !host; $('listo').hidden = host
  $('salaDif').textContent = `Dificultad: ${d?.nombre || ''}. El fondo, el arma y el presupuesto son de todos.`
  $('jugadores').replaceChildren(...red.jugadores.map(j => { const l = document.createElement('li'), s = document.createElement('span'); l.textContent = j.nombre + (j.id === red.yo ? ' (tú)' : ''); s.textContent = j.listo ? 'Listo' : 'Preparándose'; l.append(s); return l }))
}
$('compartir').onclick = async () => {
  const u = enlace()
  try { if (navigator.share) await navigator.share({ title: cfg.titulo, text: `Únete a mi sala ${red.codigo}`, url: u }); else { await navigator.clipboard.writeText(u); $('compartir').textContent = 'Enlace copiado' } } catch {}
}
$('listo').onclick = unaVez(async () => { await activarAR(); J.entro = true; $('listo').disabled = true; $('listo').textContent = 'Esperando al anfitrión'; red.alAnfitrion({ t: 'listo' }); $('tocaEntrar').hidden = true })
$('empezar').onclick = unaVez(async () => { await activarAR(); J.entro = true; comenzarSala() })
function comenzarSala() { red.extra = { dif: J.dif, jugando: true, pid: Date.now() }; empezar(J.dif); red.repartir() }
const alInicio = () => { red.salir(); J.p = null; J.pid = 0; limpiar(); if (mirada.sesion) mirada.sesion.end().catch(() => {}); mirada.apagarCamara(); mirada.modo = 'arrastre'; ver('inicio') }
$('salirSala').onclick = alInicio

// ---------- Partida ----------
function limpiar() { for (const v of [...J.vis.values(), ...J.muriendo]) { v.m.quitar(); v.et.soltar() } J.vis.clear(); J.muriendo = []; $('textos').replaceChildren() }
function empezar(dif) {
  limpiar(); camera.clearViewOffset()
  J.p = new Partida(cfg, dif, Math.max(1, red.jugadores.length)); J.pausa = false; J.reloj = 0; J.inicioT = performance.now(); pintado = {}
  ver('hud'); $('tocaEntrar').hidden = J.entro
  if (!manda()) J.p.sacarEventos().forEach(evento)
  const mir = mirada.modo === 'arrastre' || (mirada.modo === 'camara' && !mirada.gira)
  const pq = J.motivo === 'permiso' ? 'Sin permiso de cámara. ' : ''
  setTimeout(() => J.p && J.pantalla === 'hud' && aviso('Toca los zombies', pq + (cfg.arma.personaje ? `${cfg.arma.personaje} les lanza monedas. ` : '') + (mir ? 'Arrastra para mirar alrededor' : 'Mueve el celular para buscarlos')), 2700)
}
$('tocaEntrar').onclick = unaVez(async () => { await activarAR(); J.entro = true; $('tocaEntrar').hidden = true; red.alAnfitrion({ t: 'listo' }) })
function pausar(nota) {
  if (J.pantalla !== 'hud') return
  J.pausa = !red.rol; ver('menu'); $('menuNota').textContent = nota || (red.rol ? 'Tu equipo sigue jugando.' : '')
}
$('pausa').onclick = () => pausar()
$('seguir').onclick = unaVez(async () => { if (mirada.modo === 'arrastre' && !enMarco) await activarAR(); J.pausa = false; ver('hud') })
$('centrar').onclick = () => { mirada.centrar(); J.pausa = false; ver('hud') }
$('abandonar').onclick = $('finSalir').onclick = alInicio
mirada.alSalir = () => { medir(); if (J.pantalla === 'hud') pausar('Saliste de la realidad aumentada. Toca Seguir para volver.') }
document.addEventListener('visibilitychange', () => { if (document.hidden && !red.rol) pausar() })
$('otra').onclick = unaVez(async () => { if (mirada.modo === 'arrastre' && !enMarco) await activarAR(); red.rol === 'anfitrion' ? comenzarSala() : empezar(J.dif) })

function aviso(t, sub) {
  const a = $('aviso'); a.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; a.append(s) }
  a.className = ''; void a.offsetWidth; a.className = 'ver'
}
const pantallaDe = v => { V.copy(v).project(camera); return V.z < 1 && Math.abs(V.x) < 1.1 ? [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight] : null }
function flota(pos, texto, clase = '') {
  const s = pantallaDe(pos); if (!s) return
  const b = document.createElement('b'); b.textContent = texto; b.className = clase; b.style.transform = `translate(${Math.min(innerWidth - 150, Math.max(8, s[0] - 40))}px,${Math.max(150, s[1])}px)`
  $('textos').append(b); setTimeout(() => b.remove(), 1000)
}
const centro = v => new T.Vector3(v.m.raiz.position.x, mundo.position.y + v.m.alto * .55, v.m.raiz.position.z)

function evento(e) {
  if (!e || !J.p) return
  if (e.e === 'muere') {
    const v = J.vis.get(e.id), pos = v ? centro(v) : new T.Vector3(+e.x || 0, mundo.position.y + 1, +e.z || 0)
    if (v) { J.vis.delete(e.id); v.fin = 0; J.muriendo.push(v) }
    reventar(pos, 14, '#ffd04a', 3.4, .05); flota(pos, (e.equipo ? '¡En equipo! ' : '') + '+' + dinero(+e.valor || 0), e.equipo ? 'equipo' : ''); sonido.muerte()
  } else if (e.e === 'arma') { const w = arma(cfg, (e.nivel - 1) * cfg.arma.muertesPorNivel); const n = w.nombre + (w.extra ? ` +${w.extra}` : ''), q = cfg.arma.personaje; q ? aviso(`¡${q} mejoró!`, `${n}: nivel ${w.nivel}, más daño`) : aviso(n, `Arma nivel ${w.nivel}: más daño`); sonido.mejora(); vibra([30, 40, 30]); J.giroArma = 1 }
  else if (e.e === 'etapa' && cfg.etapas[e.n]) aviso(cfg.etapas[e.n].nombre, `Etapa ${e.n + 1} de ${cfg.etapas.length + 1}`)
  else if (e.e === 'mordida') { $('mordida').className = ''; void $('mordida').offsetWidth; $('mordida').className = 'ver'; sonido.mordida(); vibra(120) }
  else if (e.e === 'jefe') { for (const v of J.vis.values()) { v.fin = 0; J.muriendo.push(v) } J.vis.clear(); aviso(cfg.jefe.nombre, 'El último obstáculo. ¡Todos contra él!'); sonido.rugido(); vibra([200, 80, 300]) }
  else if (e.e === 'cobro') { sonido.alarma(); vibra([80, 60, 80]) }
  else if (e.e === 'frenado') { aviso('¡Cobro frenado!'); sonido.mejora() }
  else if (e.e === 'interes') { const v = J.vis.get(0); if (v) flota(centro(v), '+' + cfg.jefe.interes, 'malo') }
  else if (e.e === 'jefeMuere') { const v = J.vis.get(0); if (v) { const c = centro(v); for (let i = 0; i < 4; i++) setTimeout(() => reventar(c, 30, i % 2 ? '#ffd04a' : '#5fe3a1', 7, .08), i * 220); J.vis.delete(0); v.fin = 0; J.muriendo.push(v) } }
  else if (e.e === 'fin') { e.gana ? sonido.gana() : sonido.pierde(); const p = J.p; setTimeout(() => J.p === p && terminar(!!e.gana), e.gana ? 2300 : 900) }
}

function terminar(gana) {
  const p = J.p; ver('fin'); $('finTitulo').textContent = gana ? cfg.descripcionFin.gana : cfg.descripcionFin.pierde; $('finTexto').textContent = gana ? cfg.textoGana : cfg.textoPierde
  const s = Math.round((performance.now() - J.inicioT) / 1000)
  $('cifras').replaceChildren(...[[cfg.meta.nombre, Math.round(p.fondo / p.dif.meta * 100) + '%'], ['Eliminados', p.muertes], ['Tiempo', `${s / 60 | 0}:${String(s % 60).padStart(2, 0)}`]].map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); return d }))
  const l = Object.entries(p.porTipo).filter(([k]) => cfg.enemigos[k]).map(([k, n]) => ({ d: cfg.enemigos[k], n, total: n * cfg.enemigos[k].valor })).sort((a, b) => b.total - a.total)
  $('gastos').replaceChildren(...l.slice(0, 5).map(g => { const f = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'), i = document.createElement('i'); a.textContent = `${g.d.nombre} × ${g.n}`; b.textContent = dinero(g.total); i.style.width = g.total / l[0].total * 100 + '%'; f.append(a, b, i); return f }))
  $('leccion').textContent = l[0] ? cfg.leccion.replace('{gasto}', l[0].d.nombre).replace('{valor}', dinero(l[0].d.valor)).replace('{anual}', dinero(l[0].d.valor * 365)) : ''
  $('otra').hidden = red.rol === 'invitado'
}

// ---------- Disparo ----------
let ultimo = 0; const rayo = new T.Raycaster(), a1 = new T.Vector3(), a2 = new T.Vector3(), enRayo = new T.Vector3()
function disparar(ray) {
  if (J.pantalla !== 'hud' || !J.p || J.p.fin || !J.entro || performance.now() - ultimo < 90) return
  ultimo = performance.now()
  const w = arma(cfg, J.p.muertes); let mejor = null, punto = null, puntaje = 1e9
  for (const [id, v] of J.vis) {
    const r = v.m.raiz.position; a1.set(r.x, mundo.position.y + .1, r.z); a2.set(r.x, mundo.position.y + v.m.alto, r.z)
    const lejos = a1.distanceTo(ray.origin), radio = .32 * v.d.escala + lejos * .035, q = Math.sqrt(ray.distanceSqToSegment(a1, a2, enRayo))
    if (q > radio) continue
    const s = lejos + (id === 0 ? 100 : 0); if (s < puntaje) { puntaje = s; mejor = id; punto = enRayo.clone() }
  }
  retroceso = 1; sonido.disparo(w.nivel)
  const boca = pistola.localToWorld(new T.Vector3(0, .06, -.9))
  moneda(boca, null, .03 + Math.min(w.nivel, 8) * .006, .16, w.color, punto || ray.at(9, new T.Vector3()))
  if (mejor === null) return
  J.vis.get(mejor).m.destello = 1; sonido.golpe(); vibra(12); reventar(punto, 4 + Math.min(8, w.nivel), w.color, 2.4 + w.radio * 1.5)
  manda() ? J.p.golpear(red.yo, mejor) : red.alAnfitrion({ t: 'golpe', id: mejor })
}
mirada.alToque = disparar
const dedos = new Map()
$('app').addEventListener('pointerdown', e => {
  if (J.pantalla !== 'hud' || e.target.closest('button')) return
  dedos.set(e.pointerId, [e.clientX, e.clientY])
  camera.updateMatrixWorld(); rayo.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); disparar(rayo.ray)
})
addEventListener('pointermove', e => { const d = dedos.get(e.pointerId); if (!d) return; mirada.arrastrar(e.clientX - d[0], e.clientY - d[1]); d[0] = e.clientX; d[1] = e.clientY })
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => dedos.delete(e.pointerId))
document.addEventListener('contextmenu', e => e.preventDefault())

// ---------- Dibujo ----------
const jefeD = { ...cfg.jefe }
function visual(id, d, esJefe, x, z) {
  let v = J.vis.get(id)
  if (!v) {
    v = { m: crearMonstruo(d, esJefe), et: crearEtiqueta(d.nombre, esJefe), d, x, z }
    v.m.raiz.position.set(x, 0, z); mundo.add(v.m.raiz); escena.add(v.et); J.vis.set(id, v); v.nace = 0
  }
  return v
}
function sincronizar(dt, t) {
  const p = J.p, vivos = new Set(), k = manda() ? 1 : 1 - Math.exp(-dt * 9)
  const uno = (id, d, o, esJefe) => {
    vivos.add(id); const v = visual(id, d, esJefe, o.x, o.z), r = v.m.raiz, px = r.position.x, pz = r.position.z
    r.position.x += (o.x - px) * k; r.position.z += (o.z - pz) * k
    const ox = esJefe || red.rol ? 0 : camera.position.x, oz = esJefe || red.rol ? 0 : camera.position.z
    r.rotation.y = Math.atan2(ox - r.position.x, oz - r.position.z)
    v.nace = Math.min(1, v.nace + dt * 2); r.scale.setScalar(.2 + .8 * v.nace); r.position.y = -(1 - v.nace) * .6
    const lejos = Math.hypot(r.position.x - ox, r.position.z - oz)
    v.m.animar(t, dt, esJefe ? !(o.cobro > 0) : lejos > 1.5, esJefe && o.cobro > 0)
    const D = camera.position.distanceTo(W.set(r.position.x, mundo.position.y + v.m.alto, r.position.z)), e = Math.max(.42, D * .2) * (esJefe ? 1.5 : 1)
    v.et.position.set(r.position.x, mundo.position.y + v.m.alto + .1 + e * .16, r.position.z); v.et.scale.set(e, e / 4, 1); v.et.pintar(o.vida / o.max)
  }
  for (const z of p.zombies) uno(z.id, p.tipo(z.tipo), z, false)
  if (p.jefe) uno(0, jefeD, p.jefe, true)
  for (const [id, v] of J.vis) if (!vivos.has(id)) { v.m.quitar(); v.et.soltar(); J.vis.delete(id) }
}
function caer(dt) {
  J.muriendo = J.muriendo.filter(v => {
    v.fin += dt * (v.d === jefeD ? .55 : 2); v.et.visible = false; const r = v.m.raiz
    r.rotation.x = -v.fin * 1.5; r.position.y = Math.sin(v.fin * Math.PI) * .25; r.scale.setScalar(Math.max(.01, 1 - v.fin ** 3))
    if (v.fin < 1) return true
    v.m.quitar(); v.et.soltar(); return false
  })
}
let pintado = {}
const cambia = (k, v, f) => { if (pintado[k] !== v) { pintado[k] = v; f(v) } }
$('personaje').textContent = cfg.arma.personaje || ''; $('vidaNombre').textContent = cfg.vida.nombre; $('cobro').firstElementChild.textContent = cfg.jefe.aviso
$('pasos').replaceChildren(...Array.from({ length: cfg.arma.muertesPorNivel }, () => document.createElement('i')))
function hud() {
  const p = J.p, j = p.jefe, w = arma(cfg, p.muertes)
  cambia('jefe', !!j, v => { $('meta').className = v ? 'jefe' : ''; $('metaNombre').textContent = v ? `${cfg.jefe.vidaNombre} del ${cfg.jefe.nombre}` : cfg.meta.nombre })
  cambia('valor', j ? dinero(Math.ceil(j.vida) * cfg.jefe.deudaPorVida) : `${dinero(p.fondo)} / ${dinero(p.dif.meta)}`, v => $('metaValor').textContent = v)
  cambia('mb', (j ? j.vida / j.max : p.fondo / p.dif.meta).toFixed(3), v => $('metaBarra').style.transform = `scaleX(${v})`)
  cambia('vida', Math.ceil(p.vida), v => { $('vidaValor').textContent = v + '%'; $('vidaBarra').style.transform = `scaleX(${v / cfg.vida.max})` })
  cambia('cobro', !!(j?.cobro > 0), v => $('cobro').hidden = !v); if (j?.cobro > 0) $('cobroBarra').style.transform = `scaleX(${Math.max(0, j.falta / j.umbral)})`
  cambia('arma', w.nivel, () => { $('armaNombre').textContent = w.nombre + (w.extra ? ` +${w.extra}` : ''); detalle.color.set(w.color); alas.forEach(a => a.visible = w.nivel > 3); pistola.scale.setScalar(.105 + Math.min(w.nivel, 8) * .005) })
  cambia('paso', p.muertes, () => { [...$('pasos').children].forEach((b, i) => b.className = i < w.progreso ? 'si' : ''); $('armaNivel').textContent = `Mejora en ${w.falta}` })
  cambia('eq', red.jugadores.length > 1 ? red.jugadores.map(q => `${q.nombre} ${p.porJugador[q.id] || 0}`).join('\n') : '', v => $('equipo').replaceChildren(...v.split('\n').map(x => { const d = document.createElement('div'); d.textContent = x; return d })))
}
const rx = $('radar').getContext('2d')
function radar() {
  camera.getWorldDirection(W); const a = Math.atan2(W.x, -W.z), c = Math.cos(a), s = Math.sin(a)
  rx.clearRect(0, 0, 168, 168); rx.fillStyle = '#0f3d2cc8'; rx.beginPath(); rx.arc(84, 84, 80, 0, 7); rx.fill(); rx.strokeStyle = '#fdf6dc'; rx.lineWidth = 3; rx.stroke()
  rx.fillStyle = '#fdf6dc30'; rx.beginPath(); rx.moveTo(84, 84); rx.arc(84, 84, 78, -Math.PI / 2 - .45, -Math.PI / 2 + .45); rx.fill()
  rx.fillStyle = '#fdf6dc'; rx.beginPath(); rx.arc(84, 84, 6, 0, 7); rx.fill()
  let cerca = 1e9, lado = 0
  for (const [id, v] of J.vis) {
    const dx = v.m.raiz.position.x - camera.position.x, dz = v.m.raiz.position.z - camera.position.z, X = dx * c + dz * s, Z = -dx * s + dz * c
    const D = Math.hypot(X, Z), k = Math.min(1, 74 / (D * 9 || 1)); rx.fillStyle = id ? (D < 2.4 ? '#ff5a40' : '#ffd04a') : '#ff5a40'; rx.beginPath(); rx.arc(84 + X * 9 * k, 84 + Z * 9 * k, id ? 7 : 14, 0, 7); rx.fill()
    const ang = Math.atan2(X, -Z), vista = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect)
    if (D < cerca) { cerca = D; lado = Math.abs(ang) > vista ? Math.sign(ang) : 0 }
  }
  cambia('lado', lado, v => { $('izq').hidden = v >= 0; $('der').hidden = v <= 0 })
}

// Desfile del inicio
const desfile = new T.Group(); mundo.add(desfile)
const vitrina = Object.values(cfg.enemigos).slice(0, 5).map((d, i) => { const m = crearMonstruo(d); m.raiz.position.set([0, -1.05, 1.05, -.55, .58][i], 0, [0, -.5, -.6, -1.5, -1.6][i]); desfile.add(m.raiz); return m })
function vista0(t, dt) {
  const h = $('hueco').getBoundingClientRect(), H = innerHeight, f = Math.tan(camera.fov * Math.PI / 360)
  const alto = Math.max(120, h.height), ancho = Math.max(200, h.width), dist = Math.max(2.35 * H / (alto * 2 * f), 2.5 * innerWidth / (ancho * 2 * f * camera.aspect))
  mundo.position.y = 0; camera.position.set(0, 1.35, dist + .1); camera.rotation.set(-.08, 0, 0)
  const y = h.top + h.height / 2, x = h.left + h.width / 2; camera.setViewOffset(innerWidth, H, innerWidth / 2 - x, H / 2 - y - H * .03, innerWidth, H)
  vitrina.forEach((m, i) => m.animar(t * .75 + i, dt, true)); 
}

// ---------- Ciclo ----------
let antes = 0
function cuadro(ms, frame) {
  const dt = Math.min(.1, (ms - antes) / 1000 || 0), t = ms / 1000; antes = ms
  const ini = J.pantalla === 'inicio', p = J.p
  desfile.visible = ini; pistola.visible = !ini && !!p; monedas.visible = !ini
  const fondo = !ini && !mirada.hayVideo; calle.visible = fondo; escena.background = fondo ? cielo : null
  if (ini) { vista0(t, dt); renderer.render(escena, camera); return }
  if (camera.view) camera.clearViewOffset()
  mirada.actualizar(frame); mundo.position.y = mirada.suelo
  if (p) {
    if (!J.pausa) {
      if (manda()) {
        p.avanzar(dt, red.rol ? undefined : { x: camera.position.x, z: camera.position.z })
        const ev = p.sacarEventos()
        if (red.rol && ev.length) red.enviar({ t: 'ev', ev })
        if (red.rol && ((J.reloj += dt) > .08 || ev.length)) { J.reloj = 0; red.enviar({ t: 'foto', f: p.foto() }) }
        ev.forEach(evento)
      }
      sincronizar(dt, t); caer(dt); moverMonedas(dt)
    }
    hud(); radar()
    retroceso = Math.max(0, retroceso - dt * 7); J.giroArma = Math.max(0, (J.giroArma || 0) - dt * 1.4)
    pistola.position.z = -.62 + retroceso * .06; pistola.rotation.set(.18 + retroceso * .25, J.giroArma * Math.PI * 2, 0)
  }
  renderer.render(escena, camera)
}
medir(); renderer.setAnimationLoop(cuadro)
if (/^[A-Za-z0-9]{5}$/.test(url.get('sala') || '') && !enMarco) { $('unirme').onclick(); $('codigo').value = url.get('sala').toUpperCase(); $('codigo').blur() }
document.fonts?.load('20px "Alfa Slab One"').catch(() => {})
window.zombies = { J, red, mirada, camera, disparar, T } // para pruebas y para otros juegos

// MONSTRUOS: zombies-hormiga hechos con figuras simples. No usa imágenes ni modelos externos.
import * as T from '../vendor/three.module.min.js'

const tonos = new T.DataTexture(new Uint8Array([95, 170, 255]), 3, 1, T.RedFormat)
tonos.minFilter = tonos.magFilter = T.NearestFilter; tonos.needsUpdate = true
const toon = (color, extra) => new T.MeshToonMaterial({ color, gradientMap: tonos, ...extra })

const G = {
  bola: new T.SphereGeometry(1, 18, 14), cubo: new T.BoxGeometry(1, 1, 1),
  tubo: new T.CylinderGeometry(1, 1, 1, 14), cono: new T.ConeGeometry(1, 1, 8),
  torso: new T.CylinderGeometry(.17, .25, .52, 10), dona: new T.TorusGeometry(.17, .085, 10, 20),
  capsula: new T.CapsuleGeometry(1, 2, 4, 10), sombra: new T.CircleGeometry(.5, 24)
}
const fijo = new Map()
const mat = c => fijo.get(c) || fijo.set(c, toon(c)).get(c)
const luz = new T.MeshBasicMaterial({ color: '#ffe95c' }), rojo = new T.MeshBasicMaterial({ color: '#ff3b2f' })
const negro = new T.MeshBasicMaterial({ color: '#14100c' })
const sombraM = new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .38, depthWrite: false })

function pon(padre, g, m, [x, y, z], [a, b, c], rot) {
  const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(a, b, c)
  if (rot) o.rotation.set(...rot)
  padre.add(o); return o
}
function letrero(texto, fondo, tinta, w = 128, h = 64) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, w, h)
  x.fillStyle = tinta; x.font = `900 ${h * .6}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillText(texto, w / 2, h / 2 + 2, w - 10)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map: t })
}
const letreros = {}
const rotulo = (k, ...a) => letreros[k] ||= letrero(...a)

// Cada objeto se lleva sobre la cabeza y dice qué gasto es, aun de lejos.
export const OBJETOS = {
  taza(g) {
    pon(g, G.tubo, mat('#fff8ea'), [0, .17, 0], [.15, .32, .15]); pon(g, G.tubo, mat('#5a2f1a'), [0, .16, 0], [.158, .15, .158])
    pon(g, G.tubo, mat('#3c1f12'), [0, .35, 0], [.165, .05, .165])
  },
  lata(g) {
    pon(g, G.tubo, mat('#e02b2b'), [0, .19, 0], [.13, .36, .13]); pon(g, G.tubo, mat('#fff'), [0, .19, 0], [.133, .09, .133])
    pon(g, G.tubo, mat('#c9ccd1'), [0, .38, 0], [.11, .03, .11])
  },
  confite(g) {
    pon(g, G.bola, mat('#ff3f7f'), [0, .2, 0], [.19, .17, .17]); pon(g, G.dona, mat('#fff'), [0, .2, 0], [.95, .85, .5], [0, Math.PI / 2, 0])
    for (const s of [-1, 1]) pon(g, G.cono, mat('#ffd34d'), [s * .3, .2, 0], [.15, .22, .08], [0, 0, s * Math.PI / 2])
  },
  dona(g) {
    pon(g, G.dona, mat('#d99a55'), [0, .12, 0], [1.1, 1.1, 1.1], [Math.PI / 2, 0, 0]); pon(g, G.dona, mat('#ff7fb0'), [0, .16, 0], [1.08, 1.08, .8], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 7; i++) pon(g, G.cubo, mat(['#fff', '#ffe14d', '#5bd1ff'][i % 3]), [Math.cos(i * .9) * .19, .235, Math.sin(i * .9) * .19], [.05, .02, .02], [0, i, 0])
  },
  caja(g) {
    pon(g, G.cubo, mat('#ff7a1a'), [0, .2, 0], [.46, .38, .4]); pon(g, G.cubo, mat('#c9540a'), [0, .4, 0], [.49, .05, .43])
    pon(g, G.cubo, mat('#fff'), [0, .2, .2], [.2, .16, .02])
  },
  taxi(g) {
    pon(g, G.cubo, mat('#ffd01f'), [0, .13, 0], [.36, .16, .62]); pon(g, G.cubo, mat('#23303a'), [0, .27, -.03], [.31, .15, .32])
    pon(g, G.cubo, rotulo('taxi', 'TAXI', '#fff', '#111'), [0, .4, -.03], [.24, .1, .1])
    for (const s of [-1, 1]) for (const z of [-.18, .18]) pon(g, G.tubo, mat('#191919'), [s * .18, .06, z], [.075, .05, .075], [0, 0, Math.PI / 2])
  },
  pantalla(g) {
    pon(g, G.cubo, mat('#20232b'), [0, .25, 0], [.58, .38, .07]); pon(g, G.cubo, rotulo('play', '▶', '#7c3bd6', '#fff'), [0, .25, .03], [.52, .32, .03])
    pon(g, G.cubo, mat('#20232b'), [0, .04, 0], [.07, .1, .07])
  },
  tarjeta(g) {
    pon(g, G.cubo, mat('#1f5fae'), [0, .24, 0], [.56, .35, .035]); pon(g, G.cubo, mat('#101c33'), [0, .32, .004], [.56, .07, .036])
    pon(g, G.cubo, mat('#ffd35c'), [-.17, .2, .006], [.1, .08, .036])
  },
  control(g) {
    pon(g, G.cubo, mat('#1fb8a9'), [0, .16, 0], [.42, .2, .12]); for (const s of [-1, 1]) pon(g, G.bola, mat('#17877d'), [s * .21, .13, 0], [.12, .15, .09])
    pon(g, G.cubo, mat('#fff'), [-.17, .18, .08], [.12, .035, .04]); pon(g, G.cubo, mat('#fff'), [-.17, .18, .08], [.035, .12, .04])
    pon(g, G.bola, mat('#ff4d5a'), [.17, .21, .08], [.03, .03, .03]); pon(g, G.bola, mat('#ffe14d'), [.23, .15, .08], [.03, .03, .03])
  },
  boleto(g) {
    pon(g, G.cubo, rotulo('rifa', '777', '#ffe45c', '#b2246f'), [0, .22, 0], [.56, .3, .03], [0, 0, .12])
  },
  bolsa(g) {
    pon(g, G.cubo, mat('#ff4a3a'), [0, .24, 0], [.42, .44, .24]); pon(g, G.cubo, rotulo('oferta', '-50%', '#fff', '#d8261a'), [0, .22, .115], [.36, .2, .02])
    pon(g, G.dona, mat('#fff'), [0, .47, 0], [.6, .7, .3])
  },
  factura(g) { pon(g, G.cubo, rotulo('cuota', 'CUOTA', '#fff', '#c81e1e'), [0, .24, 0], [.6, .34, .03]) },
  prestamo(g) {
    pon(g, G.tubo, mat('#17161c'), [0, .03, 0], [.4, .04, .4]); pon(g, G.tubo, mat('#22212a'), [0, .25, 0], [.25, .42, .25])
    pon(g, G.tubo, mat('#d8261a'), [0, .1, 0], [.256, .08, .256]); pon(g, G.cubo, rotulo('pct', '%', '#f3d34a', '#17161c', 64, 64), [0, .28, .24], [.2, .2, .04])
  }
}

export function crearMonstruo(d, jefe = false) {
  const raiz = new T.Group(), c = new T.Group(); raiz.add(c)
  const piel = toon(d.piel), ropa = toon(d.ropa), oscuro = toon(new T.Color(d.piel).multiplyScalar(.55))
  const pantalon = mat(jefe ? '#1b1a21' : '#4a4038')
  const sombra = pon(raiz, G.sombra, sombraM, [0, .012, 0], [1.25, 1, 1]); sombra.rotation.x = -Math.PI / 2

  const piernas = [-1, 1].map(s => {
    const p = new T.Group(); p.position.set(s * .12, .52, 0); c.add(p)
    pon(p, G.capsula, pantalon, [0, -.22, 0], [.075, .11, .075]); pon(p, G.cubo, mat('#241c16'), [0, -.48, .05], [.14, .08, .26])
    return p
  })
  const tronco = new T.Group(); tronco.position.y = .5; c.add(tronco)
  pon(tronco, G.torso, ropa, [0, .28, 0], [1, 1, .8])
  for (let i = 0; i < 6; i++) pon(tronco, G.cono, ropa, [Math.cos(i * 1.05) * .19, -.02, Math.sin(i * 1.05) * .15], [.075, .16, .075], [Math.PI, 0, 0])
  // abdomen de hormiga
  pon(tronco, G.bola, oscuro, [0, .06, -.36], [.23, .2, .3], [.35, 0, 0]); pon(tronco, G.bola, piel, [0, .12, -.18], [.08, .08, .1])
  if (jefe) {
    pon(tronco, G.cono, mat('#fff'), [0, .4, .14], [.1, .26, .05], [Math.PI, 0, 0]); pon(tronco, G.cubo, mat('#d8261a'), [0, .3, .185], [.055, .3, .03], [-.12, 0, 0])
  } else pon(tronco, G.bola, mat('#f0e2c0'), [.1, .3, .15], [.055, .075, .04], [0, 0, .4])

  const brazo = (s, y, l, k) => {
    const b = new T.Group(); b.position.set(s * .2, y, .02); tronco.add(b)
    pon(b, G.capsula, k ? oscuro : ropa, [0, -l * .28, 0], [.05, l * .14, .05]); pon(b, G.capsula, piel, [0, -l * .72, 0], [.042, l * .13, .042])
    pon(b, G.bola, piel, [0, -l, 0], [.07, .07, .05])
    for (let i = -1; i < 2; i++) pon(b, G.cono, piel, [i * .045, -l - .08, 0], [.02, .11, .02], [Math.PI, 0, 0])
    return b
  }
  const brazos = [brazo(-1, .47, .5), brazo(1, .47, .5)], patitas = [brazo(-1, .22, .3, 1), brazo(1, .22, .3, 1)]
  patitas.forEach((p, i) => p.rotation.set(-1, 0, (i ? 1 : -1) * .7))

  const cabeza = new T.Group(); cabeza.position.y = .58; tronco.add(cabeza)
  pon(cabeza, G.bola, piel, [0, .22, 0], [.27, .25, .24])
  const quijada = new T.Group(); quijada.position.set(0, .1, .04); cabeza.add(quijada)
  pon(quijada, G.bola, oscuro, [0, -.03, .06], [.19, .085, .17])
  pon(cabeza, G.bola, negro, [0, .1, .13], [.15, .06, .1])
  for (let i = 0; i < 4; i++) pon(cabeza, G.cono, mat('#fff3cf'), [-.09 + i * .06, .12, .225], [.02, .06, .02], [Math.PI, 0, 0])
  for (const s of [-1, 1]) pon(quijada, G.cono, mat('#3b2418'), [s * .14, .01, .2], [.035, .2, .035], [1.4, 0, s * -.7]) // mandíbulas
  const iris = jefe ? rojo : luz
  pon(cabeza, G.bola, iris, [-.115, .27, .185], [.09, .1, .055]); pon(cabeza, G.bola, iris, [.12, .25, .19], [.065, .075, .05])
  pon(cabeza, G.bola, negro, [-.105, .26, .232], [.03, .035, .02]); pon(cabeza, G.bola, negro, [.115, .245, .232], [.024, .028, .02])
  pon(cabeza, G.cubo, oscuro, [-.115, .375, .19], [.17, .035, .06], [0, 0, -.35]); pon(cabeza, G.cubo, oscuro, [.12, .345, .19], [.15, .035, .06], [0, 0, .35])
  const antenas = [-1, 1].map(s => {
    const a = new T.Group(); a.position.set(s * .16, .4, .04); a.rotation.z = -s * .55; cabeza.add(a)
    pon(a, G.tubo, oscuro, [0, .11, 0], [.016, .24, .016]); pon(a, G.tubo, oscuro, [s * .05, .27, .03], [.014, .14, .014], [.5, 0, -s * .8]); pon(a, G.bola, piel, [s * .11, .32, .06], [.035, .035, .035])
    return a
  })
  const obj = new T.Group(); obj.position.y = .43; cabeza.add(obj); (OBJETOS[jefe ? 'prestamo' : d.objeto] || OBJETOS.bolsa)(obj)
  c.scale.setScalar(d.escala)

  const fase = Math.random() * 6
  const m = {
    raiz, cuerpo: c, piel, ropa, destello: 0, alto: 1.95 * d.escala,
    animar(t, dt, andando, furia) {
      const v = t * (andando ? 6 : 3) + fase, s = Math.sin(v), k = andando ? .55 : .06
      piernas[0].rotation.x = s * k; piernas[1].rotation.x = -s * k
      c.position.y = Math.abs(Math.cos(v)) * .04; tronco.rotation.set(.14 + (furia ? .12 : 0), 0, Math.sin(v * .5) * .1)
      const mord = andando ? 0 : Math.sin(t * 9 + fase) * .35
      brazos[0].rotation.set(-1.45 + s * .16 + mord - (furia ? .9 : 0), 0, .12); brazos[1].rotation.set(-1.25 - s * .16 - mord - (furia ? 1.1 : 0), 0, -.12)
      patitas[0].rotation.x = -1 + s * .4; patitas[1].rotation.x = -1 - s * .4
      cabeza.rotation.set(-.1 + Math.sin(v * .5) * .06, Math.sin(v * .4) * .18, Math.sin(v * .5 + 1) * .16)
      quijada.rotation.x = .2 + Math.sin(t * 5 + fase) * .16; antenas.forEach((a, i) => { a.rotation.x = Math.sin(t * 7 + i * 2 + fase) * .2 })
      m.destello = Math.max(0, m.destello - dt * 6)
      piel.emissive.setScalar(m.destello * .8); ropa.emissive.setScalar(m.destello * .8)
      const e = 1 + m.destello * .1; c.scale.set(d.escala * e, d.escala * (2 - e), d.escala * e)
    },
    quitar() { raiz.removeFromParent(); piel.dispose(); ropa.dispose(); oscuro.dispose() }
  }
  return m
}

// Nombre flotante sobre cada monstruo, con barra de vida
export function crearEtiqueta(nombre, esJefe) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128
  const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 5
  let previo = -1
  s.pintar = p => {
    p = Math.round(p * 40) / 40; if (p === previo) return; previo = p
    x.clearRect(0, 0, 512, 128)
    let px = 54; do x.font = `400 ${px--}px "Alfa Slab One", Georgia, serif`; while (x.measureText(nombre).width > 470)
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'
    x.lineWidth = 14; x.strokeStyle = '#10261b'; x.strokeText(nombre, 256, 46); x.fillStyle = esJefe ? '#ff8d78' : '#fdf6dc'; x.fillText(nombre, 256, 46)
    if (p < 1 && !esJefe) { x.fillStyle = '#10261b'; x.fillRect(136, 90, 240, 26); x.fillStyle = '#f0452f'; x.fillRect(141, 95, 230 * p, 16) }
    t.needsUpdate = true
  }
  s.pintar(1)
  s.soltar = () => { s.removeFromParent(); t.dispose(); s.material.dispose() }
  return s
}

// Escenario de reemplazo cuando no hay cámara: una calle al anochecer
export function crearEscenario() {
  const g = new T.Group()
  const piso = new T.Mesh(new T.CircleGeometry(30, 40), toon('#54735a')); piso.rotation.x = -Math.PI / 2; piso.position.y = -.01; g.add(piso)
  const calle = new T.Mesh(new T.RingGeometry(4.2, 7.6, 60), toon('#5d5a58')); calle.rotation.x = -Math.PI / 2; g.add(calle)
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; pon(g, G.cubo, mat('#f3e2a0'), [Math.sin(a) * 5.9, .005, Math.cos(a) * 5.9], [.9, .01, .12], [0, a, 0]) }
  const colores = ['#d86f4c', '#e6b04a', '#5b9a8b', '#c4566a', '#6f7fb5', '#e8d9b0']
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, h = 3 + (i * 7 % 5) * .8, e = new T.Group(); e.position.set(Math.sin(a) * 13, 0, Math.cos(a) * 13); e.rotation.y = a + Math.PI
    pon(e, G.cubo, mat(colores[i % 6]), [0, h / 2, 0], [4.1, h, 2]); pon(e, G.cubo, mat('#3a2a26'), [0, h, 0], [4.4, .25, 2.3])
    for (let k = 0; k < 3; k++) pon(e, G.cubo, (i + k) % 3 ? luz : mat('#2c3a4a'), [-1.3 + k * 1.3, h * .68, 1.01], [.65, .8, .03])
    pon(e, G.cubo, mat('#fff1cf'), [0, 1.55, 1.25], [3.6, .12, .7]); pon(e, G.cubo, mat('#46291f'), [0, .7, 1.01], [.8, 1.4, .03])
    g.add(e)
  }
  return g
}

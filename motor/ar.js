// REALIDAD AUMENTADA. Tres formas de ver el mundo, de mejor a más simple:
//  xr       ARCore en Chrome para Android: los zombies quedan fijos en tu piso y puedes caminar.
//  camara   cámara + giroscopio: funciona en casi todos los celulares, iPhone incluido.
//  arrastre sin cámara: se mira arrastrando el dedo.
import * as T from '../vendor/three.module.min.js'

const ALTURA = 1.5
const giro = new T.Euler(), qPantalla = new T.Quaternion(), eje = new T.Vector3(0, 0, 1)
const qBase = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)

export class Mirada {
  constructor(renderer, camera, video, capa) {
    Object.assign(this, { renderer, camera, video, capa, modo: 'arrastre', suelo: -ALTURA, yaw: 0, pitch: -.08, alSalir: null })
    addEventListener('deviceorientation', e => { if (e.alpha !== null && e.beta !== null) this.sensor = e })
  }
  static async hayXR() {
    try { return !!navigator.xr && await navigator.xr.isSessionSupported('immersive-ar') } catch { return false }
  }
  // Debe llamarse desde un toque. Devuelve el modo logrado y por qué no se logró otro.
  async activar(preferido, hayXR) {
    this.motivo = ''
    if (this.modo === 'xr' && this.sesion) return 'xr'
    if (preferido === 'arrastre') { this.apagarCamara(); return this.modo = 'arrastre' }
    if (preferido === 'auto' && hayXR) {
      try { return await this.activarXR() } catch (e) { this.motivo = 'xr' ; console.warn('XR', e) }
    }
    try { return await this.activarCamara() } catch (e) {
      console.warn('Cámara', e); this.apagarCamara()
      this.motivo = e.name === 'NotAllowedError' ? 'permiso' : 'sin-camara'
      return this.modo = 'arrastre'
    }
  }
  async activarXR() {
    const s = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['local'], optionalFeatures: ['dom-overlay', 'hit-test'], domOverlay: { root: this.capa }
    })
    this.apagarCamara()
    this.renderer.xr.setReferenceSpaceType('local')
    await this.renderer.xr.setSession(s)
    this.sesion = s; this.modo = 'xr'; this.suelo = -ALTURA; this.sueloVisto = false
    // Sin capa de interfaz los toques llegan como 'select' del propio rayo
    s.addEventListener('select', e => {
      if (s.domOverlayState) return
      const p = e.frame.getPose(e.inputSource.targetRaySpace, this.renderer.xr.getReferenceSpace())
      if (!p) return
      const m = new T.Matrix4().fromArray(p.transform.matrix)
      this.alToque?.(new T.Ray(new T.Vector3().setFromMatrixPosition(m), new T.Vector3(0, 0, -1).transformDirection(m)))
    })
    s.addEventListener('end', () => { this.sesion = this.fuente = null; this.modo = 'arrastre'; this.alSalir?.() })
    try { this.fuente = await s.requestHitTestSource({ space: await s.requestReferenceSpace('viewer') }) } catch { this.fuente = null }
    return 'xr'
  }
  async activarCamara() {
    const D = window.DeviceOrientationEvent
    if (D?.requestPermission) { try { await D.requestPermission() } catch {} } // iPhone: antes que la cámara, dentro del toque
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('sin cámara')
    if (!this.flujo?.active) this.flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } })
    this.video.srcObject = this.flujo; await this.video.play()
    if (!this.sensor) await new Promise(r => setTimeout(r, 700))
    this.yaw0 = undefined
    return this.modo = 'camara'
  }
  apagarCamara() { this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; this.video.srcObject = null }
  get gira() { return this.modo === 'camara' && !!this.sensor }
  get hayVideo() { return this.modo !== 'arrastre' }

  arrastrar(dx, dy) {
    if (this.modo === 'xr' || this.gira) return
    this.yaw += dx * .005; this.pitch = Math.max(-1, Math.min(.9, this.pitch + dy * .004))
  }
  centrar() { this.yaw0 = undefined; this.yaw = 0; this.pitch = -.08 }

  actualizar(frame) {
    const c = this.camera
    if (this.modo === 'xr') {
      if (this.fuente && frame) for (const h of frame.getHitTestResults(this.fuente)) {
        const m = h.getPose(this.renderer.xr.getReferenceSpace())?.transform.matrix
        // superficie horizontal, bien por debajo del celular: es el piso (y no una mesa)
        if (m && m[5] > .9 && m[13] < -.7 && m[13] > -2.3 && (!this.sueloVisto || m[13] < this.suelo + .15)) {
          this.suelo = this.sueloVisto ? this.suelo + (m[13] - this.suelo) * .1 : m[13]; this.sueloVisto = true
        }
      }
      return
    }
    this.suelo = -ALTURA; c.position.set(0, 0, 0)
    if (!this.gira) { c.quaternion.setFromEuler(giro.set(this.pitch, this.yaw, 0, 'YXZ')); return }
    const r = Math.PI / 180, s = this.sensor
    giro.set(s.beta * r, s.alpha * r, -(s.gamma || 0) * r, 'YXZ')
    const q = new T.Quaternion().setFromEuler(giro).multiply(qBase)
      .multiply(qPantalla.setFromAxisAngle(eje, -(screen.orientation?.angle ?? window.orientation ?? 0) * r))
    if (this.yaw0 === undefined) { const f = new T.Vector3(0, 0, -1).applyQuaternion(q); this.yaw0 = Math.atan2(-f.x, -f.z); c.quaternion.copy(q) }
    q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -this.yaw0))
    c.quaternion.slerp(q, .55)
  }
}

// SONIDO: todo sintetizado, sin archivos de audio.
let ctx, sal, mudo = false
export const sonido = {
  iniciar() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); sal = ctx.createGain(); sal.gain.value = mudo ? 0 : .5; sal.connect(ctx.destination) } catch { return } }
    ctx.resume?.()
  },
  silenciar(m) { mudo = m; if (sal) sal.gain.value = m ? 0 : .5 },
  nota(f1, f2, d, tipo = 'square', v = .2, cuando = 0) {
    if (!ctx) return
    const t = ctx.currentTime + cuando, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = tipo; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d)
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(sal); o.start(t); o.stop(t + d)
  },
  ruido(d, v = .2, f = 900) {
    if (!ctx) return
    const b = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate), x = b.getChannelData(0)
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length)
    const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v
    s.connect(q).connect(g).connect(sal); s.start()
  },
  disparo(n) { this.nota(520 + n * 40, 140, .11, 'square', .12); if (n > 3) this.ruido(.12, .16, 1400) },
  golpe() { this.ruido(.07, .3, 700) },
  muerte() { this.nota(190, 45, .38, 'sawtooth', .2); this.nota(1250, 1250, .07, 'sine', .16, .08); this.nota(1660, 1660, .22, 'sine', .16, .14) },
  mordida() { this.nota(110, 40, .3, 'sawtooth', .35); this.ruido(.2, .3, 400) },
  mejora() { [523, 659, 784, 1047].forEach((f, i) => this.nota(f, f, .16, 'triangle', .28, i * .08)) },
  alarma() { for (let i = 0; i < 3; i++) this.nota(720, 420, .22, 'square', .2, i * .28) },
  rugido() { this.nota(95, 32, 1.4, 'sawtooth', .5); this.nota(140, 38, 1.2, 'square', .2, .1); this.ruido(1.1, .35, 300) },
  gana() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.nota(f, f, .4, 'triangle', .3, i * .14)) },
  pierde() { [330, 277, 220, 147].forEach((f, i) => this.nota(f, f * .95, .4, 'triangle', .3, i * .22)) }
}
export const vibrar = p => { try { navigator.vibrate?.(p) } catch {} }

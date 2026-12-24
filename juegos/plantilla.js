// PLANTILLA: el juego más pequeño posible sobre el mismo motor. Ábrelo con ?juego=plantilla
// Parte del juego base y cambia solo lo que haga falta.
import base from './gastos-hormiga.js'
const e = base.enemigos
export default {
  ...base,
  id: 'plantilla',
  titulo: 'Zombies del Celular',
  lema: 'Ejemplo de otro juego con el mismo motor: recupera tu tiempo.',
  descripcionFin: { gana: 'Tiempo libre', pierde: 'Se acabó la atención' },
  textoGana: 'Recuperaste tus horas.',
  textoPierde: 'Las distracciones ganaron esta vez.',
  meta: { nombre: 'Tiempo libre', simbolo: '', sufijo: ' min', regional: 'es-CO' },
  vida: { nombre: 'Atención', max: 100 },
  enemigos: {
    notificacion: { ...e.gaseosa, nombre: 'Notificación', valor: 5, objeto: 'pantalla' },
    video:        { ...e.taxi, nombre: 'Un video más', valor: 15, objeto: 'control' }
  },
  etapas: [{ desde: 0, nombre: 'Apaga las alertas', enemigos: ['notificacion', 'video'], fuerza: 1.2 }],
  jefe: { ...base.jefe, nombre: 'Desvelo', vidaNombre: 'Sueño', deudaPorVida: 1,
          aviso: '¡Ataque! Dispara sin parar', interes: 'Bostezo', esbirro: { ...base.jefe.esbirro, nombre: 'Alarma', valor: 2 } },
  dificultades: base.dificultades.map(d => ({ ...d, meta: d.meta / 1000 })),
  leccion: 'Si «{gasto}» te cuesta {valor} cada día, en un año son {anual}.'
}

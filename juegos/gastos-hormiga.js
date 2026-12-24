// JUEGO: Zombies Hormiga. Todo lo propio de este juego vive en este archivo.
// Para crear otro juego, copia este archivo, cambia los datos y ábrelo con ?juego=nombre-del-archivo
export default {
  id: 'gastos-hormiga',
  titulo: 'Zombies Hormiga',
  lema: 'Acaba con los gastos hormiga antes de que se coman tu sueldo. Juntos, hasta la libertad financiera.',
  descripcionFin: { gana: 'Libertad financiera', pierde: 'Se acabó el presupuesto' },
  textoGana: 'Pagaron el Préstamo y el fondo quedó en sus manos.',
  textoPierde: 'Los gastos se comieron el presupuesto. Cada intento enseña cuál duele más.',

  meta: { nombre: 'Libertad financiera', simbolo: '$', regional: 'es-CO' },
  vida: { nombre: 'Presupuesto', max: 100 },

  // Un enemigo por gasto. valor = lo que se recupera; vida = golpes base; vel = metros por segundo.
  enemigos: {
    cafe:        { nombre: 'Café diario',           valor: 6000,  vida: 2, vel: .75, dano: 6,  escala: .95, piel: '#9ec46a', ropa: '#7a4a2b', objeto: 'taza' },
    gaseosa:     { nombre: 'Gaseosa',               valor: 3500,  vida: 1, vel: 1.05,dano: 4,  escala: .8,  piel: '#b4cf6b', ropa: '#c9302c', objeto: 'lata' },
    confite:     { nombre: 'Confite',               valor: 500,   vida: 1, vel: 1.3, dano: 2,  escala: .62, piel: '#bcd873', ropa: '#8e44ad', objeto: 'confite' },
    antojo:      { nombre: 'Antojito',              valor: 5000,  vida: 2, vel: .85, dano: 5,  escala: .88, piel: '#a7c97c', ropa: '#e2739b', objeto: 'dona' },
    domicilio:   { nombre: 'Domicilio',             valor: 9000,  vida: 3, vel: .95, dano: 7,  escala: 1,   piel: '#8fb865', ropa: '#f07b22', objeto: 'caja' },
    taxi:        { nombre: 'Carrera corta',         valor: 11000, vida: 3, vel: 1.2, dano: 7,  escala: 1,   piel: '#99bd63', ropa: '#efc11c', objeto: 'taxi' },
    suscripcion: { nombre: 'Suscripción olvidada',  valor: 17000, vida: 5, vel: .6,  dano: 9,  escala: 1.05,piel: '#86ad72', ropa: '#5b4a9e', objeto: 'pantalla' },
    comision:    { nombre: 'Comisión bancaria',     valor: 14000, vida: 4, vel: .8,  dano: 9,  escala: 1.02,piel: '#8caf7f', ropa: '#2d5f8a', objeto: 'tarjeta' },
    microcompra: { nombre: 'Compra en juegos',      valor: 12000, vida: 3, vel: 1.1, dano: 7,  escala: .85, piel: '#a5cc5c', ropa: '#1fa39a', objeto: 'control' },
    loteria:     { nombre: 'Rifa y lotería',        valor: 8000,  vida: 3, vel: .9,  dano: 6,  escala: .95, piel: '#a2c26d', ropa: '#b63a8c', objeto: 'boleto' },
    impulso:     { nombre: 'Compra por impulso',    valor: 25000, vida: 8, vel: .65, dano: 13, escala: 1.25,piel: '#7ea35c', ropa: '#d8432f', objeto: 'bolsa' }
  },

  // El camino hasta el jefe. desde = parte de la meta ya lograda.
  etapas: [
    { desde: 0,   nombre: 'Salir del rojo',       enemigos: ['cafe', 'gaseosa', 'confite', 'antojo'],                              fuerza: 1 },
    { desde: .3,  nombre: 'Fondo de emergencia',  enemigos: ['cafe', 'domicilio', 'taxi', 'loteria', 'suscripcion'],    fuerza: 1.7 },
    { desde: .65, nombre: 'Empezar a invertir',   enemigos: ['domicilio', 'comision', 'microcompra', 'suscripcion', 'impulso'], fuerza: 2.8 }
  ],

  jefe: {
    nombre: 'Préstamo', escala: 1.75, piel: '#6f8f52', ropa: '#2b2a33',
    deudaPorVida: 5000, vidaNombre: 'Deuda',
    aviso: '¡Cobro! Dispárenle sin parar', interes: 'Intereses',
    esbirro: { nombre: 'Cuota', valor: 3000, vida: 3, vel: 1.25, dano: 6, escala: .62, piel: '#c98a5a', ropa: '#2b2a33', objeto: 'factura' }
  },

  // El arma sube un nivel cada `muertesPorNivel` muertes del equipo.
  arma: {
    personaje: 'Jorgito', // el marranito alcancía que lanza las monedas
    muertesPorNivel: 5,
    niveles: [
      { nombre: 'Alcancía',             dano: 1,   radio: 0,   color: '#ffd75e' },
      { nombre: 'Lista de gastos',      dano: 2,   radio: 0,   color: '#ffc02e' },
      { nombre: 'Presupuesto',          dano: 3,   radio: 0,   color: '#ff9d2e' },
      { nombre: 'Ahorro automático',    dano: 4.5, radio: .9,  color: '#ff7a3c' },
      { nombre: 'Fondo de emergencia',  dano: 6,   radio: 1.1, color: '#ff5a4d' },
      { nombre: 'Inversión',            dano: 8,   radio: 1.4, color: '#5fe3a1' },
      { nombre: 'Interés compuesto',    dano: 10,  radio: 1.7, color: '#9dfce0' }
    ],
    extraPorNivel: .18 // después del último nivel, el daño sigue creciendo
  },

  dificultades: [
    { id: 'facil',   nombre: 'Fácil',   detalle: 'Mesada',          meta: 200000, cada: 2.1, max: 5,  arco: 100, fuerza: .8,  vel: .8,  dano: .7, jefe: 700 },
    { id: 'normal',  nombre: 'Normal',  detalle: 'Quincena',        meta: 350000, cada: 1.6, max: 7,  arco: 170, fuerza: 1,   vel: 1,   dano: 1,  jefe: 1700 },
    { id: 'dificil', nombre: 'Difícil', detalle: 'Fin de mes',      meta: 550000, cada: 1.2, max: 9,  arco: 250, fuerza: 1.35,vel: 1.15,dano: 1.25,jefe: 3800 },
    { id: 'experto', nombre: 'Experto', detalle: 'Cuesta de enero', meta: 800000, cada: .95, max: 11, arco: 360, fuerza: 1.7, vel: 1.3, dano: 1.3,jefe: 5800 }
  ],

  // {gasto}, {valor} y {anual} se reemplazan con el gasto más derrotado de la partida.
  leccion: 'Si «{gasto}» te cuesta {valor} cada día, en un año son {anual}.'
}

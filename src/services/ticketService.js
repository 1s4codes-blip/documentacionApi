const crypto = require('crypto');
const { getDb, nextId } = require('../data/store');
const AppError = require('../utils/AppError');
const chance = require('./chanceService');
const baloto = require('./balotoService');
const sorteos = require('./sorteoService');
const { valorBaloto, minutosAnulacion, diasCaducidadPremio } = require('../config');
const { minutosEntre, diasEntre } = require('../utils/fechas');

function generarCodigo(tipo) {
  const prefijo = tipo === 'CHANCE' ? 'CH' : 'BL';
  return `${prefijo}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function guardar(ticket) {
  getDb().tickets.push(ticket);
  return ticket;
}

/**
 * Registra la venta de un tiquete de Chance.
 *
 * Verifica que el sorteo exista, sea de tipo CHANCE y esté abierto dentro de la
 * ventana de ventas. Luego valida cada apuesta y calcula el total del tiquete.
 *
 * @param {{ id: number, rol: string }} vendedor - Usuario autenticado que realiza la venta.
 * @param {{ sorteoId: number, apuestas: Array<object>, cliente?: string }} datos - Datos de la venta.
 * @returns {object} Tiquete creado con código, apuestas validadas, total y estado ACTIVO.
 * @throws {AppError} 400 si la cantidad de apuestas no está entre 1 y 5 o alguna apuesta es inválida.
 * @throws {AppError} 404 si el sorteo no existe.
 * @throws {AppError} 409 si el sorteo no es de tipo CHANCE, no está abierto o las ventas ya cerraron.
 */
function venderChance(vendedor, { sorteoId, apuestas, cliente }) {
  const sorteo = sorteos.obtener(sorteoId);
  sorteos.verificarVentaPermitida(sorteo, 'CHANCE');

  if (!Array.isArray(apuestas) || apuestas.length === 0 || apuestas.length > 5) {
    throw new AppError('Un tiquete de chance debe tener entre 1 y 5 apuestas');
  }
  const validas = apuestas.map(chance.validarApuesta);

  return guardar({
    id: nextId('tickets'),
    codigo: generarCodigo('CHANCE'),
    tipo: 'CHANCE',
    sorteoId: sorteo.id,
    vendedorId: vendedor.id,
    cliente: cliente || null,
    apuestas: validas,
    total: validas.reduce((s, a) => s + a.valor, 0),
    estado: 'ACTIVO',
    premio: null,
    creadoEn: new Date().toISOString(),
  });
}

function venderBaloto(vendedor, { sorteoId, jugadas, cliente }) {
  const sorteo = sorteos.obtener(sorteoId);
  sorteos.verificarVentaPermitida(sorteo, 'BALOTO');

  if (!Array.isArray(jugadas) || jugadas.length === 0 || jugadas.length > 10) {
    throw new AppError('Un tiquete de Baloto debe tener entre 1 y 10 jugadas');
  }
  const validas = jugadas.map(baloto.validarJugada);

  return guardar({
    id: nextId('tickets'),
    codigo: generarCodigo('BALOTO'),
    tipo: 'BALOTO',
    sorteoId: sorteo.id,
    vendedorId: vendedor.id,
    cliente: cliente || null,
    jugadas: validas,
    total: validas.length * valorBaloto,
    estado: 'ACTIVO',
    premio: null,
    creadoEn: new Date().toISOString(),
  });
}

function buscar(codigo) {
  const ticket = getDb().tickets.find((t) => t.codigo === codigo);
  if (!ticket) throw new AppError('Tiquete no encontrado', 404);
  return ticket;
}

function listar(usuario, { fecha, estado } = {}) {
  return getDb().tickets.filter((t) =>
    (usuario.rol === 'ADMIN' || t.vendedorId === usuario.id) &&
    (!estado || t.estado === estado) &&
    (!fecha || t.creadoEn.startsWith(fecha)));
}

function consultar(codigo) {
  const ticket = buscar(codigo);
  const sorteo = sorteos.obtener(ticket.sorteoId);
  return {
    ...ticket,
    sorteo: { id: sorteo.id, nombre: sorteo.nombre, fecha: sorteo.fecha, estado: sorteo.estado, resultado: sorteo.resultado },
    ganador: sorteo.estado === 'JUGADO' ? ticket.premio > 0 : null,
  };
}

/**
 * Anula un tiquete activo si se cumplen las reglas de propiedad y tiempo.
 *
 * Un VENDEDOR solo puede anular sus propios tiquetes dentro de los minutos
 * configurados en MINUTOS_ANULACION. Un ADMIN puede anular cualquier tiquete
 * activo siempre que el sorteo aún no se haya jugado.
 *
 * @param {string} codigo - Código único del tiquete.
 * @param {{ id: number, rol: string }} usuario - Usuario autenticado que solicita la anulación.
 * @param {string} motivo - Motivo obligatorio de la anulación.
 * @returns {object} Tiquete actualizado con estado ANULADO y datos de la anulación.
 * @throws {AppError} 400 si no se indica el motivo.
 * @throws {AppError} 403 si un VENDEDOR intenta anular un tiquete ajeno.
 * @throws {AppError} 404 si el tiquete no existe.
 * @throws {AppError} 409 si el tiquete no está activo, el sorteo ya se jugó o se superó el tiempo límite.
 */
function anular(codigo, usuario, motivo) {
  const ticket = buscar(codigo);

  if (usuario.rol !== 'ADMIN' && ticket.vendedorId !== usuario.id) {
    throw new AppError('No puede anular tiquetes de otro vendedor', 403);
  }
  if (ticket.estado !== 'ACTIVO') throw new AppError(`El tiquete está ${ticket.estado}`, 409);
  if (sorteos.obtener(ticket.sorteoId).estado === 'JUGADO') {
    throw new AppError('No se puede anular un tiquete de un sorteo jugado', 409);
  }
  if (usuario.rol !== 'ADMIN' && minutosEntre(ticket.creadoEn) > minutosAnulacion) {
    throw new AppError(`Solo se puede anular dentro de los ${minutosAnulacion} minutos siguientes a la venta`, 409);
  }
  if (!motivo) throw new AppError('Debe indicar el motivo de anulación');

  ticket.estado = 'ANULADO';
  ticket.anulacion = { usuarioId: usuario.id, motivo, fecha: new Date().toISOString() };
  return ticket;
}

/**
 * Registra el pago del premio de un tiquete ganador.
 *
 * Solo se paga si el sorteo ya se jugó, el tiquete sigue activo, tiene premio y
 * no ha superado los días de caducidad configurados. El pago se agrega al
 * historial y el tiquete pasa a estado PAGADO.
 *
 * @param {string} codigo - Código único del tiquete.
 * @param {{ id: number }} usuario - Vendedor autenticado que registra el pago.
 * @returns {object} Pago registrado con ticketId, código, usuarioId, valor y fecha.
 * @throws {AppError} 404 si el tiquete o su sorteo no existen.
 * @throws {AppError} 409 si el sorteo no se ha jugado, el tiquete no está activo,
 *   no tiene premio o ya fue pagado.
 * @throws {AppError} 410 si el premio está caducado; en ese caso el tiquete pasa a CADUCADO.
 */
function pagarPremio(codigo, usuario) {
  const ticket = buscar(codigo);
  const sorteo = sorteos.obtener(ticket.sorteoId);

  if (sorteo.estado !== 'JUGADO') throw new AppError('El sorteo aún no se ha jugado', 409);
  if (ticket.estado === 'PAGADO') throw new AppError('El premio ya fue pagado', 409);
  if (ticket.estado !== 'ACTIVO') throw new AppError(`El tiquete está ${ticket.estado}`, 409);
  if (!ticket.premio) throw new AppError('El tiquete no tiene premio', 409);
  if (diasEntre(sorteo.jugadoEn) > diasCaducidadPremio) {
    ticket.estado = 'CADUCADO';
    throw new AppError('El premio está caducado', 410);
  }

  const pago = {
    id: nextId('pagos'),
    ticketId: ticket.id,
    codigo: ticket.codigo,
    usuarioId: usuario.id,
    valor: ticket.premio,
    fecha: new Date().toISOString(),
  };
  getDb().pagos.push(pago);
  ticket.estado = 'PAGADO';
  return pago;
}

module.exports = { venderChance, venderBaloto, consultar, listar, anular, pagarPremio };

const { getDb, nextId } = require('../data/store');
const AppError = require('../utils/AppError');
const { fechaLocal } = require('../utils/fechas');

/**
 * Calcula el resumen de caja de un vendedor para una fecha determinada.
 *
 * Suma las ventas válidas del día, descuenta los premios pagados y verifica si
 * la caja ya fue cerrada.
 *
 * @param {number} vendedorId - Identificador del vendedor.
 * @param {string} [fecha=fechaLocal()] - Fecha local en formato YYYY-MM-DD.
 * @returns {object} Totales de ventas, anulaciones, premios, saldo esperado y estado de cierre.
 */
function resumen(vendedorId, fecha = fechaLocal()) {
  const db = getDb();
  const delDia = (iso) => fechaLocal(iso) === fecha;

  const tickets = db.tickets.filter((t) => t.vendedorId === vendedorId && delDia(t.creadoEn));
  const validos = tickets.filter((t) => t.estado !== 'ANULADO');
  const pagos = db.pagos.filter((p) => p.usuarioId === vendedorId && delDia(p.fecha));

  const totalVendido = validos.reduce((s, t) => s + t.total, 0);
  const totalPagado = pagos.reduce((s, p) => s + p.valor, 0);

  return {
    vendedorId,
    fecha,
    tiquetesVendidos: validos.length,
    tiquetesAnulados: tickets.length - validos.length,
    ventasChance: validos.filter((t) => t.tipo === 'CHANCE').reduce((s, t) => s + t.total, 0),
    ventasBaloto: validos.filter((t) => t.tipo === 'BALOTO').reduce((s, t) => s + t.total, 0),
    totalVendido,
    premiosPagados: pagos.length,
    totalPagado,
    saldoEsperado: totalVendido - totalPagado,
    cerrada: db.cierres.some((c) => c.vendedorId === vendedorId && c.fecha === fecha),
  };
}

/**
 * Registra el cierre de caja de un vendedor y calcula la diferencia con lo esperado.
 *
 * @param {number} vendedorId - Identificador del vendedor que cierra la caja.
 * @param {{ efectivoReportado: number, fecha?: string }} datos - Efectivo contado y fecha opcional.
 * @returns {object} Cierre con resumen del día, efectivo reportado, diferencia y estado
 *   (CUADRADA, SOBRANTE o FALTANTE).
 * @throws {AppError} 400 si el efectivo reportado no es un entero positivo.
 * @throws {AppError} 409 si la caja de esa fecha ya fue cerrada.
 */
function cerrar(vendedorId, { efectivoReportado, fecha = fechaLocal() }) {
  if (!Number.isInteger(efectivoReportado) || efectivoReportado < 0) {
    throw new AppError('El efectivo reportado debe ser un entero positivo');
  }
  const r = resumen(vendedorId, fecha);
  if (r.cerrada) throw new AppError('La caja de ese día ya fue cerrada', 409);

  const diferencia = efectivoReportado - r.saldoEsperado;
  const cierre = {
    id: nextId('cierres'),
    ...r,
    cerrada: true,
    efectivoReportado,
    diferencia,
    estado: diferencia === 0 ? 'CUADRADA' : diferencia > 0 ? 'SOBRANTE' : 'FALTANTE',
    creadoEn: new Date().toISOString(),
  };
  getDb().cierres.push(cierre);
  return cierre;
}

module.exports = { resumen, cerrar };

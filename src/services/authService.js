const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../data/store');
const { jwtSecret, jwtExpiresIn } = require('../config');
const AppError = require('../utils/AppError');

/**
 * Inicia sesión validando las credenciales de un usuario activo y genera un token JWT.
 *
 * @param {string} usuario - Nombre de usuario registrado.
 * @param {string} password - Contraseña en texto plano a comparar con el hash almacenado.
 * @returns {{ token: string, usuario: { id: number, usuario: string, nombre: string, rol: string } }}
 *   Token JWT firmado y perfil público del usuario autenticado.
 * @throws {AppError} 400 si falta el usuario o la contraseña.
 * @throws {AppError} 401 si las credenciales no coinciden.
 * @throws {AppError} 403 si el usuario existe pero está inactivo.
 */
function login(usuario, password) {
  if (!usuario || !password) throw new AppError('Usuario y contraseña son obligatorios');

  const encontrado = getDb().usuarios.find((u) => u.usuario === usuario);
  if (!encontrado || !bcrypt.compareSync(password, encontrado.password)) {
    throw new AppError('Credenciales inválidas', 401);
  }
  if (!encontrado.activo) throw new AppError('Usuario inactivo', 403);

  const token = jwt.sign({ id: encontrado.id, rol: encontrado.rol }, jwtSecret, { expiresIn: jwtExpiresIn });
  return { token, usuario: perfil(encontrado) };
}

function perfil(u) {
  return { id: u.id, usuario: u.usuario, nombre: u.nombre, rol: u.rol };
}

function buscarPorId(id) {
  return getDb().usuarios.find((u) => u.id === id);
}

module.exports = { login, perfil, buscarPorId };

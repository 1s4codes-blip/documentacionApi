# Matriz de Trazabilidad de Requisitos (RTM)

Este documento vincula cada Historia de Usuario (HU) del sistema con su implementación en el código y su prueba de calidad asociada. Solo se marca **Aprobado** cuando la prueba existe, fue ejecutada y pasó. Si no existe una prueba automatizada directa, el estado es **Pendiente**.

- **Comando de ejecución:** `npm test`
- **Herramientas:** Jest + Supertest
- **Resultado de la última ejecución:** 5 suites aprobadas, 20 pruebas aprobadas, 0 fallidas.
- **Fecha de registro:** 2026-11-30

## Matriz

| ID HU | Descripción Requisito | Módulo / Controlador | Caso de Prueba | Estado QA |
|-------|-----------------------|----------------------|----------------|-----------|
| HU-001 | Iniciar sesión con usuario y contraseña y obtener un token JWT. | `src/controllers/authController.js` / `src/services/authService.js` | `test_login_exitoso` (`tests/auth.test.js`) | Aprobado |
| HU-002 | Rechazar el inicio de sesión con credenciales inválidas. | `src/services/authService.js` | `test_login_credenciales_invalidas` (`tests/auth.test.js`) | Aprobado |
| HU-003 | Proteger las rutas privadas exigiendo un token JWT válido. | `src/middlewares/auth.js` | `test_ruta_protegida_sin_token` (`tests/auth.test.js`) | Aprobado |
| HU-004 | Restringir acciones según el rol del usuario (ADMIN / VENDEDOR). | `src/middlewares/auth.js` / `src/routes/index.js` | `test_admin_no_vende` (`tests/tickets.test.js`) | Aprobado |
| HU-005 | Consultar el perfil del usuario autenticado. | `src/controllers/authController.js` / `src/services/authService.js` | No existe prueba automatizada directa. | Pendiente |
| HU-006 | Listar sorteos y filtrarlos por tipo y estado. | `src/controllers/sorteoController.js` / `src/services/sorteoService.js` | No existe prueba automatizada directa. | Pendiente |
| HU-007 | Consultar un sorteo por su identificador. | `src/controllers/sorteoController.js` / `src/services/sorteoService.js` | No existe prueba automatizada directa. | Pendiente |
| HU-008 | Crear un sorteo de Chance o Baloto con fecha futura (solo ADMIN). | `src/controllers/sorteoController.js` / `src/services/sorteoService.js` | `test_admin_crea_sorteo` (`tests/caja.test.js`) | Aprobado |
| HU-009 | Registrar el resultado de un sorteo y liquidar los tiquetes activos. | `src/controllers/sorteoController.js` / `src/services/sorteoService.js` | `test_resultado_y_pago_premio` (`tests/tickets.test.js`) | Aprobado |
| HU-010 | Validar los datos de una apuesta de Chance antes de venderla. | `src/services/chanceService.js` | `test_validacion_apuesta_invalida` (`tests/chance.test.js`) | Aprobado |
| HU-011 | Calcular el premio de una apuesta de Chance en modalidad DIRECTO. | `src/services/chanceService.js` | `test_premio_directo_4_cifras` y `test_premio_directo_ultimas_cifras` (`tests/chance.test.js`) | Aprobado |
| HU-012 | Calcular el premio de una apuesta de Chance en modalidad COMBINADO. | `src/services/chanceService.js` | `test_premio_combinado_divide_por_permutaciones` (`tests/chance.test.js`) | Aprobado |
| HU-013 | Validar una jugada de Baloto y permitir jugadas aleatorias. | `src/services/balotoService.js` | `test_jugada_aleatoria_valida` y `test_jugada_numeros_repetidos` (`tests/baloto.test.js`) | Aprobado |
| HU-014 | Calcular el premio de una jugada de Baloto según aciertos y superbalota. | `src/services/balotoService.js` | `test_premio_por_aciertos` (`tests/baloto.test.js`) | Aprobado |
| HU-015 | Vender un tiquete de Chance con una o varias apuestas. | `src/controllers/ticketController.js` / `src/services/ticketService.js` | `test_venta_chance` (`tests/tickets.test.js`) | Aprobado |
| HU-016 | Vender un tiquete de Baloto con una o varias jugadas. | `src/controllers/ticketController.js` / `src/services/ticketService.js` | `test_venta_baloto` (`tests/tickets.test.js`) | Aprobado |
| HU-017 | Impedir la venta de tiquetes cuando el sorteo ya cerró sus ventas. | `src/services/sorteoService.js` / `src/services/ticketService.js` | `test_venta_sorteo_cerrado` (`tests/tickets.test.js`) | Aprobado |
| HU-018 | Listar los tiquetes del vendedor o de todos los vendedores si es ADMIN. | `src/controllers/ticketController.js` / `src/services/ticketService.js` | No existe prueba automatizada directa. | Pendiente |
| HU-019 | Consultar un tiquete por su código, incluyendo sorteo y estado de ganador. | `src/controllers/ticketController.js` / `src/services/ticketService.js` | `test_resultado_y_pago_premio` (`tests/tickets.test.js`) | Aprobado |
| HU-020 | Anular un tiquete propio o ajeno según el rol y las validaciones de estado. | `src/controllers/ticketController.js` / `src/services/ticketService.js` | `test_anulacion_ticket` (`tests/tickets.test.js`) | Aprobado |
| HU-021 | Restringir la anulación de un tiquete al tiempo máximo configurado. | `src/services/ticketService.js` | `test_anulacion_fuera_de_tiempo` (`tests/tickets.test.js`) | Aprobado |
| HU-022 | Pagar el premio de un tiquete ganador y evitar el doble pago. | `src/controllers/ticketController.js` / `src/services/ticketService.js` | `test_resultado_y_pago_premio` (`tests/tickets.test.js`) | Aprobado |
| HU-023 | Consultar el resumen de caja diario de un vendedor. | `src/controllers/cajaController.js` / `src/services/cajaService.js` | `test_resumen_caja_diario` (`tests/caja.test.js`) | Aprobado |
| HU-024 | Cerrar la caja diaria calculando faltantes o sobrantes y evitar cierres duplicados. | `src/controllers/cajaController.js` / `src/services/cajaService.js` | `test_cierre_caja_con_faltante` (`tests/caja.test.js`) | Aprobado |
| HU-025 | Exponer un endpoint de salud para verificar la disponibilidad del servicio. | `src/app.js` | No existe prueba automatizada directa. | Pendiente |

## Resumen

| Estado | Cantidad de HU |
|--------|----------------|
| Aprobado | 20 |
| Pendiente | 5 |
| **Total** | **25** |

## Observaciones

- Las HU con estado **Pendiente** tienen implementación en el código, pero no cuentan con una prueba automatizada específica en `tests/`. No se marcan como aprobadas para no inventar evidencia.
- Los datos de prueba se reinician antes de cada caso mediante `store.reset()` en los archivos de prueba que lo requieren.
- Para reproducir el estado de la matriz ejecuta `npm test` y verifica que las 20 pruebas finalicen correctamente.

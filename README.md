# Puesto de Chance API

API REST para la operación de un puesto de chance. Permite autenticar usuarios con JWT, administrar sorteos de Chance y Baloto, vender y anular tiquetes, liquidar y pagar premios, y realizar el cierre de caja diario de cada vendedor.

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-FB015B?logo=jsonwebtokens&logoColor=white)
![Jest](https://img.shields.io/badge/Test-Jest-C21325?logo=jest&logoColor=white)
![OpenAPI](https://img.shields.io/badge/Docs-OpenAPI%203-6BA539?logo=openapiinitiative&logoColor=white)

## Características

- Autenticación con usuario y contraseña, tokens JWT y control de acceso por rol (`ADMIN` y `VENDEDOR`).
- Gestión de sorteos de Chance y Baloto, incluyendo cierre automático de ventas y registro de resultados.
- Venta de tiquetes de Chance (hasta 5 apuestas) y Baloto (hasta 10 jugadas, incluida la jugada aleatoria).
- Anulación de tiquetes con validación de propiedad y ventana de tiempo.
- Liquidación automática de premios al registrar el resultado de un sorteo y pago de premios con control de caducidad.
- Resumen y cierre de caja diario por vendedor.
- Documentación interactiva de la API con Swagger UI.

> Los datos se almacenan en memoria (`src/data/store.js`) y se reinician cada vez que se inicia el servidor. Es un proyecto académico, no apto para producción sin una base de datos persistente.

## Tecnologías

| Tecnología | Uso |
|------------|-----|
| Node.js + Express | Servidor HTTP y enrutamiento |
| JavaScript (CommonJS) | Lenguaje del backend |
| JSON Web Token (jsonwebtoken) | Autenticación y autorización |
| bcryptjs | Hash de contraseñas |
| dotenv | Carga de variables de entorno |
| CORS + morgan | Seguridad de origen y registro de peticiones |
| Swagger UI + OpenAPI 3 | Documentación interactiva de la API |
| Jest + Supertest | Pruebas unitarias y de integración |

## Prerrequisitos

- **Node.js 18 o superior** (probado con Node.js 20).
- **npm 9 o superior** (incluido con Node.js).
- No se requiere base de datos ni servicios externos.
- Puertos libres: el puerto configurado con `PORT` (por defecto `3000`).

Verifica tu versión con:

```bash
node --version
npm --version
```

## Instalación local paso a paso

1. Clona el repositorio y entra en la carpeta del proyecto:

   ```bash
   git clone <url-del-repositorio>
   cd documentacionApi
   ```

2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Crea tu archivo de variables de entorno a partir del ejemplo:

   ```bash
   cp .env.example .env
   ```

4. Ajusta los valores de `.env` si es necesario. En particular, cambia `JWT_SECRET` por un valor largo y aleatorio.

5. Inicia el servidor en modo desarrollo (reinicio automático con nodemon):

   ```bash
   npm run dev
   ```

   O inicia el servidor en modo normal:

   ```bash
   npm start
   ```

6. Verifica que la API responde:

   ```bash
   curl http://localhost:3000/health
   ```

7. Abre la documentación interactiva en el navegador:

   ```text
   http://localhost:3000/api-docs
   ```

## Variables de entorno

Las variables se cargan con `dotenv` desde el archivo `.env` de la raíz. El archivo `.env.example` contiene una plantilla lista para copiar. Si una variable no se define, el código usa el valor por defecto indicado.

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `PORT` | Puerto HTTP del servidor. | `3000` |
| `NODE_ENV` | Entorno de ejecución (`development`, `test`, `production`). En `test` se desactiva el log de morgan. | No definido |
| `JWT_SECRET` | Secreto para firmar y verificar los tokens JWT. | `cambiar-este-secreto` |
| `JWT_EXPIRES_IN` | Vigencia de los tokens JWT. | `8h` |
| `ZONA_HORARIA` | Zona horaria usada para las fechas locales de caja y tiquetes. | `America/Bogota` |
| `MINUTOS_ANULACION` | Minutos máximos para que un vendedor anule un tiquete. | `10` |
| `MINUTOS_CIERRE_VENTAS` | Minutos antes de la fecha del sorteo en que se cierran las ventas. | `15` |
| `APUESTA_MIN_CHANCE` | Valor mínimo de una apuesta de Chance, en pesos. | `500` |
| `APUESTA_MAX_CHANCE` | Valor máximo de una apuesta de Chance, en pesos. | `50000` |
| `VALOR_BALOTO` | Valor de cada jugada de Baloto, en pesos. | `5700` |
| `DIAS_CADUCIDAD_PREMIO` | Días de vigencia para reclamar un premio. | `365` |

## Usuarios de demostración

Al iniciar, el almacén en memoria crea estos usuarios:

| Usuario | Contraseña | Rol |
|---------|------------|-----|
| `admin` | `admin123` | `ADMIN` |
| `vendedor1` | `vende123` | `VENDEDOR` |
| `vendedor2` | `vende456` | `VENDEDOR` |

Ejemplo de inicio de sesión:

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"usuario":"vendedor1","password":"vende123"}'
```

Usa el `token` devuelto en el encabezado `Authorization: Bearer <token>` para las rutas protegidas.

## Documentación de la API (Swagger / OpenAPI)

La API se documenta con **OpenAPI 3.0.3** y se visualiza con **Swagger UI**:

- **Interfaz interactiva:** `http://localhost:3000/api-docs`
- **Especificación JSON cruda:** `http://localhost:3000/api-docs.json`
- **Archivo fuente de la especificación:** `src/docs/openapi.js`

La URL base de los endpoints de negocio es `http://localhost:3000/api/v1`. El endpoint de salud (`GET /health`) se expone en la raíz del servidor. Desde Swagger UI puedes probar los endpoints directamente:

1. Ejecuta `POST /auth/login` con un usuario de demostración y copia el `token`.
2. Pulsa el botón **Authorize** e introduce el token (Swagger agrega el prefijo `Bearer`).
3. Ejecuta cualquier endpoint protegido.

## Endpoints principales

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| GET | `/health` | Público | Estado del servicio. |
| POST | `/api/v1/auth/login` | Público | Inicio de sesión y obtención del token. |
| GET | `/api/v1/auth/perfil` | Autenticado | Perfil del usuario autenticado. |
| GET | `/api/v1/sorteos` | Autenticado | Lista sorteos; filtra por `tipo` y `estado`. |
| GET | `/api/v1/sorteos/:id` | Autenticado | Obtiene un sorteo. |
| POST | `/api/v1/sorteos` | `ADMIN` | Crea un sorteo. |
| POST | `/api/v1/sorteos/:id/resultado` | `ADMIN` | Registra el resultado y liquida tiquetes. |
| POST | `/api/v1/tickets/chance` | `VENDEDOR` | Vende un tiquete de Chance. |
| POST | `/api/v1/tickets/baloto` | `VENDEDOR` | Vende un tiquete de Baloto. |
| GET | `/api/v1/tickets` | Autenticado | Lista tiquetes; filtra por `fecha` y `estado`. |
| GET | `/api/v1/tickets/:codigo` | Autenticado | Consulta un tiquete por código. |
| POST | `/api/v1/tickets/:codigo/anular` | Autenticado | Anula un tiquete. |
| POST | `/api/v1/tickets/:codigo/pagar` | `VENDEDOR` | Paga el premio de un tiquete. |
| GET | `/api/v1/caja/resumen` | Autenticado | Resumen de caja del día. |
| POST | `/api/v1/caja/cierre` | `VENDEDOR` | Cierra la caja del día. |

## Pruebas

El proyecto usa Jest y Supertest. Ejecuta toda la suite con:

```bash
npm test
```

La suite cubre autenticación, reglas de Chance y Baloto, venta y anulación de tiquetes, pago de premios, creación de sorteos y cierre de caja. El estado de cada requisito frente a su prueba está en la [matriz de trazabilidad](docs/RTM.md).

## Estructura del proyecto

```text
documentacionApi/
├── docs/
│   └── RTM.md                 # Matriz de trazabilidad de requisitos
├── src/
│   ├── app.js                 # Configuración de Express y montaje de rutas/documentación
│   ├── server.js              # Punto de entrada del servidor
│   ├── config/index.js        # Lectura de variables de entorno
│   ├── controllers/           # Controladores HTTP
│   ├── data/store.js          # Almacén en memoria y datos de demostración
│   ├── docs/openapi.js        # Especificación OpenAPI 3
│   ├── middlewares/           # Autenticación, autorización y manejo de errores
│   ├── routes/index.js        # Definición de rutas
│   ├── services/              # Reglas de negocio
│   └── utils/                 # Utilidades (errores y fechas)
├── tests/                     # Pruebas con Jest y Supertest
├── .env.example               # Plantilla de variables de entorno
└── package.json
```

## Documentación del código

Las funciones críticas del backend están documentadas con comentarios **JSDoc** (descripción, parámetros, retorno y errores posibles):

- `login()` en `src/services/authService.js`
- `autenticar()` en `src/middlewares/auth.js`
- `validarApuesta()` y `calcularPremio()` en `src/services/chanceService.js`
- `validarJugada()` y `calcularPremio()` en `src/services/balotoService.js`
- `registrarResultado()` en `src/services/sorteoService.js`
- `venderChance()`, `anular()` y `pagarPremio()` en `src/services/ticketService.js`
- `resumen()` y `cerrar()` en `src/services/cajaService.js`

## Autor

Proyecto académico de documentación y transferencia de conocimiento.

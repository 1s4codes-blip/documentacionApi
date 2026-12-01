const { port } = require('../config');

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Puesto de Chance API',
    version: '1.0.0',
    description:
      'API REST para la administración de un puesto de chance: autenticación, sorteos de Chance y Baloto, venta y anulación de tiquetes, pago de premios y cierre de caja.',
  },
  servers: [
    {
      url: `http://localhost:${port}/api/v1`,
      description: 'Servidor local',
    },
  ],
  tags: [
    { name: 'Salud', description: 'Estado del servicio' },
    { name: 'Autenticación', description: 'Inicio de sesión y perfil del usuario' },
    { name: 'Sorteos', description: 'Consulta y administración de sorteos' },
    { name: 'Tiquetes', description: 'Venta, consulta, anulación y pago de tiquetes' },
    { name: 'Caja', description: 'Resumen y cierre de caja del vendedor' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Token JWT obtenido en POST /auth/login.',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        required: ['error'],
        properties: {
          error: { type: 'string', example: 'Credenciales inválidas' },
        },
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          usuario: { type: 'string', example: 'vendedor1' },
          nombre: { type: 'string', example: 'Ana Pérez' },
          rol: { type: 'string', enum: ['ADMIN', 'VENDEDOR'], example: 'VENDEDOR' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['usuario', 'password'],
        properties: {
          usuario: { type: 'string', example: 'vendedor1' },
          password: { type: 'string', format: 'password', example: 'vende123' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          token: { type: 'string', description: 'Token JWT para autenticar las demás peticiones.' },
          usuario: { $ref: '#/components/schemas/Usuario' },
        },
      },
      Sorteo: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          tipo: { type: 'string', enum: ['CHANCE', 'BALOTO'], example: 'CHANCE' },
          nombre: { type: 'string', example: 'Lotería de Bogotá' },
          fecha: { type: 'string', format: 'date-time' },
          estado: { type: 'string', enum: ['ABIERTO', 'JUGADO'], example: 'ABIERTO' },
          resultado: {
            nullable: true,
            oneOf: [
              { type: 'string', example: '1234' },
              { $ref: '#/components/schemas/ResultadoBaloto' },
            ],
          },
          acumulado: { type: 'integer', example: 0 },
          jugadoEn: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      ResultadoBaloto: {
        type: 'object',
        required: ['numeros', 'superbalota'],
        properties: {
          numeros: {
            type: 'array',
            minItems: 5,
            maxItems: 5,
            items: { type: 'integer', minimum: 1, maximum: 43 },
            example: [3, 10, 21, 30, 43],
          },
          superbalota: { type: 'integer', minimum: 1, maximum: 16, example: 7 },
        },
      },
      CrearSorteoRequest: {
        type: 'object',
        required: ['tipo', 'nombre', 'fecha'],
        properties: {
          tipo: { type: 'string', enum: ['CHANCE', 'BALOTO'], example: 'CHANCE' },
          nombre: { type: 'string', example: 'Lotería del Valle' },
          fecha: { type: 'string', format: 'date-time', description: 'Debe ser una fecha futura.' },
          acumulado: {
            type: 'integer',
            minimum: 0,
            default: 0,
            description: 'Solo aplica para sorteos de tipo BALOTO.',
          },
        },
      },
      RegistrarResultadoRequest: {
        type: 'object',
        required: ['resultado'],
        properties: {
          resultado: {
            description:
              'Para sorteos CHANCE debe ser una cadena de 4 dígitos. Para sorteos BALOTO debe ser un objeto con 5 números y la superbalota.',
            oneOf: [
              { type: 'string', pattern: '^\\d{4}$', example: '1234' },
              { $ref: '#/components/schemas/ResultadoBaloto' },
            ],
          },
        },
      },
      ApuestaChance: {
        type: 'object',
        required: ['numero', 'valor'],
        properties: {
          numero: { type: 'string', pattern: '^\\d{1,4}$', example: '1234' },
          modalidad: { type: 'string', enum: ['DIRECTO', 'COMBINADO'], default: 'DIRECTO' },
          valor: {
            type: 'integer',
            description: 'Entre APUESTA_MIN_CHANCE y APUESTA_MAX_CHANCE. Debe ser múltiplo de 100.',
            example: 5000,
          },
        },
      },
      JugadaBaloto: {
        description: 'Jugada explícita o jugada aleatoria indicando { "aleatoria": true }.',
        oneOf: [
          { $ref: '#/components/schemas/ResultadoBaloto' },
          {
            type: 'object',
            required: ['aleatoria'],
            properties: {
              aleatoria: { type: 'boolean', enum: [true], example: true },
            },
          },
        ],
      },
      VenderChanceRequest: {
        type: 'object',
        required: ['sorteoId', 'apuestas'],
        properties: {
          sorteoId: { type: 'integer', example: 1 },
          cliente: { type: 'string', nullable: true, example: 'Cliente de mostrador' },
          apuestas: {
            type: 'array',
            minItems: 1,
            maxItems: 5,
            items: { $ref: '#/components/schemas/ApuestaChance' },
          },
        },
      },
      VenderBalotoRequest: {
        type: 'object',
        required: ['sorteoId', 'jugadas'],
        properties: {
          sorteoId: { type: 'integer', example: 3 },
          cliente: { type: 'string', nullable: true, example: 'Cliente de mostrador' },
          jugadas: {
            type: 'array',
            minItems: 1,
            maxItems: 10,
            items: { $ref: '#/components/schemas/JugadaBaloto' },
          },
        },
      },
      Ticket: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          codigo: { type: 'string', example: 'CH-0A1B2C3D' },
          tipo: { type: 'string', enum: ['CHANCE', 'BALOTO'], example: 'CHANCE' },
          sorteoId: { type: 'integer', example: 1 },
          vendedorId: { type: 'integer', example: 2 },
          cliente: { type: 'string', nullable: true },
          apuestas: {
            type: 'array',
            description: 'Presente solo en tiquetes de CHANCE.',
            items: {
              allOf: [
                { $ref: '#/components/schemas/ApuestaChance' },
                {
                  type: 'object',
                  properties: {
                    premio: { type: 'integer', nullable: true, example: 0 },
                  },
                },
              ],
            },
          },
          jugadas: {
            type: 'array',
            description: 'Presente solo en tiquetes de BALOTO.',
            items: {
              allOf: [
                { $ref: '#/components/schemas/ResultadoBaloto' },
                {
                  type: 'object',
                  properties: {
                    premio: { type: 'integer', nullable: true, example: 0 },
                  },
                },
              ],
            },
          },
          total: { type: 'integer', example: 5000 },
          estado: {
            type: 'string',
            enum: ['ACTIVO', 'ANULADO', 'PAGADO', 'CADUCADO'],
            example: 'ACTIVO',
          },
          premio: { type: 'integer', nullable: true, example: null },
          creadoEn: { type: 'string', format: 'date-time' },
          anulacion: {
            type: 'object',
            nullable: true,
            properties: {
              usuarioId: { type: 'integer' },
              motivo: { type: 'string' },
              fecha: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
      TicketDetalle: {
        allOf: [
          { $ref: '#/components/schemas/Ticket' },
          {
            type: 'object',
            properties: {
              sorteo: {
                type: 'object',
                properties: {
                  id: { type: 'integer' },
                  nombre: { type: 'string' },
                  fecha: { type: 'string', format: 'date-time' },
                  estado: { type: 'string', enum: ['ABIERTO', 'JUGADO'] },
                  resultado: { nullable: true },
                },
              },
              ganador: {
                type: 'boolean',
                nullable: true,
                description: 'true si el sorteo ya se jugó y el tiquete tiene premio; false si no; null si aún no se juega.',
              },
            },
          },
        ],
      },
      AnularTicketRequest: {
        type: 'object',
        required: ['motivo'],
        properties: {
          motivo: { type: 'string', example: 'Cliente cambió el número' },
        },
      },
      Pago: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          ticketId: { type: 'integer', example: 1 },
          codigo: { type: 'string', example: 'CH-0A1B2C3D' },
          usuarioId: { type: 'integer', example: 2 },
          valor: { type: 'integer', example: 4500000 },
          fecha: { type: 'string', format: 'date-time' },
        },
      },
      ResumenCaja: {
        type: 'object',
        properties: {
          vendedorId: { type: 'integer', example: 2 },
          fecha: { type: 'string', example: '2026-11-30' },
          tiquetesVendidos: { type: 'integer', example: 2 },
          tiquetesAnulados: { type: 'integer', example: 0 },
          ventasChance: { type: 'integer', example: 5000 },
          ventasBaloto: { type: 'integer', example: 5700 },
          totalVendido: { type: 'integer', example: 10700 },
          premiosPagados: { type: 'integer', example: 0 },
          totalPagado: { type: 'integer', example: 0 },
          saldoEsperado: { type: 'integer', example: 10700 },
          cerrada: { type: 'boolean', example: false },
        },
      },
      CerrarCajaRequest: {
        type: 'object',
        required: ['efectivoReportado'],
        properties: {
          efectivoReportado: { type: 'integer', minimum: 0, example: 4000 },
          fecha: { type: 'string', format: 'date', example: '2026-11-30' },
        },
      },
      CierreCaja: {
        allOf: [
          { $ref: '#/components/schemas/ResumenCaja' },
          {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              efectivoReportado: { type: 'integer', example: 4000 },
              diferencia: { type: 'integer', example: -1000 },
              estado: { type: 'string', enum: ['CUADRADA', 'SOBRANTE', 'FALTANTE'], example: 'FALTANTE' },
              creadoEn: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
      Health: {
        type: 'object',
        properties: {
          estado: { type: 'string', example: 'ok' },
          hora: { type: 'string', format: 'date-time' },
        },
      },
    },
    responses: {
      NoAutorizado: {
        description: 'Token ausente, inválido o expirado.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: { error: 'Token requerido' },
          },
        },
      },
      Prohibido: {
        description: 'El usuario no tiene permisos para la acción.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: { error: 'No tiene permisos para esta acción' },
          },
        },
      },
      NoEncontrado: {
        description: 'Recurso no encontrado.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: { error: 'Sorteo no encontrado' },
          },
        },
      },
      SolicitudInvalida: {
        description: 'Datos de entrada inválidos.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: { error: 'Datos inválidos' },
          },
        },
      },
      Conflicto: {
        description: 'La operación no es válida por el estado actual del recurso.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: { error: 'El sorteo no está abierto para ventas' },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Salud'],
        summary: 'Verificar el estado del servicio',
        description: 'Endpoint informativo expuesto en la raíz del servidor, fuera de /api/v1.',
        servers: [{ url: `http://localhost:${port}` }],
        responses: {
          200: {
            description: 'Servicio disponible.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Health' } },
            },
          },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión',
        description: 'Valida las credenciales y devuelve un token JWT.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: {
          200: {
            description: 'Autenticación exitosa.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } },
            },
          },
          400: { $ref: '#/components/responses/SolicitudInvalida' },
          401: {
            description: 'Credenciales inválidas.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
                example: { error: 'Credenciales inválidas' },
              },
            },
          },
          403: {
            description: 'Usuario inactivo.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
                example: { error: 'Usuario inactivo' },
              },
            },
          },
        },
      },
    },
    '/auth/perfil': {
      get: {
        tags: ['Autenticación'],
        summary: 'Consultar el perfil del usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Perfil del usuario.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Usuario' } },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
        },
      },
    },
    '/sorteos': {
      get: {
        tags: ['Sorteos'],
        summary: 'Listar sorteos',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'tipo',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['CHANCE', 'BALOTO'] },
          },
          {
            name: 'estado',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['ABIERTO', 'JUGADO'] },
          },
        ],
        responses: {
          200: {
            description: 'Listado de sorteos.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Sorteo' } },
              },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
        },
      },
      post: {
        tags: ['Sorteos'],
        summary: 'Crear un sorteo (solo ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CrearSorteoRequest' } },
          },
        },
        responses: {
          201: {
            description: 'Sorteo creado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Sorteo' } },
            },
          },
          400: { $ref: '#/components/responses/SolicitudInvalida' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
        },
      },
    },
    '/sorteos/{id}': {
      get: {
        tags: ['Sorteos'],
        summary: 'Obtener un sorteo por identificador',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
            example: 1,
          },
        ],
        responses: {
          200: {
            description: 'Sorteo encontrado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Sorteo' } },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
    },
    '/sorteos/{id}/resultado': {
      post: {
        tags: ['Sorteos'],
        summary: 'Registrar el resultado de un sorteo (solo ADMIN)',
        description:
          'Registra el resultado, marca el sorteo como JUGADO y liquida el premio de los tiquetes activos asociados.',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
            example: 1,
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegistrarResultadoRequest' } },
          },
        },
        responses: {
          200: {
            description: 'Resultado registrado y tiquetes liquidados.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Sorteo' } },
            },
          },
          400: { $ref: '#/components/responses/SolicitudInvalida' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
          409: { $ref: '#/components/responses/Conflicto' },
        },
      },
    },
    '/tickets/chance': {
      post: {
        tags: ['Tiquetes'],
        summary: 'Vender un tiquete de Chance (solo VENDEDOR)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/VenderChanceRequest' } },
          },
        },
        responses: {
          201: {
            description: 'Tiquete de Chance creado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Ticket' } },
            },
          },
          400: { $ref: '#/components/responses/SolicitudInvalida' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
          409: { $ref: '#/components/responses/Conflicto' },
        },
      },
    },
    '/tickets/baloto': {
      post: {
        tags: ['Tiquetes'],
        summary: 'Vender un tiquete de Baloto (solo VENDEDOR)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/VenderBalotoRequest' } },
          },
        },
        responses: {
          201: {
            description: 'Tiquete de Baloto creado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Ticket' } },
            },
          },
          400: { $ref: '#/components/responses/SolicitudInvalida' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
          409: { $ref: '#/components/responses/Conflicto' },
        },
      },
    },
    '/tickets': {
      get: {
        tags: ['Tiquetes'],
        summary: 'Listar tiquetes',
        description: 'Un ADMIN ve todos los tiquetes; un VENDEDOR solo ve los propios.',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'fecha',
            in: 'query',
            required: false,
            description: 'Fecha local con formato YYYY-MM-DD.',
            schema: { type: 'string', example: '2026-11-30' },
          },
          {
            name: 'estado',
            in: 'query',
            required: false,
            schema: {
              type: 'string',
              enum: ['ACTIVO', 'ANULADO', 'PAGADO', 'CADUCADO'],
            },
          },
        ],
        responses: {
          200: {
            description: 'Listado de tiquetes.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Ticket' } },
              },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
        },
      },
    },
    '/tickets/{codigo}': {
      get: {
        tags: ['Tiquetes'],
        summary: 'Consultar un tiquete por código',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'codigo',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'CH-0A1B2C3D',
          },
        ],
        responses: {
          200: {
            description: 'Detalle del tiquete con el sorteo asociado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/TicketDetalle' } },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
          404: { $ref: '#/components/responses/NoEncontrado' },
        },
      },
    },
    '/tickets/{codigo}/anular': {
      post: {
        tags: ['Tiquetes'],
        summary: 'Anular un tiquete',
        description:
          'Un VENDEDOR solo puede anular sus propios tiquetes dentro de los minutos configurados en MINUTOS_ANULACION. Un ADMIN puede anular cualquier tiquete activo de un sorteo no jugado.',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'codigo',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'CH-0A1B2C3D',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/AnularTicketRequest' } },
          },
        },
        responses: {
          200: {
            description: 'Tiquete anulado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Ticket' } },
            },
          },
          400: { $ref: '#/components/responses/SolicitudInvalida' },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
          409: { $ref: '#/components/responses/Conflicto' },
        },
      },
    },
    '/tickets/{codigo}/pagar': {
      post: {
        tags: ['Tiquetes'],
        summary: 'Pagar el premio de un tiquete (solo VENDEDOR)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'codigo',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            example: 'CH-0A1B2C3D',
          },
        ],
        responses: {
          200: {
            description: 'Pago registrado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Pago' } },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          404: { $ref: '#/components/responses/NoEncontrado' },
          409: {
            description: 'El sorteo no se ha jugado, el tiquete no tiene premio o ya fue pagado.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
                example: { error: 'El tiquete no tiene premio' },
              },
            },
          },
          410: {
            description: 'El premio está caducado.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
                example: { error: 'El premio está caducado' },
              },
            },
          },
        },
      },
    },
    '/caja/resumen': {
      get: {
        tags: ['Caja'],
        summary: 'Consultar el resumen de caja del día',
        description:
          'Un VENDEDOR consulta su propia caja. Un ADMIN puede consultar la de otro vendedor mediante el parámetro vendedorId.',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'vendedorId',
            in: 'query',
            required: false,
            description: 'Solo aplica para usuarios ADMIN.',
            schema: { type: 'integer', example: 2 },
          },
          {
            name: 'fecha',
            in: 'query',
            required: false,
            description: 'Fecha local con formato YYYY-MM-DD. Por defecto, la fecha actual.',
            schema: { type: 'string', example: '2026-11-30' },
          },
        ],
        responses: {
          200: {
            description: 'Resumen de caja.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ResumenCaja' } },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
        },
      },
    },
    '/caja/cierre': {
      post: {
        tags: ['Caja'],
        summary: 'Cerrar la caja del día (solo VENDEDOR)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CerrarCajaRequest' } },
          },
        },
        responses: {
          201: {
            description: 'Cierre de caja registrado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/CierreCaja' } },
            },
          },
          400: {
            description: 'El efectivo reportado no es un entero positivo.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
                example: { error: 'El efectivo reportado debe ser un entero positivo' },
              },
            },
          },
          401: { $ref: '#/components/responses/NoAutorizado' },
          403: { $ref: '#/components/responses/Prohibido' },
          409: {
            description: 'La caja de ese día ya fue cerrada.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
                example: { error: 'La caja de ese día ya fue cerrada' },
              },
            },
          },
        },
      },
    },
  },
};

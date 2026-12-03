const { Prisma } = require('@prisma/client');

const PRISMA_CONNECTION_ERROR_CODES = new Set([
  'P1000',
  'P1001',
  'P1002',
  'P1008',
  'P1017',
]);

const notFoundHandler = (req, res) => {
  return res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Error de sintaxis JSON en el cuerpo de la petición
  if (
    err.type === 'entity.parse.failed' ||
    (err instanceof SyntaxError && err.status === 400 && 'body' in err)
  ) {
    return res.status(400).json({
      error: 'El cuerpo de la petición no contiene un JSON válido.',
    });
  }

  // Cuerpo de petición demasiado grande
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'El cuerpo de la petición excede el tamaño máximo permitido.',
    });
  }

  // Errores conocidos de Prisma
  if (
    err instanceof Prisma.PrismaClientKnownRequestError ||
    (typeof err.code === 'string' && err.code.startsWith('P'))
  ) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : err.meta?.target;
      return res.status(409).json({
        error: target
          ? `Conflicto: ya existe un registro con el mismo valor único (${target}).`
          : 'Conflicto: ya existe un registro con ese valor único.',
      });
    }

    if (err.code === 'P2025') {
      return res.status(404).json({
        error: 'El registro solicitado no existe.',
      });
    }

    if (err.code === 'P2003') {
      return res.status(400).json({
        error:
          'Referencia inválida: el registro relacionado no existe en la base de datos.',
      });
    }

    if (err.code === 'P2000') {
      return res.status(400).json({
        error:
          'Uno de los valores enviados supera la longitud máxima permitida.',
      });
    }

    if (err.code === 'P2023') {
      return res.status(400).json({
        error: 'Formato de identificador o dato inconsistente en la consulta.',
      });
    }

    if (PRISMA_CONNECTION_ERROR_CODES.has(err.code)) {
      return res.status(503).json({
        error:
          'No se pudo comunicar con la base de datos. Intenta nuevamente en unos segundos.',
      });
    }
  }

  // Error de validación interna de Prisma (tipos o parámetros inesperados)
  if (
    err instanceof Prisma.PrismaClientValidationError ||
    err.name === 'PrismaClientValidationError'
  ) {
    return res.status(400).json({
      error: 'Los parámetros enviados no son válidos para la consulta.',
    });
  }

  // Errores de inicialización o fallo crítico del motor de Prisma
  if (
    err instanceof Prisma.PrismaClientInitializationError ||
    err instanceof Prisma.PrismaClientRustPanicError ||
    err.name === 'PrismaClientInitializationError' ||
    err.name === 'PrismaClientRustPanicError'
  ) {
    return res.status(503).json({
      error:
        'No se pudo conectar con la base de datos. Verifica tu configuración de DATABASE_URL.',
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode <= 599
      ? err.statusCode
      : 500;

  const message =
    err.statusCode && err.message
      ? err.message
      : statusCode >= 500
        ? 'Error interno del servidor.'
        : err.message || 'Solicitud inválida.';

  if (process.env.NODE_ENV !== 'production') {
    console.error('[Error]', err);
  }

  return res.status(statusCode).json({
    error: message,
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};

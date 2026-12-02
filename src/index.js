require('dotenv').config();

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const petRoutes = require('./routes/pet.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'huellas-locales-backend',
    timestamp: new Date().toISOString(),
  });
});

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/pets', petRoutes);

// Ruta no encontrada (404)
app.use((req, res) => {
  res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
});

// Manejador global de errores
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'El cuerpo de la petición no contiene un JSON válido.',
    });
  }

  // Errores comunes de Prisma
  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'Conflicto: ya existe un registro con ese valor único.',
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      error: 'El registro solicitado no existe.',
    });
  }

  if (err.name === 'PrismaClientInitializationError') {
    return res.status(503).json({
      error: 'No se pudo conectar con la base de datos. Verifica tu DATABASE_URL.',
    });
  }

  const statusCode = err.statusCode || 500;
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
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor de Huellas Locales escuchando en http://localhost:${PORT}`);
  });
}

module.exports = app;

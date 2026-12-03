const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { isValidUuid } = require('./validation.middleware');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'No autorizado. Se requiere el encabezado Authorization: Bearer <token>.',
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        error: 'No autorizado. El token está vacío.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        error: 'Error de configuración del servidor: falta JWT_SECRET.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      const message =
        error.name === 'TokenExpiredError'
          ? 'Tu sesión ha expirado. Inicia sesión nuevamente.'
          : 'Token inválido.';
      return res.status(401).json({ error: message });
    }

    if (!decoded || !isValidUuid(decoded.id)) {
      return res.status(401).json({
        error: 'Token inválido: el identificador de usuario no tiene un formato válido.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        error: 'Sesión inválida: la cuenta asociada al token ya no existe.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authMiddleware;

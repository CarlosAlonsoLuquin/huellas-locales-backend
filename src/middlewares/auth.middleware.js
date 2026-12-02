const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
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

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      error: 'Token inválido o expirado.',
    });
  }
};

module.exports = authMiddleware;

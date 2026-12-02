const multer = require('multer');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Almacenamiento estrictamente en memoria (nunca se escriben archivos locales en disco)
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(null, true);
  }
  const error = new Error(
    'Formato de imagen no permitido. Solo se aceptan JPEG, PNG, WEBP o GIF.'
  );
  error.statusCode = 400;
  return cb(error, false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

/**
 * Middleware para recibir una sola imagen en memoria bajo el campo "photo"
 * (o continuar sin error si la petición viene en JSON con "photoUrl").
 */
const uploadSinglePhoto = (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    return next();
  }

  return upload.single('photo')(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: 'La imagen excede el tamaño máximo permitido de 5 MB.',
        });
      }
      return res.status(400).json({
        error: `Error al procesar el archivo: ${err.message}`,
      });
    }

    return res.status(err.statusCode || 400).json({
      error: err.message || 'Archivo inválido.',
    });
  });
};

module.exports = {
  upload,
  uploadSinglePhoto,
};

const prisma = require('../config/prisma');
const { uploadImageBuffer } = require('../config/cloudinary');

const VALID_PET_TYPES = ['PERDIDO', 'ADOPCION'];

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const listPets = async (req, res, next) => {
  try {
    const { type } = req.query;
    const where = {};

    if (type !== undefined && type !== '') {
      const normalizedType = String(type).trim().toUpperCase();
      if (!VALID_PET_TYPES.includes(normalizedType)) {
        return res.status(400).json({
          error: `Parámetro "type" inválido. Valores permitidos: ${VALID_PET_TYPES.join(', ')}.`,
        });
      }
      where.type = normalizedType;
    }

    const pets = await prisma.pet.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    return res.status(200).json({
      count: pets.length,
      pets,
    });
  } catch (error) {
    return next(error);
  }
};

const getPetById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const pet = await prisma.pet.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    if (!pet) {
      return res.status(404).json({
        error: 'Publicación de mascota no encontrada.',
      });
    }

    return res.status(200).json({ pet });
  } catch (error) {
    return next(error);
  }
};

const createPet = async (req, res, next) => {
  try {
    const { name, species, description, type, photoUrl } = req.body || {};

    if (!name || !species || !description || !type) {
      return res.status(400).json({
        error: 'Campos obligatorios faltantes: name, species, description y type.',
      });
    }

    const normalizedType = String(type).trim().toUpperCase();
    if (!VALID_PET_TYPES.includes(normalizedType)) {
      return res.status(400).json({
        error: `El campo "type" debe ser uno de: ${VALID_PET_TYPES.join(', ')}.`,
      });
    }

    let finalPhotoUrl = '';

    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file.buffer);
      finalPhotoUrl = uploaded.secure_url;
    } else if (photoUrl) {
      const candidateUrl = String(photoUrl).trim();

      if (candidateUrl.startsWith('data:')) {
        return res.status(400).json({
          error:
            'No se permite guardar imágenes en Base64. Sube un archivo mediante multipart/form-data o envía una URL segura (https://).',
        });
      }

      if (!isValidHttpUrl(candidateUrl)) {
        return res.status(400).json({
          error: 'El campo "photoUrl" debe ser una URL válida (http:// o https://).',
        });
      }

      finalPhotoUrl = candidateUrl;
    } else {
      return res.status(400).json({
        error:
          'Debes proporcionar una imagen: adjunta un archivo en el campo "photo" o envía "photoUrl".',
      });
    }

    const pet = await prisma.pet.create({
      data: {
        name: String(name).trim(),
        species: String(species).trim(),
        description: String(description).trim(),
        photoUrl: finalPhotoUrl,
        type: normalizedType,
        userId: req.user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    return res.status(201).json({
      message: 'Publicación creada correctamente.',
      pet,
    });
  } catch (error) {
    return next(error);
  }
};

const deletePet = async (req, res, next) => {
  try {
    const { id } = req.params;

    const pet = await prisma.pet.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!pet) {
      return res.status(404).json({
        error: 'Publicación de mascota no encontrada.',
      });
    }

    if (pet.userId !== req.user.id) {
      return res.status(403).json({
        error: 'Prohibido. Solo el autor de la publicación puede eliminarla.',
      });
    }

    await prisma.pet.delete({
      where: { id },
    });

    return res.status(200).json({
      message: 'Publicación eliminada correctamente.',
      id,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listPets,
  getPetById,
  createPet,
  deletePet,
};

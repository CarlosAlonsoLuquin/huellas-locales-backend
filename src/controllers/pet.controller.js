const crypto = require('node:crypto');
const prisma = require('../config/prisma');
const { uploadImageBuffer } = require('../config/cloudinary');

const PET_WITH_PUBLISHER = {
  user: {
    select: {
      id: true,
      name: true,
      phone: true,
    },
  },
};

const normalizeSpaces = (value) => String(value).trim().replace(/\s+/g, ' ');

const normalizeText = (value) => normalizeSpaces(value).toLowerCase();

const computeBufferSha256 = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');

const findDuplicatePet = async ({
  userId,
  name,
  species,
  description,
  type,
  photoUrl,
  photoHash,
}) => {
  // 1. Validar duplicado por archivo de imagen (SHA-256 del buffer)
  if (photoHash) {
    const samePhoto = await prisma.pet.findFirst({
      where: { photoHash },
      select: { id: true },
    });

    if (samePhoto) {
      return { duplicate: true, reason: 'photo', existingId: samePhoto.id };
    }
  } else if (photoUrl) {
    // 2. Validar duplicado por photoUrl idéntico del mismo usuario
    const samePhotoUrl = await prisma.pet.findFirst({
      where: {
        userId,
        photoUrl: { equals: photoUrl.trim(), mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (samePhotoUrl) {
      return {
        duplicate: true,
        reason: 'photoUrl',
        existingId: samePhotoUrl.id,
      };
    }
  }

  // 3. Validar duplicado por contenido normalizado (name, species, type, description)
  const cleanName = normalizeSpaces(name);
  const cleanSpecies = normalizeSpaces(species);
  const normalizedName = cleanName.toLowerCase();
  const normalizedSpecies = cleanSpecies.toLowerCase();
  const normalizedDescription = normalizeText(description);

  const candidates = await prisma.pet.findMany({
    where: {
      type,
      OR: [
        { userId },
        {
          name: { equals: cleanName, mode: 'insensitive' },
          species: { equals: cleanSpecies, mode: 'insensitive' },
        },
      ],
    },
    select: {
      id: true,
      name: true,
      species: true,
      description: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const sameContent = candidates.find(
    (pet) =>
      normalizeText(pet.name) === normalizedName &&
      normalizeText(pet.species) === normalizedSpecies &&
      normalizeText(pet.description) === normalizedDescription
  );

  if (sameContent) {
    return { duplicate: true, reason: 'content', existingId: sameContent.id };
  }

  return { duplicate: false };
};

const listPets = async (req, res, next) => {
  try {
    const { type } = req.query;
    const where = {};

    if (type) {
      where.type = type;
    }

    const pets = await prisma.pet.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      omit: { photoHash: true },
      include: PET_WITH_PUBLISHER,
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
      omit: { photoHash: true },
      include: PET_WITH_PUBLISHER,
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
    const { name, species, description, type, photoUrl } = req.body;
    const cleanName = normalizeSpaces(name);
    const cleanSpecies = normalizeSpaces(species);
    const cleanDescription = normalizeSpaces(description);
    const photoHash = req.file ? computeBufferSha256(req.file.buffer) : null;

    const duplicateCheck = await findDuplicatePet({
      userId: req.user.id,
      name: cleanName,
      species: cleanSpecies,
      description: cleanDescription,
      type,
      photoUrl,
      photoHash,
    });

    if (duplicateCheck.duplicate) {
      const message =
        duplicateCheck.reason === 'photo' ||
        duplicateCheck.reason === 'photoUrl'
          ? 'Ya existe una publicación idéntica registrada recientemente con la misma imagen.'
          : 'Ya existe una publicación idéntica registrada recientemente.';
      return res.status(409).json({ error: message });
    }

    let finalPhotoUrl = photoUrl;

    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file.buffer);
      finalPhotoUrl = uploaded.secure_url;
    }

    const pet = await prisma.pet.create({
      data: {
        name: cleanName,
        species: cleanSpecies,
        description: cleanDescription,
        photoUrl: finalPhotoUrl,
        photoHash,
        type,
        userId: req.user.id,
      },
      omit: { photoHash: true },
      include: PET_WITH_PUBLISHER,
    });

    return res.status(201).json({
      message: 'Publicación creada correctamente.',
      pet,
    });
  } catch (error) {
    return next(error);
  }
};

const updatePet = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingPet = await prisma.pet.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!existingPet) {
      return res.status(404).json({
        error: 'Publicación de mascota no encontrada.',
      });
    }

    if (existingPet.userId !== req.user.id) {
      return res.status(403).json({
        error: 'Prohibido. Solo el autor de la publicación puede editarla.',
      });
    }

    const data = { ...req.body };
    if (data.name) data.name = normalizeSpaces(data.name);
    if (data.species) data.species = normalizeSpaces(data.species);
    if (data.description) data.description = normalizeSpaces(data.description);

    if (req.file) {
      const newPhotoHash = computeBufferSha256(req.file.buffer);
      const duplicatePhoto = await prisma.pet.findFirst({
        where: {
          photoHash: newPhotoHash,
          id: { not: id },
        },
        select: { id: true },
      });

      if (duplicatePhoto) {
        return res.status(409).json({
          error:
            'Ya existe una publicación idéntica registrada recientemente con la misma imagen.',
        });
      }

      const uploaded = await uploadImageBuffer(req.file.buffer);
      data.photoUrl = uploaded.secure_url;
      data.photoHash = newPhotoHash;
    } else if (data.photoUrl) {
      data.photoHash = null;
    }

    const pet = await prisma.pet.update({
      where: { id },
      data,
      omit: { photoHash: true },
      include: PET_WITH_PUBLISHER,
    });

    return res.status(200).json({
      message: 'Publicación actualizada correctamente.',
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
  updatePet,
  deletePet,
};

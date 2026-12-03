const VALID_PET_TYPES = ['PERDIDO', 'ADOPCION'];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/;
const PHONE_DIGITS_REGEX = /^\d+$/;

const MAX_NAME_LENGTH = 25;
const MIN_PHONE_LENGTH = 7;
const MAX_PHONE_LENGTH = 15;
const MIN_DESCRIPTION_LENGTH = 3;
const MAX_DESCRIPTION_LENGTH = 200;

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const isValidUuid = (value) =>
  typeof value === 'string' && UUID_REGEX.test(value.trim());

const isValidEmail = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length <= 254 && EMAIL_REGEX.test(trimmed);
};

const isValidName = (value, minLength = 1) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    trimmed.length >= minLength &&
    trimmed.length <= MAX_NAME_LENGTH &&
    NAME_REGEX.test(trimmed)
  );
};

const isValidPhone = (value) => {
  if (typeof value !== 'string') return false;
  return (
    PHONE_DIGITS_REGEX.test(value) &&
    value.length >= MIN_PHONE_LENGTH &&
    value.length <= MAX_PHONE_LENGTH
  );
};

const isValidHttpUrl = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const sendValidationError = (res, details) => {
  const firstMessage =
    details[0]?.message || 'Los datos enviados no son válidos.';
  return res.status(400).json({
    error: firstMessage,
    details,
  });
};

const validateNameField = (name, errors, { minLength = 1, required = true } = {}) => {
  if (!isNonEmptyString(name)) {
    errors.push({
      field: 'name',
      message: required
        ? 'El campo "name" es obligatorio y debe ser un texto no vacío.'
        : 'El campo "name" debe ser un texto no vacío.',
    });
    return null;
  }

  const trimmed = name.trim();

  if (trimmed.length > MAX_NAME_LENGTH) {
    errors.push({
      field: 'name',
      message: `El campo "name" no puede exceder los ${MAX_NAME_LENGTH} caracteres.`,
    });
    return null;
  }

  if (trimmed.length < minLength) {
    errors.push({
      field: 'name',
      message: `El campo "name" debe tener al menos ${minLength} caracteres.`,
    });
    return null;
  }

  if (!NAME_REGEX.test(trimmed)) {
    errors.push({
      field: 'name',
      message:
        'El campo "name" solo puede contener letras y espacios (sin números ni símbolos).',
    });
    return null;
  }

  return trimmed;
};

const validateRegister = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return sendValidationError(res, [
      {
        field: 'body',
        message: 'El cuerpo de la petición debe ser un objeto JSON válido.',
      },
    ]);
  }

  const { name, email, password, phone } = req.body;
  const errors = [];

  const sanitizedName = validateNameField(name, errors, {
    minLength: 2,
    required: true,
  });

  if (typeof email !== 'string' || email.trim().length === 0) {
    errors.push({
      field: 'email',
      message: 'El campo "email" es obligatorio y debe ser un texto no vacío.',
    });
  } else if (!isValidEmail(email)) {
    errors.push({
      field: 'email',
      message: 'El correo electrónico no tiene un formato válido.',
    });
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.push({
      field: 'password',
      message: 'El campo "password" es obligatorio y debe ser un texto.',
    });
  } else if (password.trim().length === 0) {
    errors.push({
      field: 'password',
      message: 'La contraseña no puede contener únicamente espacios en blanco.',
    });
  } else if (password.length < 6 || password.length > 128) {
    errors.push({
      field: 'password',
      message: 'La contraseña debe tener entre 6 y 128 caracteres.',
    });
  }

  if (typeof phone !== 'string' || phone.length === 0) {
    errors.push({
      field: 'phone',
      message: 'El campo "phone" es obligatorio y debe contener solo dígitos numéricos.',
    });
  } else if (!PHONE_DIGITS_REGEX.test(phone)) {
    errors.push({
      field: 'phone',
      message:
        'El campo "phone" solo puede contener dígitos numéricos (sin letras, espacios ni símbolos).',
    });
  } else if (phone.length < MIN_PHONE_LENGTH || phone.length > MAX_PHONE_LENGTH) {
    errors.push({
      field: 'phone',
      message: `El campo "phone" debe tener entre ${MIN_PHONE_LENGTH} y ${MAX_PHONE_LENGTH} dígitos numéricos.`,
    });
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  req.body = {
    name: sanitizedName,
    email: email.trim().toLowerCase(),
    password,
    phone,
  };

  return next();
};

const validateLogin = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return sendValidationError(res, [
      {
        field: 'body',
        message: 'El cuerpo de la petición debe ser un objeto JSON válido.',
      },
    ]);
  }

  const { email, password } = req.body;
  const errors = [];

  if (typeof email !== 'string' || email.trim().length === 0) {
    errors.push({
      field: 'email',
      message: 'El campo "email" es obligatorio.',
    });
  } else if (!isValidEmail(email)) {
    errors.push({
      field: 'email',
      message: 'El correo electrónico no tiene un formato válido.',
    });
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.push({
      field: 'password',
      message: 'El campo "password" es obligatorio.',
    });
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  req.body = {
    email: email.trim().toLowerCase(),
    password,
  };

  return next();
};

const validateListPetsQuery = (req, res, next) => {
  const { type } = req.query;

  if (type === undefined || type === '') {
    return next();
  }

  if (typeof type !== 'string') {
    return sendValidationError(res, [
      {
        field: 'type',
        message: `El parámetro de consulta "type" debe ser un único texto (${VALID_PET_TYPES.join(' o ')}).`,
      },
    ]);
  }

  const normalizedType = type.trim().toUpperCase();
  if (!VALID_PET_TYPES.includes(normalizedType)) {
    return sendValidationError(res, [
      {
        field: 'type',
        message: `Parámetro "type" inválido. Valores permitidos: ${VALID_PET_TYPES.join(', ')}.`,
      },
    ]);
  }

  req.query.type = normalizedType;
  return next();
};

const validatePetIdParam = (req, res, next) => {
  const { id } = req.params;

  if (!isValidUuid(id)) {
    return sendValidationError(res, [
      {
        field: 'id',
        message: 'El parámetro "id" debe ser un UUID válido.',
      },
    ]);
  }

  req.params.id = id.trim();
  return next();
};

const validatePhotoUrlField = (photoUrl, errors) => {
  if (typeof photoUrl !== 'string' || photoUrl.trim().length === 0) {
    errors.push({
      field: 'photoUrl',
      message: 'El campo "photoUrl" debe ser una URL de texto no vacía.',
    });
    return null;
  }

  const candidateUrl = photoUrl.trim();

  if (candidateUrl.toLowerCase().startsWith('data:')) {
    errors.push({
      field: 'photoUrl',
      message:
        'No se permite guardar imágenes en Base64. Sube un archivo mediante multipart/form-data o envía una URL segura (https://).',
    });
    return null;
  }

  if (!isValidHttpUrl(candidateUrl)) {
    errors.push({
      field: 'photoUrl',
      message:
        'El campo "photoUrl" debe ser una URL válida que inicie con http:// o https://.',
    });
    return null;
  }

  return candidateUrl;
};

const validateCreatePet = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return sendValidationError(res, [
      {
        field: 'body',
        message: 'El cuerpo de la petición debe ser un objeto válido.',
      },
    ]);
  }

  const { name, species, description, type, photoUrl } = req.body;
  const errors = [];

  const sanitizedName = validateNameField(name, errors, {
    minLength: 1,
    required: true,
  });

  if (!isNonEmptyString(species)) {
    errors.push({
      field: 'species',
      message:
        'El campo "species" es obligatorio y debe ser un texto no vacío.',
    });
  } else if (species.trim().length < 2 || species.trim().length > 60) {
    errors.push({
      field: 'species',
      message: 'El campo "species" debe tener entre 2 y 60 caracteres.',
    });
  }

  if (!isNonEmptyString(description)) {
    errors.push({
      field: 'description',
      message:
        'El campo "description" es obligatorio y debe ser un texto no vacío.',
    });
  } else if (description.trim().length > MAX_DESCRIPTION_LENGTH) {
    errors.push({
      field: 'description',
      message: `El campo "description" no puede exceder los ${MAX_DESCRIPTION_LENGTH} caracteres.`,
    });
  } else if (description.trim().length < MIN_DESCRIPTION_LENGTH) {
    errors.push({
      field: 'description',
      message: `El campo "description" debe tener al menos ${MIN_DESCRIPTION_LENGTH} caracteres.`,
    });
  }

  let normalizedType = null;
  if (!isNonEmptyString(type)) {
    errors.push({
      field: 'type',
      message: `El campo "type" es obligatorio (${VALID_PET_TYPES.join(' o ')}).`,
    });
  } else {
    normalizedType = type.trim().toUpperCase();
    if (!VALID_PET_TYPES.includes(normalizedType)) {
      errors.push({
        field: 'type',
        message: `El campo "type" debe ser uno de: ${VALID_PET_TYPES.join(', ')}.`,
      });
    }
  }

  let sanitizedPhotoUrl = undefined;
  if (!req.file) {
    if (photoUrl === undefined || photoUrl === null || photoUrl === '') {
      errors.push({
        field: 'photo',
        message:
          'Debes proporcionar una imagen: adjunta un archivo en el campo "photo" o envía "photoUrl".',
      });
    } else {
      sanitizedPhotoUrl = validatePhotoUrlField(photoUrl, errors);
    }
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  req.body = {
    name: sanitizedName,
    species: species.trim(),
    description: description.trim(),
    type: normalizedType,
    ...(sanitizedPhotoUrl ? { photoUrl: sanitizedPhotoUrl } : {}),
  };

  return next();
};

const validateUpdatePet = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return sendValidationError(res, [
      {
        field: 'body',
        message: 'El cuerpo de la petición debe ser un objeto válido.',
      },
    ]);
  }

  const { name, species, description, type, photoUrl } = req.body;
  const errors = [];
  const updateData = {};

  if (name !== undefined) {
    const sanitizedName = validateNameField(name, errors, {
      minLength: 1,
      required: false,
    });
    if (sanitizedName) {
      updateData.name = sanitizedName;
    }
  }

  if (species !== undefined) {
    if (!isNonEmptyString(species)) {
      errors.push({
        field: 'species',
        message: 'El campo "species" debe ser un texto no vacío.',
      });
    } else if (species.trim().length < 2 || species.trim().length > 60) {
      errors.push({
        field: 'species',
        message: 'El campo "species" debe tener entre 2 y 60 caracteres.',
      });
    } else {
      updateData.species = species.trim();
    }
  }

  if (description !== undefined) {
    if (!isNonEmptyString(description)) {
      errors.push({
        field: 'description',
        message: 'El campo "description" debe ser un texto no vacío.',
      });
    } else if (description.trim().length > MAX_DESCRIPTION_LENGTH) {
      errors.push({
        field: 'description',
        message: `El campo "description" no puede exceder los ${MAX_DESCRIPTION_LENGTH} caracteres.`,
      });
    } else if (description.trim().length < MIN_DESCRIPTION_LENGTH) {
      errors.push({
        field: 'description',
        message: `El campo "description" debe tener al menos ${MIN_DESCRIPTION_LENGTH} caracteres.`,
      });
    } else {
      updateData.description = description.trim();
    }
  }

  if (type !== undefined) {
    if (!isNonEmptyString(type)) {
      errors.push({
        field: 'type',
        message: `El campo "type" debe ser uno de: ${VALID_PET_TYPES.join(', ')}.`,
      });
    } else {
      const normalizedType = type.trim().toUpperCase();
      if (!VALID_PET_TYPES.includes(normalizedType)) {
        errors.push({
          field: 'type',
          message: `El campo "type" debe ser uno de: ${VALID_PET_TYPES.join(', ')}.`,
        });
      } else {
        updateData.type = normalizedType;
      }
    }
  }

  if (!req.file && photoUrl !== undefined) {
    const validatedUrl = validatePhotoUrlField(photoUrl, errors);
    if (validatedUrl) {
      updateData.photoUrl = validatedUrl;
    }
  }

  if (
    errors.length === 0 &&
    !req.file &&
    Object.keys(updateData).length === 0
  ) {
    errors.push({
      field: 'body',
      message:
        'Debes enviar al menos un campo válido para actualizar: name, species, description, type, photoUrl o photo.',
    });
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  req.body = updateData;
  return next();
};

module.exports = {
  VALID_PET_TYPES,
  isValidName,
  isValidUuid,
  isValidEmail,
  isValidPhone,
  isValidHttpUrl,
  validateRegister,
  validateLogin,
  validateListPetsQuery,
  validatePetIdParam,
  validateCreatePet,
  validateUpdatePet,
};

const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const { uploadSinglePhoto } = require('../middlewares/upload.middleware');
const {
  validateListPetsQuery,
  validatePetIdParam,
  validateCreatePet,
  validateUpdatePet,
} = require('../middlewares/validation.middleware');
const {
  listPets,
  getPetById,
  createPet,
  updatePet,
  deletePet,
} = require('../controllers/pet.controller');

const router = express.Router();

router.get('/', validateListPetsQuery, listPets);
router.get('/:id', validatePetIdParam, getPetById);
router.post('/', authMiddleware, uploadSinglePhoto, validateCreatePet, createPet);
router.put(
  '/:id',
  authMiddleware,
  validatePetIdParam,
  uploadSinglePhoto,
  validateUpdatePet,
  updatePet
);
router.patch(
  '/:id',
  authMiddleware,
  validatePetIdParam,
  uploadSinglePhoto,
  validateUpdatePet,
  updatePet
);
router.delete('/:id', authMiddleware, validatePetIdParam, deletePet);

module.exports = router;

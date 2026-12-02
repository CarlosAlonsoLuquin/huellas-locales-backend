const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const { uploadSinglePhoto } = require('../middlewares/upload.middleware');
const {
  listPets,
  getPetById,
  createPet,
  deletePet,
} = require('../controllers/pet.controller');

const router = express.Router();

router.get('/', listPets);
router.get('/:id', getPetById);
router.post('/', authMiddleware, uploadSinglePhoto, createPet);
router.delete('/:id', authMiddleware, deletePet);

module.exports = router;

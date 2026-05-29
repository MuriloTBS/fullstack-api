const router = require("express").Router();
const {
  getAll,
  getById,
  create,
  update,
  remove,
} = require("../controllers/clothingBrands.controller");
const { authenticate } = require("../middlewares/auth");
const { body } = require("express-validator");
const validate = require("../middlewares/validate");

/**
 * @swagger
 * tags:
 *   name: Clothing Brands
 *   description: CRUD de Marcas de Roupa (NoSQL - MongoDB)
 *
 * components:
 *   schemas:
 *     ClothingBrand:
 *       type: object
 *       required: [name, country, foundedYear, category]
 *       properties:
 *         _id:
 *           type: string
 *         name:
 *           type: string
 *           example: Nike
 *         country:
 *           type: string
 *           example: EUA
 *         foundedYear:
 *           type: integer
 *           example: 1964
 *         category:
 *           type: string
 *           enum: [luxury, casual, sport, fashion, streetwear]
 *           example: sport
 */

const brandValidation = [
  body("name").trim().notEmpty().withMessage("Nome é obrigatório").isLength({ max: 100 }),
  body("country").trim().notEmpty().withMessage("País é obrigatório").isLength({ max: 100 }),
  body("foundedYear")
    .isInt({ min: 1800, max: new Date().getFullYear() })
    .withMessage("Ano de fundação inválido"),
  body("category")
    .isIn(["luxury", "casual", "sport", "fashion", "streetwear"])
    .withMessage("Categoria inválida"),
];

/**
 * @swagger
 * /clothing-brands:
 *   get:
 *     summary: Lista todas as marcas de roupa
 *     tags: [Clothing Brands]
 *     responses:
 *       200:
 *         description: Lista de marcas
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ClothingBrand'
 */
router.get("/", getAll);

/**
 * @swagger
 * /clothing-brands/{id}:
 *   get:
 *     summary: Busca marca por ID
 *     tags: [Clothing Brands]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Dados da marca
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ClothingBrand'
 *       404:
 *         description: Marca não encontrada
 */
router.get("/:id", getById);

/**
 * @swagger
 * /clothing-brands:
 *   post:
 *     summary: Cria uma nova marca de roupa
 *     tags: [Clothing Brands]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ClothingBrand'
 *     responses:
 *       201:
 *         description: Marca criada
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autenticado
 */
router.post("/", authenticate, brandValidation, validate, create);

/**
 * @swagger
 * /clothing-brands/{id}:
 *   put:
 *     summary: Atualiza marca por ID
 *     tags: [Clothing Brands]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ClothingBrand'
 *     responses:
 *       200:
 *         description: Marca atualizada
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Marca não encontrada
 */
router.put("/:id", authenticate, brandValidation, validate, update);

/**
 * @swagger
 * /clothing-brands/{id}:
 *   delete:
 *     summary: Remove marca por ID
 *     tags: [Clothing Brands]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Marca removida
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Marca não encontrada
 */
router.delete("/:id", authenticate, remove);

module.exports = router;

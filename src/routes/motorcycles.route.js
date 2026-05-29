const router = require("express").Router();
const {
  getAll,
  getById,
  create,
  update,
  remove,
} = require("../controllers/motorcycles.controller");
const { authenticate } = require("../middlewares/auth");
const { body } = require("express-validator");
const validate = require("../middlewares/validate");

/**
 * @swagger
 * tags:
 *   name: Motorcycles
 *   description: CRUD de Motos (NoSQL - MongoDB)
 *
 * components:
 *   schemas:
 *     Motorcycle:
 *       type: object
 *       required: [brand, model, year, engine, price]
 *       properties:
 *         _id:
 *           type: string
 *         brand:
 *           type: string
 *           example: Honda
 *         model:
 *           type: string
 *           example: CB 500F
 *         year:
 *           type: integer
 *           example: 2022
 *         engine:
 *           type: string
 *           example: 500cc
 *         price:
 *           type: number
 *           example: 35000
 */

const motoValidation = [
  body("brand").trim().notEmpty().withMessage("Marca é obrigatória").isLength({ max: 100 }),
  body("model").trim().notEmpty().withMessage("Modelo é obrigatório").isLength({ max: 100 }),
  body("year").isInt({ min: 1900, max: new Date().getFullYear() + 1 }).withMessage("Ano inválido"),
  body("engine").trim().notEmpty().withMessage("Motor é obrigatório").isLength({ max: 50 }),
  body("price").isFloat({ min: 0 }).withMessage("Preço deve ser maior ou igual a zero"),
];

/**
 * @swagger
 * /motorcycles:
 *   get:
 *     summary: Lista todas as motos
 *     tags: [Motorcycles]
 *     responses:
 *       200:
 *         description: Lista de motos
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Motorcycle'
 */
router.get("/", getAll);

/**
 * @swagger
 * /motorcycles/{id}:
 *   get:
 *     summary: Busca moto por ID
 *     tags: [Motorcycles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Dados da moto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Motorcycle'
 *       404:
 *         description: Moto não encontrada
 */
router.get("/:id", getById);

/**
 * @swagger
 * /motorcycles:
 *   post:
 *     summary: Cria uma nova moto
 *     tags: [Motorcycles]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Motorcycle'
 *     responses:
 *       201:
 *         description: Moto criada
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autenticado
 */
router.post("/", authenticate, motoValidation, validate, create);

/**
 * @swagger
 * /motorcycles/{id}:
 *   put:
 *     summary: Atualiza moto por ID
 *     tags: [Motorcycles]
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
 *             $ref: '#/components/schemas/Motorcycle'
 *     responses:
 *       200:
 *         description: Moto atualizada
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Moto não encontrada
 */
router.put("/:id", authenticate, motoValidation, validate, update);

/**
 * @swagger
 * /motorcycles/{id}:
 *   delete:
 *     summary: Remove moto por ID
 *     tags: [Motorcycles]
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
 *         description: Moto removida
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Moto não encontrada
 */
router.delete("/:id", authenticate, remove);

module.exports = router;

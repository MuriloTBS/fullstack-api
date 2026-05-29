const router = require("express").Router();
const { getAll, getById, create, update, remove } = require("../controllers/cars.controller");
const { authenticate } = require("../middlewares/auth");
const { body } = require("express-validator");
const validate = require("../middlewares/validate");

/**
 * @swagger
 * tags:
 *   name: Cars
 *   description: CRUD de Carros (NoSQL - MongoDB)
 *
 * components:
 *   schemas:
 *     Car:
 *       type: object
 *       required: [brand, model, year, color, price]
 *       properties:
 *         _id:
 *           type: string
 *         brand:
 *           type: string
 *           example: Toyota
 *         model:
 *           type: string
 *           example: Corolla
 *         year:
 *           type: integer
 *           example: 2023
 *         color:
 *           type: string
 *           example: Branco
 *         price:
 *           type: number
 *           example: 120000
 *         createdAt:
 *           type: string
 *           format: date-time
 */

const carValidation = [
  body("brand").trim().notEmpty().withMessage("Marca é obrigatória").isLength({ max: 100 }),
  body("model").trim().notEmpty().withMessage("Modelo é obrigatório").isLength({ max: 100 }),
  body("year").isInt({ min: 1900, max: new Date().getFullYear() + 1 }).withMessage("Ano inválido"),
  body("color").trim().notEmpty().withMessage("Cor é obrigatória").isLength({ max: 50 }),
  body("price").isFloat({ min: 0 }).withMessage("Preço deve ser maior ou igual a zero"),
];

/**
 * @swagger
 * /cars:
 *   get:
 *     summary: Lista todos os carros
 *     tags: [Cars]
 *     responses:
 *       200:
 *         description: Lista de carros
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Car'
 */
router.get("/", getAll);

/**
 * @swagger
 * /cars/{id}:
 *   get:
 *     summary: Busca carro por ID
 *     tags: [Cars]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Dados do carro
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Car'
 *       404:
 *         description: Carro não encontrado
 */
router.get("/:id", getById);

/**
 * @swagger
 * /cars:
 *   post:
 *     summary: Cria um novo carro
 *     tags: [Cars]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Car'
 *     responses:
 *       201:
 *         description: Carro criado
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autenticado
 */
router.post("/", authenticate, carValidation, validate, create);

/**
 * @swagger
 * /cars/{id}:
 *   put:
 *     summary: Atualiza carro por ID
 *     tags: [Cars]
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
 *             $ref: '#/components/schemas/Car'
 *     responses:
 *       200:
 *         description: Carro atualizado
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Carro não encontrado
 */
router.put("/:id", authenticate, carValidation, validate, update);

/**
 * @swagger
 * /cars/{id}:
 *   delete:
 *     summary: Remove carro por ID
 *     tags: [Cars]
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
 *         description: Carro removido
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Carro não encontrado
 */
router.delete("/:id", authenticate, remove);

module.exports = router;

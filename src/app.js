const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const { generalLimiter } = require("./middlewares/rateLimiter");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");

const authRouter = require("./routes/auth.route");
const usersRouter = require("./routes/users.route");
const carsRouter = require("./routes/cars.route");
const motorcyclesRouter = require("./routes/motorcycles.route");
const clothingBrandsRouter = require("./routes/clothingBrands.route");

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || "*" }));
if (process.env.NODE_ENV !== "test") app.use(morgan("combined"));
app.use(express.json({ limit: "10kb" }));
app.use(generalLimiter);

app.use("/auth", authRouter);
app.use("/users", usersRouter);
app.use("/cars", carsRouter);
app.use("/motorcycles", motorcyclesRouter);
app.use("/clothing-brands", clothingBrandsRouter);
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use((_req, res) => res.status(404).json({ error: "Rota não encontrada" }));

// Centralized error handler — classifies every error type in one place
app.use((err, _req, res, _next) => {
  if (err.name === "CastError") return res.status(400).json({ error: "ID inválido" });
  if (err.name === "ValidationError") return res.status(400).json({ error: err.message });
  if (err.code === "23505") return res.status(409).json({ error: "Email já cadastrado" });
  if (err.isOperational) return res.status(err.statusCode).json({ error: err.message });

  console.error(err);
  res.status(500).json({ error: "Erro interno do servidor" });
});

module.exports = app;

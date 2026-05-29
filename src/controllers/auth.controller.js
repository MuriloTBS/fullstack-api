const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/postgres");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/AppError");

const register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;

  const { rows } = await db.query("SELECT id FROM users WHERE email = $1", [email]);
  if (rows.length > 0) throw new AppError("Email já cadastrado", 409);

  const hashedPassword = await bcrypt.hash(password, 12);
  const result = await db.query(
    "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, role, created_at",
    [name, email, hashedPassword]
  );

  res.status(201).json({ user: result.rows[0] });
});

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [email]);
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError("Credenciais inválidas", 401);
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

module.exports = { register, login };

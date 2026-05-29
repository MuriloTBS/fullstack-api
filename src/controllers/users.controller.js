const bcrypt = require("bcryptjs");
const db = require("../config/postgres");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/AppError");

const assertOwnerOrAdmin = (req, targetId) => {
  if (req.user.role !== "admin" && req.user.id !== parseInt(targetId)) {
    throw new AppError("Acesso negado", 403);
  }
};

const getAll = catchAsync(async (_req, res) => {
  const { rows } = await db.query(
    "SELECT id, name, email, role, created_at FROM users ORDER BY id"
  );
  res.json(rows);
});

const getById = catchAsync(async (req, res) => {
  assertOwnerOrAdmin(req, req.params.id);

  const { rows } = await db.query(
    "SELECT id, name, email, role, created_at FROM users WHERE id = $1",
    [req.params.id]
  );
  if (!rows.length) throw new AppError("Usuário não encontrado", 404);

  res.json(rows[0]);
});

const update = catchAsync(async (req, res) => {
  const { id } = req.params;
  assertOwnerOrAdmin(req, id);

  const { name, email, password } = req.body;

  let query, params;
  if (password) {
    const hashedPassword = await bcrypt.hash(password, 12);
    query =
      "UPDATE users SET name=$1, email=$2, password=$3, updated_at=NOW() WHERE id=$4 RETURNING id, name, email, role";
    params = [name, email, hashedPassword, id];
  } else {
    query =
      "UPDATE users SET name=$1, email=$2, updated_at=NOW() WHERE id=$3 RETURNING id, name, email, role";
    params = [name, email, id];
  }

  const { rows } = await db.query(query, params);
  if (!rows.length) throw new AppError("Usuário não encontrado", 404);

  res.json(rows[0]);
});

const remove = catchAsync(async (req, res) => {
  const { rows } = await db.query(
    "DELETE FROM users WHERE id=$1 RETURNING id",
    [req.params.id]
  );
  if (!rows.length) throw new AppError("Usuário não encontrado", 404);

  res.status(204).send();
});

module.exports = { getAll, getById, update, remove };

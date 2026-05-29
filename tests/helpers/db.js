const db = require("../../src/config/postgres");

const CREATE_USERS_TABLE = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
  )
`;

const createTables = () => db.query(CREATE_USERS_TABLE);

const clearUsers = () => db.query("TRUNCATE users RESTART IDENTITY CASCADE");

const makeAdmin = (email) =>
  db.query("UPDATE users SET role = 'admin' WHERE email = $1", [email]);

module.exports = { createTables, clearUsers, makeAdmin };

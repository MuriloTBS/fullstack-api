const request = require("supertest");
const app = require("../src/app");
const { connect, close } = require("../src/config/mongodb");
const { createTables, clearUsers, makeAdmin } = require("./helpers/db");

let userToken;
let adminToken;
let userId;
let adminId;

beforeAll(async () => {
  await connect();
  await createTables();
  await clearUsers();

  // Cria usuário comum
  const regUser = await request(app).post("/auth/register").send({
    name: "Usuário Comum",
    email: "usuario@test.com",
    password: "Senha@123",
  });
  userId = regUser.body.user.id;

  const loginUser = await request(app).post("/auth/login").send({
    email: "usuario@test.com",
    password: "Senha@123",
  });
  userToken = loginUser.body.token;

  // Cria admin
  const regAdmin = await request(app).post("/auth/register").send({
    name: "Admin",
    email: "admin@test.com",
    password: "Admin@123",
  });
  adminId = regAdmin.body.user.id;
  await makeAdmin("admin@test.com");

  const loginAdmin = await request(app).post("/auth/login").send({
    email: "admin@test.com",
    password: "Admin@123",
  });
  adminToken = loginAdmin.body.token;
});

afterAll(async () => {
  await clearUsers();
  await close();
});

describe("GET /users", () => {
  it("deve retornar 401 sem token", async () => {
    const res = await request(app).get("/users");
    expect(res.status).toBe(401);
  });

  it("deve retornar 403 para usuário comum", async () => {
    const res = await request(app)
      .get("/users")
      .set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it("deve retornar lista de usuários para admin", async () => {
    const res = await request(app)
      .get("/users")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).not.toHaveProperty("password");
  });
});

describe("GET /users/:id", () => {
  it("deve retornar 401 sem token", async () => {
    const res = await request(app).get(`/users/${userId}`);
    expect(res.status).toBe(401);
  });

  it("deve retornar os dados do próprio usuário", async () => {
    const res = await request(app)
      .get(`/users/${userId}`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(userId);
    expect(res.body).not.toHaveProperty("password");
  });

  it("deve retornar 403 ao acessar perfil de outro usuário sem ser admin", async () => {
    const res = await request(app)
      .get(`/users/${adminId}`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it("admin pode acessar qualquer perfil", async () => {
    const res = await request(app)
      .get(`/users/${userId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app)
      .get("/users/99999")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});

describe("PUT /users/:id", () => {
  it("deve atualizar o próprio perfil", async () => {
    const res = await request(app)
      .put(`/users/${userId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Novo Nome", email: "usuario@test.com" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Novo Nome");
  });

  it("deve retornar 403 ao tentar atualizar outro usuário sem ser admin", async () => {
    const res = await request(app)
      .put(`/users/${adminId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Hack", email: "hack@test.com" });
    expect(res.status).toBe(403);
  });

  it("deve retornar 401 sem token", async () => {
    const res = await request(app)
      .put(`/users/${userId}`)
      .send({ name: "Sem Token", email: "semtoken@test.com" });
    expect(res.status).toBe(401);
  });

  it("deve retornar 400 para dados inválidos", async () => {
    const res = await request(app)
      .put(`/users/${userId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "", email: "invalido" });
    expect(res.status).toBe(400);
  });
});

describe("DELETE /users/:id", () => {
  it("deve retornar 403 para usuário comum", async () => {
    const res = await request(app)
      .delete(`/users/${adminId}`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it("deve retornar 401 sem token", async () => {
    const res = await request(app).delete(`/users/${userId}`);
    expect(res.status).toBe(401);
  });

  it("admin deve deletar usuário com sucesso", async () => {
    // Cria um usuário para deletar
    const reg = await request(app).post("/auth/register").send({
      name: "Para Deletar",
      email: "deletar@test.com",
      password: "Senha@123",
    });
    const deleteId = reg.body.user.id;

    const res = await request(app)
      .delete(`/users/${deleteId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(204);
  });

  it("deve retornar 404 ao deletar usuário inexistente", async () => {
    const res = await request(app)
      .delete("/users/99999")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});

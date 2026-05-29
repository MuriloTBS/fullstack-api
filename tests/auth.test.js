const request = require("supertest");
const app = require("../src/app");
const { connect, close } = require("../src/config/mongodb");
const { createTables, clearUsers } = require("./helpers/db");

beforeAll(async () => {
  await connect();
  await createTables();
  await clearUsers();
});

afterAll(async () => {
  await clearUsers();
  await close();
});

describe("POST /auth/register", () => {
  it("deve registrar um novo usuário com sucesso", async () => {
    const res = await request(app).post("/auth/register").send({
      name: "João Silva",
      email: "joao@test.com",
      password: "Senha@123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toHaveProperty("id");
    expect(res.body.user.email).toBe("joao@test.com");
    expect(res.body.user).not.toHaveProperty("password");
  });

  it("deve retornar 409 para email duplicado", async () => {
    await request(app).post("/auth/register").send({
      name: "Duplicado",
      email: "duplicado@test.com",
      password: "Senha@123",
    });

    const res = await request(app).post("/auth/register").send({
      name: "Duplicado 2",
      email: "duplicado@test.com",
      password: "Senha@123",
    });

    expect(res.status).toBe(409);
    expect(res.body).toHaveProperty("error");
  });

  it("deve retornar 400 para email inválido", async () => {
    const res = await request(app).post("/auth/register").send({
      name: "Teste",
      email: "email-invalido",
      password: "Senha@123",
    });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors");
  });

  it("deve retornar 400 para senha fraca (menos de 8 caracteres)", async () => {
    const res = await request(app).post("/auth/register").send({
      name: "Teste",
      email: "fraco@test.com",
      password: "123",
    });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors");
  });

  it("deve retornar 400 quando nome está vazio", async () => {
    const res = await request(app).post("/auth/register").send({
      name: "",
      email: "semname@test.com",
      password: "Senha@123",
    });

    expect(res.status).toBe(400);
  });
});

describe("POST /auth/login", () => {
  beforeAll(async () => {
    await request(app).post("/auth/register").send({
      name: "Login User",
      email: "login@test.com",
      password: "Senha@123",
    });
  });

  it("deve retornar token JWT para credenciais válidas", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "login@test.com",
      password: "Senha@123",
    });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("token");
    expect(res.body).toHaveProperty("user");
    expect(res.body.user).not.toHaveProperty("password");
  });

  it("deve retornar 401 para senha incorreta", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "login@test.com",
      password: "SenhaErrada@123",
    });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("error");
  });

  it("deve retornar 401 para email não cadastrado", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "naoexiste@test.com",
      password: "Senha@123",
    });

    expect(res.status).toBe(401);
  });

  it("deve retornar 400 para email inválido no login", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "invalido",
      password: "Senha@123",
    });

    expect(res.status).toBe(400);
  });
});

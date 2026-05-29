const request = require("supertest");
const app = require("../src/app");
const { connect, close } = require("../src/config/mongodb");
const Motorcycle = require("../src/models/Motorcycle");
const { createTables, clearUsers } = require("./helpers/db");

let token;

const motoData = {
  brand: "Honda",
  model: "CB 500F",
  year: 2022,
  engine: "500cc",
  price: 35000,
};

beforeAll(async () => {
  await connect();
  await createTables();
  await clearUsers();

  await request(app).post("/auth/register").send({
    name: "Moto Tester",
    email: "motos@test.com",
    password: "Senha@123",
  });
  const res = await request(app).post("/auth/login").send({
    email: "motos@test.com",
    password: "Senha@123",
  });
  token = res.body.token;
});

afterAll(async () => {
  await Motorcycle.deleteMany({});
  await clearUsers();
  await close();
});

beforeEach(async () => {
  await Motorcycle.deleteMany({});
});

describe("POST /motorcycles", () => {
  it("deve criar uma moto com sucesso", async () => {
    const res = await request(app)
      .post("/motorcycles")
      .set("Authorization", `Bearer ${token}`)
      .send(motoData);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("_id");
    expect(res.body.brand).toBe("Honda");
  });

  it("deve retornar 401 sem token", async () => {
    const res = await request(app).post("/motorcycles").send(motoData);
    expect(res.status).toBe(401);
  });

  it("deve retornar 400 para dados inválidos", async () => {
    const res = await request(app)
      .post("/motorcycles")
      .set("Authorization", `Bearer ${token}`)
      .send({ brand: "", model: "CB", year: 1800, engine: "", price: -1 });
    expect(res.status).toBe(400);
  });
});

describe("GET /motorcycles", () => {
  it("deve listar todas as motos sem autenticação", async () => {
    await Motorcycle.create(motoData);
    const res = await request(app).get("/motorcycles");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
  });

  it("deve retornar array vazio quando não há motos", async () => {
    const res = await request(app).get("/motorcycles");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe("GET /motorcycles/:id", () => {
  it("deve retornar uma moto por ID", async () => {
    const moto = await Motorcycle.create(motoData);
    const res = await request(app).get(`/motorcycles/${moto._id}`);
    expect(res.status).toBe(200);
    expect(res.body.brand).toBe("Honda");
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app).get("/motorcycles/000000000000000000000000");
    expect(res.status).toBe(404);
  });

  it("deve retornar 400 para ID inválido", async () => {
    const res = await request(app).get("/motorcycles/id-invalido");
    expect(res.status).toBe(400);
  });
});

describe("PUT /motorcycles/:id", () => {
  it("deve atualizar uma moto com sucesso", async () => {
    const moto = await Motorcycle.create(motoData);
    const res = await request(app)
      .put(`/motorcycles/${moto._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ...motoData, engine: "600cc", price: 40000 });

    expect(res.status).toBe(200);
    expect(res.body.engine).toBe("600cc");
  });

  it("deve retornar 401 sem token", async () => {
    const moto = await Motorcycle.create(motoData);
    const res = await request(app)
      .put(`/motorcycles/${moto._id}`)
      .send({ ...motoData, engine: "600cc" });
    expect(res.status).toBe(401);
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app)
      .put("/motorcycles/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`)
      .send(motoData);
    expect(res.status).toBe(404);
  });
});

describe("DELETE /motorcycles/:id", () => {
  it("deve deletar uma moto com sucesso", async () => {
    const moto = await Motorcycle.create(motoData);
    const res = await request(app)
      .delete(`/motorcycles/${moto._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(204);
  });

  it("deve retornar 401 sem token", async () => {
    const moto = await Motorcycle.create(motoData);
    const res = await request(app).delete(`/motorcycles/${moto._id}`);
    expect(res.status).toBe(401);
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app)
      .delete("/motorcycles/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});

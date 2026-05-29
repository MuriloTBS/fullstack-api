const request = require("supertest");
const app = require("../src/app");
const { connect, close } = require("../src/config/mongodb");
const ClothingBrand = require("../src/models/ClothingBrand");
const { createTables, clearUsers } = require("./helpers/db");

let token;

const brandData = {
  name: "Nike",
  country: "EUA",
  foundedYear: 1964,
  category: "sport",
};

beforeAll(async () => {
  await connect();
  await createTables();
  await clearUsers();

  await request(app).post("/auth/register").send({
    name: "Brand Tester",
    email: "brands@test.com",
    password: "Senha@123",
  });
  const res = await request(app).post("/auth/login").send({
    email: "brands@test.com",
    password: "Senha@123",
  });
  token = res.body.token;
});

afterAll(async () => {
  await ClothingBrand.deleteMany({});
  await clearUsers();
  await close();
});

beforeEach(async () => {
  await ClothingBrand.deleteMany({});
});

describe("POST /clothing-brands", () => {
  it("deve criar uma marca com sucesso", async () => {
    const res = await request(app)
      .post("/clothing-brands")
      .set("Authorization", `Bearer ${token}`)
      .send(brandData);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("_id");
    expect(res.body.name).toBe("Nike");
  });

  it("deve retornar 401 sem token", async () => {
    const res = await request(app).post("/clothing-brands").send(brandData);
    expect(res.status).toBe(401);
  });

  it("deve retornar 400 para categoria inválida", async () => {
    const res = await request(app)
      .post("/clothing-brands")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...brandData, category: "invalida" });
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 para dados incompletos", async () => {
    const res = await request(app)
      .post("/clothing-brands")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "" });
    expect(res.status).toBe(400);
  });
});

describe("GET /clothing-brands", () => {
  it("deve listar todas as marcas sem autenticação", async () => {
    await ClothingBrand.create(brandData);
    const res = await request(app).get("/clothing-brands");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
  });

  it("deve retornar array vazio quando não há marcas", async () => {
    const res = await request(app).get("/clothing-brands");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe("GET /clothing-brands/:id", () => {
  it("deve retornar uma marca por ID", async () => {
    const brand = await ClothingBrand.create(brandData);
    const res = await request(app).get(`/clothing-brands/${brand._id}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Nike");
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app).get("/clothing-brands/000000000000000000000000");
    expect(res.status).toBe(404);
  });

  it("deve retornar 400 para ID inválido", async () => {
    const res = await request(app).get("/clothing-brands/id-invalido");
    expect(res.status).toBe(400);
  });
});

describe("PUT /clothing-brands/:id", () => {
  it("deve atualizar uma marca com sucesso", async () => {
    const brand = await ClothingBrand.create(brandData);
    const res = await request(app)
      .put(`/clothing-brands/${brand._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ...brandData, country: "Brasil", category: "casual" });

    expect(res.status).toBe(200);
    expect(res.body.country).toBe("Brasil");
    expect(res.body.category).toBe("casual");
  });

  it("deve retornar 401 sem token", async () => {
    const brand = await ClothingBrand.create(brandData);
    const res = await request(app)
      .put(`/clothing-brands/${brand._id}`)
      .send({ ...brandData, country: "Brasil" });
    expect(res.status).toBe(401);
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app)
      .put("/clothing-brands/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`)
      .send(brandData);
    expect(res.status).toBe(404);
  });
});

describe("DELETE /clothing-brands/:id", () => {
  it("deve deletar uma marca com sucesso", async () => {
    const brand = await ClothingBrand.create(brandData);
    const res = await request(app)
      .delete(`/clothing-brands/${brand._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(204);
  });

  it("deve retornar 401 sem token", async () => {
    const brand = await ClothingBrand.create(brandData);
    const res = await request(app).delete(`/clothing-brands/${brand._id}`);
    expect(res.status).toBe(401);
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app)
      .delete("/clothing-brands/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});

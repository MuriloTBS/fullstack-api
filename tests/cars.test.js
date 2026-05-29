const request = require("supertest");
const app = require("../src/app");
const { connect, close } = require("../src/config/mongodb");
const Car = require("../src/models/Car");
const { createTables, clearUsers } = require("./helpers/db");

let token;

const carData = {
  brand: "Toyota",
  model: "Corolla",
  year: 2023,
  color: "Branco",
  price: 120000,
};

beforeAll(async () => {
  await connect();
  await createTables();
  await clearUsers();

  await request(app).post("/auth/register").send({
    name: "Car Tester",
    email: "cars@test.com",
    password: "Senha@123",
  });
  const res = await request(app).post("/auth/login").send({
    email: "cars@test.com",
    password: "Senha@123",
  });
  token = res.body.token;
});

afterAll(async () => {
  await Car.deleteMany({});
  await clearUsers();
  await close();
});

beforeEach(async () => {
  await Car.deleteMany({});
});

describe("POST /cars", () => {
  it("deve criar um carro com sucesso", async () => {
    const res = await request(app)
      .post("/cars")
      .set("Authorization", `Bearer ${token}`)
      .send(carData);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("_id");
    expect(res.body.brand).toBe("Toyota");
  });

  it("deve retornar 401 sem token", async () => {
    const res = await request(app).post("/cars").send(carData);
    expect(res.status).toBe(401);
  });

  it("deve retornar 400 para dados inválidos", async () => {
    const res = await request(app)
      .post("/cars")
      .set("Authorization", `Bearer ${token}`)
      .send({ brand: "", model: "Corolla", year: 1800, color: "Branco", price: -1 });
    expect(res.status).toBe(400);
  });

  it("deve retornar 401 para token inválido", async () => {
    const res = await request(app)
      .post("/cars")
      .set("Authorization", "Bearer token_invalido")
      .send(carData);
    expect(res.status).toBe(401);
  });
});

describe("GET /cars", () => {
  it("deve listar todos os carros sem autenticação", async () => {
    await Car.create(carData);
    const res = await request(app).get("/cars");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
  });

  it("deve retornar array vazio quando não há carros", async () => {
    const res = await request(app).get("/cars");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe("GET /cars/:id", () => {
  it("deve retornar um carro por ID", async () => {
    const car = await Car.create(carData);
    const res = await request(app).get(`/cars/${car._id}`);
    expect(res.status).toBe(200);
    expect(res.body.brand).toBe("Toyota");
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app).get("/cars/000000000000000000000000");
    expect(res.status).toBe(404);
  });

  it("deve retornar 400 para ID com formato inválido", async () => {
    const res = await request(app).get("/cars/id-invalido");
    expect(res.status).toBe(400);
  });
});

describe("PUT /cars/:id", () => {
  it("deve atualizar um carro com sucesso", async () => {
    const car = await Car.create(carData);
    const res = await request(app)
      .put(`/cars/${car._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ...carData, color: "Preto", price: 130000 });

    expect(res.status).toBe(200);
    expect(res.body.color).toBe("Preto");
    expect(res.body.price).toBe(130000);
  });

  it("deve retornar 401 sem token", async () => {
    const car = await Car.create(carData);
    const res = await request(app)
      .put(`/cars/${car._id}`)
      .send({ ...carData, color: "Preto" });
    expect(res.status).toBe(401);
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app)
      .put("/cars/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`)
      .send(carData);
    expect(res.status).toBe(404);
  });
});

describe("DELETE /cars/:id", () => {
  it("deve deletar um carro com sucesso", async () => {
    const car = await Car.create(carData);
    const res = await request(app)
      .delete(`/cars/${car._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(204);
  });

  it("deve retornar 401 sem token", async () => {
    const car = await Car.create(carData);
    const res = await request(app).delete(`/cars/${car._id}`);
    expect(res.status).toBe(401);
  });

  it("deve retornar 404 para ID inexistente", async () => {
    const res = await request(app)
      .delete("/cars/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});

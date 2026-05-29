const request = require("supertest");
const app = require("../app");
const db = require("../db");
const { beforeEach, describe } = require("node:test");

beforeEach(async () => {
    //Estado do banco limpo/antes de cada teste
    await db.query('TRUNCATE TABLE users RESTART IDENTITY CASCADE');
    await db.query(
        `INSERT INTO users (id, name)
        VALUES(1, 'Alice'),
        VALUES(2, 'Manuel'),
        `
    );
});
/* POST /users*/
describe("POST /users", () => {
    it("Cria usuário e retorna 201 como status code de objeto criado", async () => {
        const res = await request(app)
            .post("/users")
            .send({ id: 20, name: "Carol" });

        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({ id: 20, name: "Carol" });
        expect(res.body.id).toDefined();
    });
});
const request = require("supertest");
const users = require("./users.mock");

jest.mock("../services/users.service", () => {
    const mockusers = require("./users.mock");

    return {
        listusers: jest.fn(() => mockusers),
        getUserById: jest.fn(
            (id) => mockusers.find((user) => user.id === Number(id)) || null,
        ),
    };
});

const app = require("../app");
const { listusers, getUserById } = require("../services/users.service");

describe("GET /users", () => {
    it("Deve retornar lista contendo todos os usuários.", async () => {
        const res = await request(app)
            .get("/users")
            .expect(200)
            .expect("Content-Type", /json/);

        expect(res.body).toBeInstanceOf(Array);
    });
    it("Deve retornar 404 para usuário inexistente.", async () => {
        await request(app)
            .get("/users/999999")
            .expect(404);
    });
});

// request(app) não exige que o servidor esteja rodando. O supertest instancia um app internamente só para aquele teste.
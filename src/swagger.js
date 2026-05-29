const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Fullstack API",
      version: "1.0.0",
      description:
        "API REST com CRUD de Usuários (PostgreSQL/SQL), Carros, Motos e Marcas de Roupa (MongoDB/NoSQL). Autenticação JWT e segurança OWASP Top 10.",
    },
    servers: [{ url: "http://localhost:3000", description: "Servidor local" }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: ["./src/routes/*.js"],
};

module.exports = swaggerJsdoc(options);

# Fullstack API

API REST construída com **Node.js + Express**, dois bancos de dados (**PostgreSQL** e **MongoDB**), autenticação **JWT** e segurança baseada no **OWASP Top 10**. Todo o ambiente roda via **Docker**. Testes de integração escritos com **Jest + Supertest** seguindo a metodologia **TDD**.

---

## Sumário

1. [Arquitetura](#arquitetura)
2. [Estrutura de Pastas](#estrutura-de-pastas)
3. [Clean Code na Prática](#clean-code-na-prática)
4. [TDD — Metodologia de Testes](#tdd--metodologia-de-testes)
5. [Segurança OWASP Top 10](#segurança-owasp-top-10)
6. [Como Executar](#como-executar)
7. [Variáveis de Ambiente](#variáveis-de-ambiente)
8. [Referência de API](#referência-de-api)

---

## Arquitetura

```
Requisição HTTP
      │
      ▼
┌─────────────────────────┐
│   Route + Validator     │  express-validator sanitiza e valida a entrada
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│   Auth Middleware       │  verifica JWT, preenche req.user
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│   Controller            │  mapeia HTTP → lógica de domínio
│   (via catchAsync)      │  erros são repassados para o handler central
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│   Model / DB query      │  Mongoose (MongoDB) ou pg (PostgreSQL)
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│   Error Handler (app)   │  único lugar que classifica todos os erros
└─────────────────────────┘
             │
             ▼
      Resposta HTTP
```

**Dois bancos de dados, responsabilidades separadas:**

| Recurso          | Banco       | Justificativa                              |
|------------------|-------------|---------------------------------------------|
| Usuários         | PostgreSQL  | Dados relacionais, transações, constraints  |
| Carros           | MongoDB     | Schema flexível, sem joins necessários       |
| Motos            | MongoDB     | Idem                                        |
| Marcas de Roupa  | MongoDB     | Idem                                        |

---

## Estrutura de Pastas

```
src/
├── config/
│   ├── postgres.js          # Pool de conexão PostgreSQL
│   └── mongodb.js           # Conexão Mongoose
├── controllers/
│   ├── auth.controller.js   # register, login
│   ├── users.controller.js  # CRUD de usuários (SQL)
│   ├── cars.controller.js   # 3 linhas — usa crudFactory
│   ├── motorcycles.controller.js
│   └── clothingBrands.controller.js
├── middlewares/
│   ├── auth.js              # Verifica JWT, expõe req.user
│   ├── rateLimiter.js       # Limites por IP (OWASP A07)
│   └── validate.js          # Extrai erros do express-validator
├── models/                  # Schemas Mongoose (NoSQL)
│   ├── Car.js
│   ├── Motorcycle.js
│   └── ClothingBrand.js
├── routes/                  # Express Router + JSDoc Swagger
│   ├── auth.route.js
│   ├── users.route.js
│   ├── cars.route.js
│   ├── motorcycles.route.js
│   └── clothingBrands.route.js
├── utils/
│   ├── AppError.js          # Erro operacional com statusCode
│   ├── catchAsync.js        # Elimina try/catch dos controllers
│   └── crudFactory.js       # Factory de CRUD genérico (Mongoose)
├── swagger.js               # Configuração swagger-jsdoc
├── app.js                   # Express app + error handler central
└── server.js                # Ponto de entrada (conecta DBs, sobe servidor)

tests/
├── helpers/
│   ├── db.js                # createTables, clearUsers, makeAdmin
│   └── jest.setup.js        # Carrega .env.test antes de qualquer teste
├── auth.test.js
├── users.test.js
├── cars.test.js
├── motorcycles.test.js
└── clothingBrands.test.js
```

---

## Clean Code na Prática

### 1. Não se repita (DRY) — `crudFactory`

Os três recursos NoSQL têm o mesmo CRUD. Antes: 3 arquivos × 60 linhas = 180 linhas duplicadas. Depois:

```js
// src/utils/crudFactory.js
const crudFactory = (Model, notFoundMessage) => ({
  getAll:  catchAsync(async (_req, res) => res.json(await Model.find())),
  getById: catchAsync(async (req, res) => { /* ... */ }),
  create:  catchAsync(async (req, res) => { /* ... */ }),
  update:  catchAsync(async (req, res) => { /* ... */ }),
  remove:  catchAsync(async (req, res) => { /* ... */ }),
});

// src/controllers/cars.controller.js  ← 3 linhas
const Car = require("../models/Car");
const crudFactory = require("../utils/crudFactory");
module.exports = crudFactory(Car, "Carro não encontrado");
```

### 2. Uma função faz uma coisa (SRP) — `catchAsync`

Antes, cada handler misturava lógica de negócio com tratamento de erros:

```js
// ANTES — try/catch repetido em cada uma das 25 funções
const getAll = async (req, res) => {
  try {
    const cars = await Car.find();
    res.json(cars);
  } catch {
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};
```

Depois, o handler só faz o que deve fazer. Os erros seguem pelo pipeline do Express:

```js
// DEPOIS — handler limpo, sem try/catch
const getAll = catchAsync(async (_req, res) => {
  res.json(await Model.find());
});

// src/utils/catchAsync.js — responsabilidade única: capturar e encaminhar erros
const catchAsync = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
```

### 3. Centralizar o que varia junto — Error Handler

Antes, a classificação de `CastError`, `ValidationError` e `23505` estava copiada em cada controller. Agora existe um único lugar:

```js
// src/app.js — todo erro passa por aqui
app.use((err, _req, res, _next) => {
  if (err.name === "CastError")     return res.status(400).json({ error: "ID inválido" });
  if (err.name === "ValidationError") return res.status(400).json({ error: err.message });
  if (err.code === "23505")         return res.status(409).json({ error: "Email já cadastrado" });
  if (err.isOperational)            return res.status(err.statusCode).json({ error: err.message });
  res.status(500).json({ error: "Erro interno do servidor" });
});
```

### 4. Erros com intenção — `AppError`

```js
// ANTES — status espalhado no controller
return res.status(409).json({ error: "Email já cadastrado" });

// DEPOIS — throw com semântica clara, tratado pelo handler central
throw new AppError("Email já cadastrado", 409);
```

### 5. Nome revelam intenção

```js
// Função que expressa a regra de negócio, não o mecanismo
const assertOwnerOrAdmin = (req, targetId) => {
  if (req.user.role !== "admin" && req.user.id !== parseInt(targetId))
    throw new AppError("Acesso negado", 403);
};
```

---

## TDD — Metodologia de Testes

### O ciclo Red → Green → Refactor

```
1. RED    — escreve o teste antes do código. O teste falha porque
            o endpoint ainda não existe.

2. GREEN  — implementa o mínimo de código para o teste passar.

3. REFACTOR — melhora o código sem quebrar os testes.
              É aqui que entram catchAsync, crudFactory, etc.
```

### Estrutura dos testes (AAA)

Cada `it()` segue o padrão **Arrange / Act / Assert**:

```js
it("deve criar um carro com sucesso", async () => {
  // ARRANGE — dado que tenho um token válido e dados corretos
  const payload = { brand: "Toyota", model: "Corolla", year: 2023,
                    color: "Branco", price: 120000 };

  // ACT — quando faço POST /cars
  const res = await request(app)
    .post("/cars")
    .set("Authorization", `Bearer ${token}`)
    .send(payload);

  // ASSERT — então recebo 201 e o recurso criado
  expect(res.status).toBe(201);
  expect(res.body).toHaveProperty("_id");
  expect(res.body.brand).toBe("Toyota");
});
```

### Isolamento entre testes

Cada `it()` é independente. O `beforeEach` limpa os dados antes de cada caso:

```js
beforeEach(async () => {
  await Car.deleteMany({});   // estado sempre limpo
});
```

Variáveis de estado **nunca** são passadas entre um `it()` e outro. Antes havia um `createdCarId` atribuído dentro de um `it()` — isso foi removido porque cria acoplamento implícito entre testes.

### Como executar os testes

```bash
# Dentro do Docker (recomendado — banco já disponível)
docker-compose run test

# Ver resultado de um arquivo específico
docker-compose run test npx jest tests/cars.test.js --verbose
```

### Cobertura dos testes

| Arquivo de Teste       | Cenários cobertos                                              |
|------------------------|----------------------------------------------------------------|
| `auth.test.js`         | register (sucesso, duplicado, email inválido, senha fraca)     |
|                        | login (sucesso, senha errada, email inexistente, input inválido)|
| `users.test.js`        | GET /users (admin, não-admin, sem token)                       |
|                        | GET /users/:id (próprio, outro, 404)                           |
|                        | PUT /users/:id (sucesso, proibido, sem token, input inválido)  |
|                        | DELETE /users/:id (admin, não-admin, sem token, 404)           |
| `cars.test.js`         | POST, GET, GET/:id, PUT, DELETE — sucesso + 401 + 404 + 400    |
| `motorcycles.test.js`  | Idem                                                           |
| `clothingBrands.test.js` | Idem + categoria inválida                                    |

---

## Segurança OWASP Top 10

| ID    | Ameaça                          | Medida implementada                                            |
|-------|---------------------------------|----------------------------------------------------------------|
| A01   | Broken Access Control           | JWT obrigatório nas rotas protegidas; roles `user`/`admin`; `assertOwnerOrAdmin` |
| A02   | Cryptographic Failures          | bcrypt (salt 12) nas senhas; campo `password` nunca retornado nas respostas |
| A03   | Injection                       | Queries parametrizadas (`pg`); Mongoose schema validation; `express-validator` nas entradas |
| A04   | Insecure Design                 | Validação de entrada em todas as rotas de escrita              |
| A05   | Security Misconfiguration       | `helmet()` define headers HTTP de segurança; CORS configurável via `ALLOWED_ORIGIN` |
| A07   | Auth Failures                   | `express-rate-limit`: 10 req/15min em `/auth`, 100 req/15min global |
| A08   | Software Integrity              | `package-lock.json` versionado; `npm ci` no Dockerfile        |
| A09   | Logging Failures                | `morgan("combined")` loga todas as requisições em produção     |

---

## Como Executar

**Pré-requisito:** Docker e Docker Compose instalados.

```bash
# 1. Copie o arquivo de ambiente
cp .env.example .env

# 2. Suba a aplicação (servidor + PostgreSQL + MongoDB)
docker-compose up app

# 3. Acesse a API
http://localhost:3000

# 4. Acesse a documentação interativa (Swagger)
http://localhost:3000/docs

# 5. Execute os testes de integração
docker-compose run test

# 6. Testes com saída detalhada
docker-compose run test npx jest --verbose
```

> O servidor é iniciado com `node src/server.js` direto no Dockerfile — não há `npm start` ou `npm run dev`.

---

## Variáveis de Ambiente

| Variável         | Descrição                                  | Exemplo                                      |
|------------------|--------------------------------------------|----------------------------------------------|
| `NODE_ENV`       | Ambiente da aplicação                      | `production` / `test`                        |
| `PORT`           | Porta do servidor HTTP                     | `3000`                                       |
| `DATABASE_URL`   | Connection string do PostgreSQL            | `postgresql://user:pass@postgres:5432/db`    |
| `MONGO_URL`      | Connection string do MongoDB               | `mongodb://mongo:27017/fullstack_db`         |
| `JWT_SECRET`     | Chave secreta para assinar tokens JWT      | string aleatória de 256 bits                 |
| `JWT_EXPIRES_IN` | Tempo de expiração do token                | `1d`, `2h`, `30m`                            |
| `ALLOWED_ORIGIN` | Origem CORS permitida                      | `https://meu-frontend.com` ou `*`            |

---

## Referência de API

### Autenticação

| Método | Rota             | Auth | Descrição                        |
|--------|------------------|------|----------------------------------|
| POST   | `/auth/register` | —    | Registra novo usuário            |
| POST   | `/auth/login`    | —    | Autentica e retorna token JWT    |

### Usuários (SQL — PostgreSQL)

| Método | Rota          | Auth         | Descrição                             |
|--------|---------------|--------------|---------------------------------------|
| GET    | `/users`      | admin        | Lista todos os usuários               |
| GET    | `/users/:id`  | próprio/admin| Busca usuário por ID                  |
| PUT    | `/users/:id`  | próprio/admin| Atualiza nome, email ou senha         |
| DELETE | `/users/:id`  | admin        | Remove usuário                        |

### Carros (NoSQL — MongoDB)

| Método | Rota        | Auth      | Descrição            |
|--------|-------------|-----------|----------------------|
| GET    | `/cars`     | —         | Lista todos os carros|
| GET    | `/cars/:id` | —         | Busca carro por ID   |
| POST   | `/cars`     | JWT       | Cria novo carro      |
| PUT    | `/cars/:id` | JWT       | Atualiza carro       |
| DELETE | `/cars/:id` | JWT       | Remove carro         |

### Motos (NoSQL — MongoDB)

| Método | Rota               | Auth | Descrição           |
|--------|--------------------|------|---------------------|
| GET    | `/motorcycles`     | —    | Lista todas as motos|
| GET    | `/motorcycles/:id` | —    | Busca moto por ID   |
| POST   | `/motorcycles`     | JWT  | Cria nova moto      |
| PUT    | `/motorcycles/:id` | JWT  | Atualiza moto       |
| DELETE | `/motorcycles/:id` | JWT  | Remove moto         |

### Marcas de Roupa (NoSQL — MongoDB)

| Método | Rota                    | Auth | Descrição               |
|--------|-------------------------|------|-------------------------|
| GET    | `/clothing-brands`      | —    | Lista todas as marcas   |
| GET    | `/clothing-brands/:id`  | —    | Busca marca por ID      |
| POST   | `/clothing-brands`      | JWT  | Cria nova marca         |
| PUT    | `/clothing-brands/:id`  | JWT  | Atualiza marca          |
| DELETE | `/clothing-brands/:id`  | JWT  | Remove marca            |

> Documentação interativa completa com schemas e exemplos disponível em `/docs` (Swagger UI).

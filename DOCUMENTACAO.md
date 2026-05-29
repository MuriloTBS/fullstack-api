# Documentação do Projeto — Fullstack API

## Tecnologias Utilizadas

### Linguagem e Framework
- **Node.js + Express 4**: Framework web para criação das rotas e middlewares REST.

### Bancos de Dados
- **PostgreSQL + pg**: Banco relacional (SQL) utilizado para o CRUD de Usuários. Queries parametrizadas previnem SQL Injection (OWASP A03).
- **MongoDB + Mongoose**: Banco NoSQL utilizado para o CRUD de Carros, Motos e Marcas de Roupa. Schemas validados previnem NoSQL Injection (OWASP A03).

### Autenticação e Autorização
- **JWT (jsonwebtoken)**: Tokens stateless gerados no login e validados em cada rota protegida via header `Authorization: Bearer <token>` (OWASP A01 e A07).
- **bcryptjs**: Hash de senhas com salt (custo 12). Senhas nunca são retornadas nas respostas (OWASP A02).
- **Controle de Roles**: Usuários comuns só acessam o próprio perfil. Admins têm acesso irrestrito (OWASP A01).

### Segurança — OWASP Top 10
- **Helmet.js**: Define headers HTTP de segurança como `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security` e `Content-Security-Policy` (OWASP A05).
- **express-rate-limit**: Limita 10 tentativas de login por IP a cada 15 minutos para prevenir brute force (OWASP A07). Limite de 100 req/15min nas demais rotas.
- **express-validator**: Valida e sanitiza todos os campos de entrada (trim, notEmpty, isEmail, isLength, isInt) antes de chegar aos controllers (OWASP A03 e A04).
- **Morgan**: Logging de todas as requisições HTTP no formato `combined` para auditoria e monitoramento de incidentes (OWASP A09).
- **Body limit 10kb**: `express.json({ limit: "10kb" })` previne ataques de payload gigante.
- **CORS configurado**: Controla as origens permitidas via variável `ALLOWED_ORIGIN`.

### Documentação Automática
- **swagger-jsdoc + swagger-ui-express**: Documentação OpenAPI 3.0 gerada automaticamente via JSDoc nos arquivos de rotas. Disponível em `http://localhost:3000/docs`.

### Testes de Integração
- **Jest + Supertest**: Testes de integração end-to-end cobrindo todos os endpoints (auth, users, cars, motorcycles, clothing-brands). Cada teste verifica status HTTP, corpo da resposta e efeitos no banco.
- Executados via `docker-compose run test`.

### Infraestrutura
- **Docker + Dockerfile multi-stage**: Stage `production` inicia com `node src/server.js` (sem npm start/dev). Stage `test` executa `npx jest`.
- **docker-compose.yml**: Orquestra os serviços `app`, `test`, `postgres` (PostgreSQL 16) e `mongo` (MongoDB 7) com healthchecks.
- **dotenv**: Variáveis de ambiente via `.env` (produção) e `.env.test` (testes).

## Como Executar

```bash
# Subir a aplicação
docker-compose up app

# Executar os testes
docker-compose run test

# Ver documentação Swagger
# http://localhost:3000/docs
```

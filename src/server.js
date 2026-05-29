require("dotenv").config();
const app = require("./app");
const { connect } = require("./config/mongodb");

const PORT = process.env.PORT || 3000;

const start = async () => {
  await connect();
  app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Documentação: http://localhost:${PORT}/docs`);
  });
};

start().catch((err) => {
  console.error("Falha ao iniciar o servidor:", err);
  process.exit(1);
});

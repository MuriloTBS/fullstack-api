FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# Imagem de produção - inicia o servidor diretamente (sem npm start/dev)
FROM base AS production
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "src/server.js"]

# Imagem de testes
FROM base AS test
ENV NODE_ENV=test
CMD ["npx", "jest", "--runInBand", "--forceExit"]

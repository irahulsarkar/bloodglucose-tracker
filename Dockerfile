FROM node:24-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:24-slim
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
COPY --from=client /app/client/dist /app/client/dist
USER node
CMD ["sh", "-c", "node scripts/setup-db.js && exec node src/index.js"]

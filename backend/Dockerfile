# --- Multi-stage Backend Dockerfile ---
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm install

COPY src ./src
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist
COPY src/migrations/001_initial_schema.sql ./dist/migrations/
COPY src/migrations/002_account_types.sql ./dist/migrations/

EXPOSE 5000
CMD ["node", "dist/server.js"]


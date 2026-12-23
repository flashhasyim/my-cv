# syntax=docker/dockerfile:1
FROM node:24-slim AS base
WORKDIR /app
# Prisma membutuhkan OpenSSL
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Tujuan upload saat S3 tidak dipakai (di-mount sebagai volume, ditulis oleh user node)
RUN mkdir uploads && chown node:node uploads

# Berisi devDependencies (prisma CLI, tsx); dipakai juga oleh service `migrate`
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma/schema.prisma ./prisma/
RUN npm ci

FROM deps AS build
COPY . .
RUN npm run build

FROM deps AS prod-deps
RUN npm prune --omit=dev --ignore-scripts

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]

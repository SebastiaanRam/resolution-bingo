FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# npm install rather than npm ci: optional native dependencies differ per platform.
# better-sqlite3 ships a musl prebuild, so no compiler is needed.
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:26-alpine
RUN apk add --no-cache sqlite
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_PATH=/data/bingo.db
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "build"]

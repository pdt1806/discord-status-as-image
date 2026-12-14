FROM oven/bun:1.4.2-slim
WORKDIR /repo/backend/api

COPY backend/api/package.json backend/api/bun.lock ./
RUN bun install --frozen-lockfile \
  && mkdir -p /repo/frontend \
  && ln -s /repo/backend/api/node_modules /repo/frontend/node_modules

COPY frontend/src/cards /repo/frontend/src/cards
COPY backend/api ./

EXPOSE 1911

CMD ["bun", "run", "start"]

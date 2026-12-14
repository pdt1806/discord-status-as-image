FROM oven/bun:1.4.2-slim AS builder
WORKDIR /app

COPY frontend/package.json frontend/bun.lock ./
RUN bun install --frozen-lockfile

COPY frontend ./

ARG VITE_REFINER_API=https://refiner-api.bennynguyen.dev
ARG VITE_DISI_API=https://api.disi.fyi
ARG VITE_WEB=https://disi.fyi
ARG VITE_R2_BUCKET=https://r2.disi.fyi

ENV VITE_REFINER_API=${VITE_REFINER_API}
ENV VITE_DISI_API=${VITE_DISI_API}
ENV VITE_WEB=${VITE_WEB}
ENV VITE_R2_BUCKET=${VITE_R2_BUCKET}

RUN bun run build

FROM nginx:1.27-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

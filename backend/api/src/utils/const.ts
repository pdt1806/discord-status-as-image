import "../config";

export const debugging = process.env.NODE_ENV === "development";

export const refinerAPI =
  process.env.DISI_REFINER_API ??
  (debugging ? "http://localhost:8010" : "http://discord-worker:8010");

export const r2PublicUrl =
  process.env.R2_PUBLIC_URL ?? "https://r2.disi.fyi";

export const origins = (
  process.env.DISI_CORS_ORIGINS ??
  "https://disi.bennynguyen.dev,https://disi.fyi,https://*.disi.fyi"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const lowercase_and_number = "abcdefghijklmnopqrstuvwxyz0123456789";

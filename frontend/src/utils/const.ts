export const debugging = import.meta.env.DEV;

// When a Coolify service has multiple comma-separated domains (e.g. api.disi.fyi + disi-api.bennynguyen.dev),
// SERVICE_FQDN_* may contain a comma-separated list; always use the primary (first) URL.
const firstUrl = (value: string | undefined): string =>
  (value ?? "").split(",")[0].trim().replace(/\/+$/, "");

export const refinerAPI = firstUrl(import.meta.env.VITE_REFINER_API);

export const disiAPI = firstUrl(import.meta.env.VITE_DISI_API);

export const web = firstUrl(import.meta.env.VITE_WEB);

export const R2_BUCKET = firstUrl(import.meta.env.VITE_R2_BUCKET);

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { LRUCache } from "lru-cache";

const SUPPORTED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/webp",
  "image/svg+xml",
]);

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB safety cap
const IMAGE_FETCH_TIMEOUT_MS = 3000;
const MAX_REDIRECTS = 3;

const imageCache = new LRUCache<string, { value: string | null }>({
  max: 250,
  ttl: 1000 * 60 * 5, // 5 minutes
});

// ---------------------------------------------------------------------------
// SSRF protection (HTTPS-only, public DNS/IP validation, safe redirect hops)
// ---------------------------------------------------------------------------

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (Docker / private)
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0.0/24, TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmark)
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved (224.0.0.0/4, 240.0.0.0/4)

  return false;
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  const version = isIP(ip);

  if (version === 4) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (version === 6) {
    if (ip === "::" || ip === "::1") return true;
    // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
    if (ip.startsWith("::ffff:")) {
      const mapped = ip.slice("::ffff:".length);
      if (isIP(mapped) === 4) {
        return isPrivateOrReservedIpv4(mapped);
      }
      const hexParts = mapped.split(":");
      if (hexParts.length === 2) {
        const hi = Number.parseInt(hexParts[0], 16);
        const lo = Number.parseInt(hexParts[1], 16);
        if (Number.isFinite(hi) && Number.isFinite(lo)) {
          const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
          return isPrivateOrReservedIpv4(ipv4);
        }
      }
      return true;
    }
    const firstHextet = Number.parseInt(ip.split(":")[0] || "0", 16);
    if ((firstHextet & 0xfe00) === 0xfc00) return true; // fc00::/7 (unique local)
    if ((firstHextet & 0xffc0) === 0xfe80) return true; // fe80::/10 (link-local)
    if ((firstHextet & 0xff00) === 0xff00) return true; // ff00::/8 (multicast)
    return false;
  }

  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/\.$/, "");
  if (!lower) return true;
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  // Single-label hostnames (e.g. Docker service names like "discord-worker")
  if (!lower.includes(".") && isIP(lower.replace(/^\[|\]$/g, "")) === 0) {
    return true;
  }
  return false;
}

export async function validateExternalImageUrl(
  rawUrl: string,
): Promise<URL | null> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (isBlockedHostname(host)) {
    return null;
  }

  if (isIP(host) !== 0) {
    return isPrivateOrReservedIp(host) ? null : parsed;
  }

  try {
    const records = await lookup(host, { all: true });
    if (records.length === 0) return null;
    if (records.some((record) => isPrivateOrReservedIp(record.address))) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Prefer static PNG over animated GIF on Discord CDN so Satori & Resvg stay fast
 * and never download multi-megabyte animated GIFs for a static frame.
 */
function normalizeFetchUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname === "cdn.discordapp.com" &&
      parsed.pathname.endsWith(".gif")
    ) {
      parsed.pathname = `${parsed.pathname.slice(0, -4)}.png`;
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function sniffImageMimeType(buf: Buffer, headerType: string): string | null {
  const cleanHeader = headerType.split(";")[0].trim().toLowerCase();
  if (SUPPORTED_IMAGE_TYPES.has(cleanHeader)) {
    return cleanHeader === "image/jpg" ? "image/jpeg" : cleanHeader;
  }

  if (buf.length >= 8) {
    // PNG magic bytes
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      return "image/png";
    }
    // JPEG magic bytes
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return "image/jpeg";
    }
    // GIF magic bytes
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
      return "image/gif";
    }
    // WebP magic bytes
    if (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
      return "image/webp";
    }
  }

  const head = buf.subarray(0, 256).toString("utf8").trimStart();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) {
    return "image/svg+xml";
  }

  return null;
}

async function fetchWithSafeRedirects(initialUrl: string): Promise<Response | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const safeUrl = await validateExternalImageUrl(currentUrl);
    if (!safeUrl) return null;

    const response = await fetch(safeUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS),
    });

    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.get("location")
    ) {
      const location = response.headers.get("location")!;
      currentUrl = new URL(location, safeUrl).toString();
      continue;
    }

    return response;
  }

  return null;
}

export async function fetchImageAsDataUri(
  url: string | null | undefined,
): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith("data:")) return url;

  const normalizedUrl = normalizeFetchUrl(url);
  if (!normalizedUrl.startsWith("https://")) {
    return null;
  }

  const cached = imageCache.get(normalizedUrl);
  if (cached) {
    return cached.value;
  }

  try {
    const response = await fetchWithSafeRedirects(normalizedUrl);
    if (!response || !response.ok) {
      imageCache.set(normalizedUrl, { value: null }, { ttl: 1000 * 30 });
      return null;
    }

    const contentLength = Number(response.headers.get("content-length") ?? "0");
    if (contentLength > MAX_IMAGE_BYTES) {
      imageCache.set(normalizedUrl, { value: null }, { ttl: 1000 * 60 });
      return null;
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      imageCache.set(normalizedUrl, { value: null }, { ttl: 1000 * 60 });
      return null;
    }

    const mimeType = sniffImageMimeType(
      buffer,
      response.headers.get("content-type") ?? "",
    );
    if (!mimeType) {
      imageCache.set(normalizedUrl, { value: null }, { ttl: 1000 * 60 });
      return null;
    }

    const dataUri = `data:${mimeType};base64,${buffer.toString("base64")}`;
    imageCache.set(normalizedUrl, { value: dataUri });
    return dataUri;
  } catch {
    imageCache.set(normalizedUrl, { value: null }, { ttl: 1000 * 15 });
    return null;
  }
}

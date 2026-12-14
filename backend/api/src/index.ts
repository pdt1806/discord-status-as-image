import cors, { CorsOptions } from "cors";
import express, { Request, Response } from "express";
import { LRUCache } from "lru-cache";
import {
  buildRefinerQuery,
  parseLargeCardParams,
  parseSmallCardParams,
  type RefinerResponse,
} from "../../../frontend/src/cards";
import {
  renderLargeCardSvg,
  renderSmallCardSvg,
  renderSvgToPng,
} from "./renderers/cards";
import { debugging, origins, r2PublicUrl, refinerAPI } from "./utils/const";
import { base64toFile, logTimestamp, uploadImageToR2 } from "./utils/tools";

// ----------------------------------------------

const app = express();

// ----------------------------------------------
// express

const originMatchers = origins.map((pattern) => {
  if (!pattern.includes("*")) {
    return (origin: string) => origin === pattern;
  }
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll("*", "[a-z0-9-]+");
  const regex = new RegExp(`^${escaped}$`, "i");
  return (origin: string) => regex.test(origin);
});

const isAllowedOrigin = (origin: string) =>
  originMatchers.some((match) => match(origin));

const corsOptions: CorsOptions = {
  origin: (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    // direct URL access
    if (!origin) return callback(null, true);

    // from prod/preview frontend or when debugging
    if (isAllowedOrigin(origin) || debugging) return callback(null, true);

    callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST"],
};

app.use(cors(corsOptions));

// no cache; new image every time
app.use((_, res, next) => {
  res.header({
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-cache, no-store, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "Mon, 01 Jan 1990 00:00:00 GMT",
    "Last-Modified": "Mon, 01 Jan 2999 00:00:00 GMT",
    "Surrogate-Control": "no-store",
  });
  next();
});

app.use(express.json({ limit: "16mb" }));

app.set("etag", false);

app.get("/", (_: Request, res: Response) => {
  res.send({ message: "API of Discord Status as Image" });
});

// ----------------------------------------------
// refiner helper

type RefinerFetchResult =
  | { ok: true; user: RefinerResponse }
  | { ok: false; status: number; message: string };

const refinerUserCache = new LRUCache<string, RefinerFetchResult>({
  max: 500,
  ttl: 5000, // 5s cache to absorb bursts without stale status
});

const inFlightRefinerRequests = new Map<string, Promise<RefinerFetchResult>>();

async function fetchRefinerUser(
  id: string,
  flags: {
    wantAccentColor?: boolean;
    wantBannerImage?: boolean;
    avatarDecoration?: boolean;
    primaryGuild?: boolean;
    activity?: boolean;
  },
): Promise<RefinerFetchResult> {
  const query = buildRefinerQuery(flags);
  const cacheKey = `${id}?${query.toString()}`;

  const cached = refinerUserCache.get(cacheKey);
  if (cached) return cached;

  const existing = inFlightRefinerRequests.get(cacheKey);
  if (existing) return existing;

  const requestPromise = (async (): Promise<RefinerFetchResult> => {
    const refinerUrl = new URL(
      `/user/${encodeURIComponent(id)}${query.size ? `?${query}` : ""}`,
      refinerAPI,
    );

    const response = await fetch(refinerUrl, {
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) {
      const notFound: RefinerFetchResult = {
        ok: false,
        status: 404,
        message: "User not found",
      };
      refinerUserCache.set(cacheKey, notFound, { ttl: 3000 });
      return notFound;
    }
    if (!response.ok) {
      console.error(`Refiner API returned ${response.status} for ${id}`);
      return {
        ok: false,
        status: 502,
        message: "Failed to fetch Discord status",
      };
    }

    const user = (await response.json()) as RefinerResponse;
    const result: RefinerFetchResult = { ok: true, user };
    refinerUserCache.set(cacheKey, result);
    return result;
  })().finally(() => {
    inFlightRefinerRequests.delete(cacheKey);
  });

  inFlightRefinerRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

// ----------------------------------------------
// card routes

const DISCORD_SNOWFLAKE_RE = /^\d{17,20}$/;

const handleSmallCard =
  (format: "svg" | "png") => async (req: Request, res: Response) => {
    const startTime = performance.now();
    const id = String(req.params.id || "");
    if (!DISCORD_SNOWFLAKE_RE.test(id)) {
      res.status(404).send("User not found");
      return;
    }

    try {
      const params = parseSmallCardParams(req.query, id);
      const result = await fetchRefinerUser(id, params);
      if (!result.ok) {
        res.status(result.status).send(result.message);
        return;
      }

      const svg = await renderSmallCardSvg(result.user, params);
      if (format === "svg") {
        res.set("Content-Type", "image/svg+xml");
        res.send(svg);
      } else {
        const png = renderSvgToPng(svg);
        res.set("Content-Type", "image/png");
        res.send(png);
      }

      logTimestamp("small", format, id, Math.round(performance.now() - startTime));
    } catch (error) {
      console.error(error);
      res.status(500).send("Internal Server Error");
    }
  };

const handleLargeCard =
  (format: "svg" | "png") => async (req: Request, res: Response) => {
    const startTime = performance.now();
    const id = String(req.params.id || "");
    if (!DISCORD_SNOWFLAKE_RE.test(id)) {
      res.status(404).send("User not found");
      return;
    }

    try {
      const params = parseLargeCardParams(req.query, id);
      const result = await fetchRefinerUser(id, params);
      if (!result.ok) {
        res.status(result.status).send(result.message);
        return;
      }

      const svg = await renderLargeCardSvg(result.user, params, r2PublicUrl);
      if (format === "svg") {
        res.set("Content-Type", "image/svg+xml");
        res.send(svg);
      } else {
        const png = renderSvgToPng(svg);
        res.set("Content-Type", "image/png");
        res.send(png);
      }

      logTimestamp("large", format, id, Math.round(performance.now() - startTime));
    } catch (error) {
      console.error(error);
      res.status(500).send("Internal Server Error");
    }
  };

// ----------------------------------------------
// api endpoints

app.get("/smallcard_svg/:id", handleSmallCard("svg"));
app.get("/smallcard/:id", handleSmallCard("png"));
app.get("/largecard_svg/:id", handleLargeCard("svg"));
app.get("/largecard/:id", handleLargeCard("png"));

app.post("/banners", async (req, res) => {
  try {
    const { image, userId } = req.body as { image: string; userId: string };
    if (!image || !userId) {
      res.status(400).send("Bad Request");
      return null;
    }
    const blob = base64toFile(image);
    if (!blob) {
      res.status(400).send("Bad Request");
      return null;
    }
    const id = await uploadImageToR2(userId, "banners", blob);
    res.status(201).json({ id });
  } catch (error) {
    console.error(error);
    res.status(500).send((error as Error).message);
  }
});

app.listen(1911, () =>
  console.log(
    `NODE_ENV=${process.env.NODE_ENV}\nServer is running on http://localhost:1911`,
  ),
);

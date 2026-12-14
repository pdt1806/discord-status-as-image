import type {
  ActivityType,
  EmojiType,
  LargeCardParams,
  LargeCardViewProps,
  MoodType,
  QueryParamSource,
  RefinerResponse,
  SmallCardParams,
  SmallCardViewProps,
} from "./types";

export const SMALL_CARD_WIDTH = 1350;
export const SMALL_CARD_HEIGHT = 450;
export const LARGE_CARD_WIDTH = 807;

export const CARD_FONT_FAMILY = '"Noto Sans SC", sans-serif';

export const DEFAULT_R2_BUCKET_URL = "https://r2.disi.fyi";

// ---------------------------------------------------------------------------
// Query param parsing (supports both URLSearchParams and Express req.query)
// ---------------------------------------------------------------------------

export function getQueryParam(
  source: QueryParamSource,
  key: string,
): string | null {
  if (source instanceof URLSearchParams) {
    return source.get(key);
  }
  const value = source[key];
  if (Array.isArray(value)) {
    const first = value[0];
    return typeof first === "string" ? first : null;
  }
  return typeof value === "string" ? value : null;
}

export function getBoolQueryParam(
  source: QueryParamSource,
  key: string,
): boolean {
  const value = getQueryParam(source, key);
  if (value === null) return false;
  const normalized = value.trim().toLowerCase();
  return normalized !== "" && normalized !== "false" && normalized !== "0";
}

function safeDecodeURIComponent(value: string | null): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseHexColor(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.trim().replace(/^#/, "");
  return /^[\da-f]{6}$/i.test(cleaned) ? `#${cleaned}` : null;
}

export function parseAngle(
  value: string | null | undefined,
  fallback: string,
): string {
  if (value && /^\d{1,3}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

export function parseSmallCardParams(
  source: QueryParamSource,
  overrideId?: string | null,
): SmallCardParams {
  return {
    id: overrideId ?? getQueryParam(source, "id"),
    bg: parseHexColor(getQueryParam(source, "bg")),
    bg1: parseHexColor(getQueryParam(source, "bg1")),
    bg2: parseHexColor(getQueryParam(source, "bg2")),
    angle: parseAngle(getQueryParam(source, "angle"), "0"),
    wantAccentColor: getBoolQueryParam(source, "wantAccentColor"),
    displayUsername: getBoolQueryParam(source, "displayUsername"),
    activity: getBoolQueryParam(source, "activity"),
    mood: getBoolQueryParam(source, "mood"),
    created: getBoolQueryParam(source, "created"),
    discordLabel: getBoolQueryParam(source, "discordLabel"),
    avatarDecoration: getBoolQueryParam(source, "avatarDecoration"),
    primaryGuild: getBoolQueryParam(source, "primaryGuild"),
  };
}

export function parseLargeCardParams(
  source: QueryParamSource,
  overrideId?: string | null,
): LargeCardParams {
  return {
    id: overrideId ?? getQueryParam(source, "id"),
    bg: parseHexColor(getQueryParam(source, "bg")),
    bg1: parseHexColor(getQueryParam(source, "bg1")),
    bg2: parseHexColor(getQueryParam(source, "bg2")),
    angle: parseAngle(getQueryParam(source, "angle"), "180"),
    bannerColor: parseHexColor(getQueryParam(source, "bannerColor")),
    bannerID: getQueryParam(source, "bannerID"),
    bannerImage: getQueryParam(source, "bannerImage"),
    wantAccentColor: getBoolQueryParam(source, "wantAccentColor"),
    wantBannerImage: getBoolQueryParam(source, "wantBannerImage"),
    aboutMe: safeDecodeURIComponent(getQueryParam(source, "aboutMe")),
    pronouns: safeDecodeURIComponent(getQueryParam(source, "pronouns")),
    activity: getBoolQueryParam(source, "activity"),
    mood: getBoolQueryParam(source, "mood"),
    created: getBoolQueryParam(source, "created"),
    discordLabel: getBoolQueryParam(source, "discordLabel"),
    avatarDecoration: getBoolQueryParam(source, "avatarDecoration"),
    primaryGuild: getBoolQueryParam(source, "primaryGuild"),
  };
}

export function buildRefinerQuery(params: {
  wantAccentColor?: boolean;
  wantBannerImage?: boolean;
  avatarDecoration?: boolean;
  primaryGuild?: boolean;
  activity?: boolean;
}): URLSearchParams {
  const query = new URLSearchParams();
  if (params.wantAccentColor || params.wantBannerImage) {
    query.set("full", "true");
  }
  const extendedData: string[] = [];
  if (params.avatarDecoration) extendedData.push("avatarDecoration");
  if (params.primaryGuild) extendedData.push("primaryGuild");
  if (params.activity) extendedData.push("activity");
  if (extendedData.length > 0) {
    query.set("extend", extendedData.join(","));
  }
  return query;
}

// ---------------------------------------------------------------------------
// Color & contrast math
// ---------------------------------------------------------------------------

export function hexToRgb(
  hex: string,
): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: Number.parseInt(result[1], 16),
        g: Number.parseInt(result[2], 16),
        b: Number.parseInt(result[3], 16),
      }
    : null;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

export function lerpHexColor(
  colorA: string,
  colorB: string,
  t: number,
): string {
  const a = hexToRgb(colorA);
  const b = hexToRgb(colorB);
  if (!a || !b) return colorA;
  const clamped = Math.max(0, Math.min(1, t));
  return rgbToHex(
    a.r + (b.r - a.r) * clamped,
    a.g + (b.g - a.g) * clamped,
    a.b + (b.b - a.b) * clamped,
  );
}

export function blendColors(
  colorA: string,
  colorB: string,
): string | undefined {
  const a = hexToRgb(colorA);
  const b = hexToRgb(colorB);
  if (!a || !b) return undefined;
  return lerpHexColor(colorA, colorB, 0.5);
}

export function bgIsLight(color: { r: number; g: number; b: number }): boolean {
  const brightness = (color.r * 299 + color.g * 587 + color.b * 114) / 1000;
  return brightness > 186;
}

/**
 * Sample the approximate color of a CSS `linear-gradient(angleDeg, bg1 0%, bg2 100%)`
 * at normalized point (nx, ny) in [0, 1] x [0, 1] (top-left origin).
 * Used to match circular status/avatar cutouts smoothly against gradient backgrounds.
 */
export function sampleLinearGradientColor(
  bg1: string,
  bg2: string,
  angleDeg: number,
  width: number,
  height: number,
  px: number,
  py: number,
): string {
  const rad = (angleDeg * Math.PI) / 180;
  // CSS angle: 0deg points up (0, -1), 90deg points right (1, 0), 180deg points down (0, 1)
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const halfLen = (Math.abs(width * dx) + Math.abs(height * dy)) / 2;
  if (halfLen <= 0) return lerpHexColor(bg1, bg2, 0.5);
  const cx = px - width / 2;
  const cy = py - height / 2;
  const proj = cx * dx + cy * dy;
  const t = (proj + halfLen) / (2 * halfLen);
  return lerpHexColor(bg1, bg2, t);
}

export function resolveSmallCardColors(
  params: Pick<SmallCardParams, "bg" | "bg1" | "bg2" | "angle" | "wantAccentColor">,
  accentColor: string | null | undefined,
  status: string,
) {
  const fallbackBg =
    params.bg ??
    (params.wantAccentColor ? parseHexColor(accentColor) : null) ??
    "#2b2d31";

  if (params.bg1 && params.bg2) {
    const angleNum = Number.parseInt(params.angle, 10) || 0;
    const background = `linear-gradient(${params.angle}deg, ${params.bg1} 0%, ${params.bg2} 100%)`;
    const blended = blendColors(params.bg1, params.bg2) ?? fallbackBg;
    const rgb = hexToRgb(blended);
    const textColor = rgb && bgIsLight(rgb) ? "#202225" : "white";
    const mutedTextColor =
      status === "offline" && textColor !== "white" ? "#5d5f6b" : textColor;
    // Status icon center on SmallCard is around (308, 326) in 1350x450
    const cutoutColor = sampleLinearGradientColor(
      params.bg1,
      params.bg2,
      angleNum,
      SMALL_CARD_WIDTH,
      SMALL_CARD_HEIGHT,
      308,
      326,
    );
    return { background, textColor, mutedTextColor, cutoutColor };
  }

  const rgb = hexToRgb(fallbackBg);
  const textColor = rgb && bgIsLight(rgb) ? "#202225" : "white";
  const mutedTextColor =
    status === "offline" && textColor !== "white" ? "#5d5f6b" : textColor;
  return {
    background: fallbackBg,
    textColor,
    mutedTextColor,
    cutoutColor: fallbackBg,
  };
}

export function resolveLargeCardColors(
  params: Pick<
    LargeCardParams,
    "bg" | "bg1" | "bg2" | "angle" | "bannerColor" | "wantAccentColor" | "wantBannerImage"
  >,
  accentColor: string | null | undefined,
) {
  const solidBg = params.bg ?? "#111214";
  const parsedAccent = parseHexColor(accentColor);
  const bannerBgColor =
    (params.wantAccentColor || params.wantBannerImage) && parsedAccent
      ? parsedAccent
      : params.bannerColor ?? "#212121";

  if (params.bg1 && params.bg2) {
    const angleNum = Number.parseInt(params.angle, 10) || 180;
    const background = `linear-gradient(${params.angle}deg, ${params.bg1} 0%, ${params.bg2} 100%)`;
    const blended = blendColors(params.bg1, params.bg2) ?? solidBg;
    const rgb = hexToRgb(blended);
    const textColor = rgb && bgIsLight(rgb) ? "#202225" : "white";
    const dimmedColor =
      textColor === "white"
        ? "rgba(255, 255, 255, 0.75)"
        : "rgba(0, 0, 0, 0.75)";
    const boxBackgroundColor =
      textColor === "white"
        ? "rgba(0, 0, 0, 0.3)"
        : "rgba(255, 255, 255, 0.7)";
    // Avatar center sits around y=300 on a ~750px card -> sample top ~35% of gradient
    const cutoutColor = sampleLinearGradientColor(
      params.bg1,
      params.bg2,
      angleNum,
      LARGE_CARD_WIDTH,
      780,
      140,
      300,
    );
    return {
      background,
      textColor,
      dimmedColor,
      boxBackgroundColor,
      bannerBgColor,
      cutoutColor,
    };
  }

  const rgb = hexToRgb(solidBg);
  const textColor = rgb && bgIsLight(rgb) ? "#202225" : "white";
  const dimmedColor =
    textColor === "white"
      ? "rgba(255, 255, 255, 0.75)"
      : "rgba(0, 0, 0, 0.75)";
  const boxBackgroundColor =
    textColor === "white" ? "rgba(0, 0, 0, 0.3)" : "rgba(255, 255, 255, 0.7)";

  return {
    background: solidBg,
    textColor,
    dimmedColor,
    boxBackgroundColor,
    bannerBgColor,
    cutoutColor: solidBg,
  };
}

// ---------------------------------------------------------------------------
// Text, Date, Time & Media formatting
// ---------------------------------------------------------------------------

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatCardDate(date: string): string {
  const monthIdx = Number(date.slice(0, 2)) - 1;
  const monthName = SHORT_MONTHS[monthIdx];
  return monthName
    ? `${monthName} ${date.slice(3, 5)}, ${date.slice(6, 10)}`
    : date;
}

export function getSmallCardTitleSize(
  displayName: string | null | undefined,
): number {
  const length = displayName?.length ?? 0;
  if (!length || length > 25) return 45;
  if (length > 20) return 50;
  if (length > 15) return 60;
  if (length > 10) return 80;
  return 85;
}

export function getLargeCardTitleSize(
  displayName: string | null | undefined,
): number {
  const length = displayName?.length ?? 0;
  if (!length) return 20;
  if (length > 30) return 25;
  if (length > 25) return 30;
  if (length > 20) return 35;
  if (length > 15) return 40;
  return 45;
}

export function getSmallCardActivityText(
  activity: ActivityType,
): { prefix: string; detail: string } | null {
  switch (activity.type) {
    case "listening":
      return {
        prefix: "Listening to ",
        detail:
          activity.platform && activity.artists
            ? activity.artists.join(", ")
            : activity.state ?? activity.name ?? "",
      };
    case "watching":
      return { prefix: "Watching ", detail: activity.name ?? "" };
    case "playing":
      return { prefix: "Playing ", detail: activity.name ?? "" };
    case "streaming":
      return {
        prefix: "Streaming ",
        detail: activity.details ?? activity.name ?? "",
      };
    case "competing":
      return { prefix: "Competing in ", detail: activity.name ?? "" };
    default:
      return null;
  }
}

export function formatMilliseconds(milliseconds: number): string {
  const safeMs = Math.max(0, Number.isFinite(milliseconds) ? milliseconds : 0);
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

function toEpochMs(value: string | number | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const asNum = Number(value);
    if (Number.isFinite(asNum)) return asNum;
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function getListeningProgress(
  timestamps: { start?: string | number; end?: string | number } | undefined,
  now: number,
): { elapsedTime: string; totalTime: string; progress: number } | null {
  const startTime = toEpochMs(timestamps?.start);
  const endTime = toEpochMs(timestamps?.end);
  if (startTime === null || endTime === null || endTime <= startTime) {
    return null;
  }
  const totalTime = endTime - startTime;
  const elapsedTime = Math.max(0, Math.min(now - startTime, totalTime));
  const progress = Math.max(0, Math.min(100, (elapsedTime / totalTime) * 100));

  return {
    elapsedTime: formatMilliseconds(elapsedTime),
    totalTime: formatMilliseconds(totalTime),
    progress,
  };
}

export function getPlayingElapsed(
  timestamps: { start?: string | number } | undefined,
  now: number,
): string | null {
  const startTime = toEpochMs(timestamps?.start);
  if (startTime === null) return null;
  return formatMilliseconds(Math.max(0, now - startTime));
}

export function formatActivityImageUrl(encodedUrl: string): string {
  const startIndex = encodedUrl.indexOf("https/");
  if (startIndex === -1) {
    return encodedUrl.startsWith("http") ? encodedUrl : "";
  }
  const url = safeDecodeURIComponent(
    encodedUrl.slice(startIndex).replace("https/", ""),
  );
  return url ? `https://${url}` : "";
}

export function getDiscordAppAssetUrl(appId: string, imageId: string): string {
  return `https://cdn.discordapp.com/app-assets/${appId}/${imageId}.png`;
}

export function getDiscordEmojiUrl(
  emoji: EmojiType,
  preferStatic = false,
): string | null {
  if (!emoji.id) return null;
  const ext = emoji.animated && !preferStatic ? "gif" : "png";
  return `https://cdn.discordapp.com/emojis/${emoji.id}.${ext}`;
}

export function getTwemojiUrl(unicodeEmoji: string): string | null {
  const trimmed = unicodeEmoji.trim();
  if (!trimmed) return null;

  const codepoints: string[] = [];
  for (const ch of Array.from(trimmed)) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined) {
      codepoints.push(cp.toString(16));
    }
  }
  if (codepoints.length === 0) return null;

  // Official Twemoji convention: drop FE0F unless ZWJ (200D) is present
  const hasZwj = codepoints.includes("200d");
  const normalized = hasZwj
    ? codepoints
    : codepoints.filter((cp) => cp !== "fe0f");

  if (normalized.length === 0) return null;
  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/${normalized.join("-")}.svg`;
}

export function resolveMoodEmojiUrl(
  mood: MoodType | null,
  preferStatic = false,
): string | null {
  if (!mood?.emoji) return null;
  if (mood.emoji.id) {
    return getDiscordEmojiUrl(mood.emoji, preferStatic);
  }
  if (mood.emoji.name) {
    return getTwemojiUrl(mood.emoji.name);
  }
  return null;
}

export function resolveActivityImages(activity: ActivityType | null): {
  primary: string | null;
  secondary: string | null;
} {
  if (!activity) return { primary: null, secondary: null };

  if (activity.type === "listening") {
    if (activity.platform && activity.album?.cover) {
      return { primary: activity.album.cover, secondary: null };
    }
    if (activity.assets?.large_image) {
      return {
        primary: formatActivityImageUrl(activity.assets.large_image) || null,
        secondary: null,
      };
    }
    return { primary: null, secondary: null };
  }

  const resolveAsset = (imageName?: string): string | null => {
    if (!imageName) return null;
    if (imageName.startsWith("data:")) return imageName;
    if (imageName.includes("https")) {
      return formatActivityImageUrl(imageName) || null;
    }
    if (activity.application_id) {
      return getDiscordAppAssetUrl(activity.application_id, imageName);
    }
    return null;
  };

  const largeImage = activity.assets?.large_image;
  const smallImage = activity.assets?.small_image;
  const primary =
    activity.app_icon || resolveAsset(largeImage ?? smallImage) || null;
  const secondary =
    largeImage && smallImage ? resolveAsset(smallImage) : null;

  return { primary, secondary };
}

export function getBannerUrlFromR2(
  r2BucketUrl: string,
  userId: string,
  bannerId: string,
): string {
  const base = r2BucketUrl.replace(/\/+$/, "");
  return `${base}/banners/${userId}/${bannerId}`;
}

export function resolveBannerImageUrl(
  params: Pick<LargeCardParams, "id" | "bannerID" | "bannerImage" | "wantBannerImage">,
  userBanner: string | null | undefined,
  r2BucketUrl = DEFAULT_R2_BUCKET_URL,
): string | null {
  if (params.bannerImage) return params.bannerImage;
  if (params.bannerID && params.id) {
    return getBannerUrlFromR2(r2BucketUrl, params.id, params.bannerID);
  }
  if (params.wantBannerImage && userBanner) {
    return userBanner;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Shared View-Model builders (used identically by Frontend & Backend)
// ---------------------------------------------------------------------------

export function getUserActivities(
  user: Pick<RefinerResponse, "activity" | "activities"> | null | undefined,
): ActivityType[] {
  if (!user) return [];
  if (Array.isArray(user.activities)) return user.activities;
  return user.activity ? [user.activity] : [];
}

export function buildSmallCardProps(
  user: RefinerResponse,
  params: SmallCardParams,
  options?: { preferStaticEmoji?: boolean },
): SmallCardViewProps {
  const status = user.status || "offline";
  const displayName = params.displayUsername
    ? user.username
    : user.display_name;
  const colors = resolveSmallCardColors(params, user.accent_color, status);
  const mood = params.mood ? user.mood : null;
  const activity = params.activity ? (getUserActivities(user)[0] ?? null) : null;

  return {
    displayName: displayName || "",
    avatar: user.avatar,
    avatarDecoration: params.avatarDecoration ? user.avatar_decoration : null,
    status,
    createdDate: params.created ? user.created_at : null,
    activity,
    mood,
    primaryGuild: params.primaryGuild ? user.primary_guild : null,
    background: colors.background,
    textColor: colors.textColor,
    mutedTextColor: colors.mutedTextColor,
    cutoutColor: colors.cutoutColor,
    discordLabel: params.discordLabel,
    emojiImageUrl: resolveMoodEmojiUrl(mood, options?.preferStaticEmoji),
  };
}

export function buildLargeCardProps(
  user: RefinerResponse,
  params: LargeCardParams,
  options: {
    now: number;
    r2BucketUrl?: string;
    preferStaticEmoji?: boolean;
  },
): LargeCardViewProps {
  const status = user.status || "offline";
  const colors = resolveLargeCardColors(params, user.accent_color);
  const mood = params.mood ? user.mood : null;
  const activities = params.activity
    ? getUserActivities(user).map((activity) => {
        const images = resolveActivityImages(activity);
        return {
          activity,
          primaryImageUrl: images.primary,
          secondaryImageUrl: images.secondary,
        };
      })
    : [];

  return {
    displayName: user.display_name || "",
    username: user.username || "",
    avatar: user.avatar,
    avatarDecoration: params.avatarDecoration ? user.avatar_decoration : null,
    status,
    createdDate: params.created ? user.created_at : null,
    bannerImage: resolveBannerImageUrl(
      params,
      user.banner,
      options.r2BucketUrl ?? DEFAULT_R2_BUCKET_URL,
    ),
    bannerBgColor: colors.bannerBgColor,
    aboutMe: params.aboutMe,
    pronouns: params.pronouns,
    activities,
    mood,
    primaryGuild: params.primaryGuild ? user.primary_guild : null,
    background: colors.background,
    textColor: colors.textColor,
    dimmedColor: colors.dimmedColor,
    boxBackgroundColor: colors.boxBackgroundColor,
    cutoutColor: colors.cutoutColor,
    discordLabel: params.discordLabel,
    emojiImageUrl: resolveMoodEmojiUrl(mood, options.preferStaticEmoji),
    now: options.now,
  };
}

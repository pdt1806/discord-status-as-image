import { readFile } from "node:fs/promises";
import { LRUCache } from "lru-cache";
import type { Font } from "satori";

const BASE_SUBSETS = [
  { subset: "latin", name: "Noto Sans SC" },
  { subset: "latin-ext", name: "Noto Sans SC Latin Ext" },
  { subset: "vietnamese", name: "Noto Sans SC Vietnamese" },
  { subset: "cyrillic", name: "Noto Sans SC Cyrillic" },
  { subset: "90", name: "Noto Sans SC Symbols" },
] as const;

const FONT_WEIGHTS = [400, 600, 700] as const;

const loadLocalFont = (relativePath: string) =>
  readFile(new URL(relativePath, import.meta.url));

let baseFontsPromise: Promise<Font[]> | undefined;
let cjkFontsPromise: Promise<Font[]> | undefined;

export function getCardFonts(): Promise<Font[]> {
  if (!baseFontsPromise) {
    baseFontsPromise = Promise.all(
      BASE_SUBSETS.flatMap(({ subset, name }) =>
        FONT_WEIGHTS.map(async (weight): Promise<Font> => ({
          name,
          data: await loadLocalFont(
            `../../node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-${subset}-${weight}-normal.woff`,
          ),
          weight,
          style: "normal",
        })),
      ),
    ).catch((error) => {
      baseFontsPromise = undefined;
      throw error;
    });
  }
  return baseFontsPromise;
}

function getCjkFonts(): Promise<Font[]> {
  if (!cjkFontsPromise) {
    cjkFontsPromise = Promise.all(
      FONT_WEIGHTS.map(async (weight): Promise<Font> => ({
        name: "Noto Sans SC CJK",
        data: await loadLocalFont(
          `../../node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-${weight}-normal.woff`,
        ),
        weight,
        style: "normal",
      })),
    ).catch((error) => {
      cjkFontsPromise = undefined;
      throw error;
    });
  }
  return cjkFontsPromise;
}

const dynamicFontCache = new LRUCache<string, { value: Font[] | null }>({
  max: 300,
  ttl: 1000 * 60 * 60, // 1 hour
});

const twemojiCache = new LRUCache<string, { value: string | null }>({
  max: 200,
  ttl: 1000 * 60 * 60 * 24, // 24 hours
});

const LANG_FONT_FAMILIES: Record<string, string[]> = {
  "zh-CN": ["Noto+Sans+SC"],
  "zh-TW": ["Noto+Sans+TC", "Noto+Sans+SC"],
  "zh-HK": ["Noto+Sans+HK", "Noto+Sans+SC"],
  "ja-JP": ["Noto+Sans+JP", "Noto+Sans+SC"],
  "ko-KR": ["Noto+Sans+KR"],
  "th-TH": ["Noto+Sans+Thai"],
  "ar-AR": ["Noto+Sans+Arabic"],
  "he-IL": ["Noto+Sans+Hebrew"],
  devanagari: ["Noto+Sans+Devanagari"],
};

/**
 * Detect Google Fonts Noto Sans families from the actual Unicode scripts
 * present in a text segment (handles Yi, Cherokee, Runic, Canadian Aboriginal,
 * Math/Symbols, etc. commonly used in stylized Discord display names).
 */
const SCRIPT_FONT_RULES: Array<{ test: RegExp; families: string[] }> = [
  { test: /\p{Script=Yi}/u, families: ["Noto+Sans+Yi"] },
  { test: /\p{Script=Cherokee}/u, families: ["Noto+Sans+Cherokee"] },
  {
    test: /\p{Script=Canadian_Aboriginal}/u,
    families: ["Noto+Sans+Canadian+Aboriginal"],
  },
  { test: /\p{Script=Runic}/u, families: ["Noto+Sans+Runic"] },
  { test: /\p{Script=Coptic}/u, families: ["Noto+Sans+Coptic"] },
  { test: /\p{Script=Gothic}/u, families: ["Noto+Sans+Gothic"] },
  { test: /\p{Script=Armenian}/u, families: ["Noto+Sans+Armenian"] },
  { test: /\p{Script=Georgian}/u, families: ["Noto+Sans+Georgian"] },
  { test: /\p{Script=Ethiopic}/u, families: ["Noto+Sans+Ethiopic"] },
  { test: /\p{Script=Bengali}/u, families: ["Noto+Sans+Bengali"] },
  { test: /\p{Script=Tamil}/u, families: ["Noto+Sans+Tamil"] },
  { test: /\p{Script=Telugu}/u, families: ["Noto+Sans+Telugu"] },
  { test: /\p{Script=Kannada}/u, families: ["Noto+Sans+Kannada"] },
  { test: /\p{Script=Malayalam}/u, families: ["Noto+Sans+Malayalam"] },
  { test: /\p{Script=Gujarati}/u, families: ["Noto+Sans+Gujarati"] },
  { test: /\p{Script=Gurmukhi}/u, families: ["Noto+Sans+Gurmukhi"] },
  { test: /\p{Script=Khmer}/u, families: ["Noto+Sans+Khmer"] },
  { test: /\p{Script=Myanmar}/u, families: ["Noto+Sans+Myanmar"] },
  { test: /\p{Script=Lao}/u, families: ["Noto+Sans+Lao"] },
  { test: /\p{Script=Sinhala}/u, families: ["Noto+Sans+Sinhala"] },
  { test: /\p{Script=Tibetan}/u, families: ["Noto+Serif+Tibetan"] },
  { test: /\p{Script=Thai}/u, families: ["Noto+Sans+Thai"] },
  { test: /\p{Script=Arabic}/u, families: ["Noto+Sans+Arabic"] },
  { test: /\p{Script=Hebrew}/u, families: ["Noto+Sans+Hebrew"] },
  { test: /\p{Script=Devanagari}/u, families: ["Noto+Sans+Devanagari"] },
  { test: /\p{Script=Hangul}/u, families: ["Noto+Sans+KR"] },
  {
    test: /[\p{Script=Hiragana}\p{Script=Katakana}]/u,
    families: ["Noto+Sans+JP"],
  },
  { test: /\p{Script=Greek}/u, families: ["Noto+Sans"] },
  {
    test: /[\u{1D400}-\u{1D7FF}\u2200-\u22FF\u27C0-\u27EF\u2980-\u2AFF]/u,
    families: ["Noto+Sans+Math"],
  },
  {
    test: /[\u2100-\u2BFF\u{1F100}-\u{1F2FF}]/u,
    families: ["Noto+Sans+Symbols", "Noto+Sans+Symbols+2"],
  },
];

function detectFamiliesForSegment(code: string, segment: string): string[] {
  const familySet = new Set<string>();

  for (const c of code.split("|")) {
    const mapped = LANG_FONT_FAMILIES[c];
    if (mapped) {
      for (const family of mapped) {
        if (family !== "Noto+Sans+SC") familySet.add(family);
      }
    }
  }

  for (const rule of SCRIPT_FONT_RULES) {
    if (rule.test.test(segment)) {
      for (const family of rule.families) {
        familySet.add(family);
      }
    }
  }

  // Always include Noto Sans + Symbols 2 as a broad fallback for "unknown"
  if (familySet.size === 0 || code.includes("unknown")) {
    familySet.add("Noto+Sans");
    familySet.add("Noto+Sans+Symbols+2");
  }

  return Array.from(familySet);
}

const LEGACY_TTF_UA =
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1";

async function fetchGoogleFontCss(
  family: string,
  text: string,
): Promise<string | null> {
  const encodedText = encodeURIComponent(text);
  const multiWeightUrl = `https://fonts.googleapis.com/css2?family=${family}:wght@400;600;700&text=${encodedText}`;
  const res = await fetch(multiWeightUrl, {
    headers: { "User-Agent": LEGACY_TTF_UA },
    signal: AbortSignal.timeout(3000),
  });
  if (res.ok) return res.text();

  // Many script-specific Noto fonts (e.g. Noto Sans Yi, Symbols 2, Math) only ship weight 400
  if (res.status === 400) {
    const singleWeightUrl = `https://fonts.googleapis.com/css2?family=${family}&text=${encodedText}`;
    const fallbackRes = await fetch(singleWeightUrl, {
      headers: { "User-Agent": LEGACY_TTF_UA },
      signal: AbortSignal.timeout(3000),
    });
    if (fallbackRes.ok) return fallbackRes.text();
  }

  return null;
}

async function fetchGoogleFontSubset(
  family: string,
  text: string,
): Promise<Font[] | null> {
  try {
    const css = await fetchGoogleFontCss(family, text);
    if (!css) return null;

    const matches = Array.from(
      css.matchAll(
        /font-weight:\s*(\d+);[\s\S]*?src:\s*url\(([^)]+)\)\s*format\(['"]?(?:truetype|opentype|woff)['"]?\)/g,
      ),
    );
    if (matches.length === 0) return null;

    const fontName = `${family.replace(/\+/g, " ")} [${text}]`;
    const loaded = await Promise.all(
      matches.map(async (match): Promise<Font | null> => {
        const weight = Number(match[1]);
        const url = match[2].replace(/^['"]|['"]$/g, "");
        const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
        if (!res.ok) return null;
        return {
          name: fontName,
          data: await res.arrayBuffer(),
          weight: weight === 600 || weight === 700 ? weight : 400,
          style: "normal",
        };
      }),
    );

    const valid = loaded.filter((font): font is Font => font !== null);
    if (valid.length === 0) return null;

    // If a script font only ships weight 400, register the same buffer for 600/700
    // so bold display names match it immediately without falling back to tofu.
    if (valid.length === 1 && valid[0].weight === 400) {
      const base = valid[0];
      return [
        base,
        { ...base, weight: 600 },
        { ...base, weight: 700 },
      ];
    }

    return valid;
  } catch {
    return null;
  }
}

async function fetchDynamicFonts(
  families: string[],
  segment: string,
): Promise<Font[]> {
  const uniqueChars = Array.from(new Set(segment)).sort().join("");
  const results: Font[] = [];

  await Promise.all(
    families.map(async (family) => {
      const cacheKey = `${family}:${uniqueChars}`;
      const cached = dynamicFontCache.get(cacheKey);
      if (cached) {
        if (cached.value) results.push(...cached.value);
        return;
      }

      const fonts = await fetchGoogleFontSubset(family, uniqueChars);
      dynamicFontCache.set(cacheKey, { value: fonts });
      if (fonts) results.push(...fonts);
    }),
  );

  return results;
}

export async function loadAdditionalAsset(
  code: string,
  segment: string,
): Promise<string | Font[]> {
  if (code === "emoji") {
    const codepoints = Array.from(segment)
      .map((ch) => ch.codePointAt(0)?.toString(16))
      .filter((cp): cp is string => Boolean(cp));
    const hasZwj = codepoints.includes("200d");
    const normalized = hasZwj
      ? codepoints
      : codepoints.filter((cp) => cp !== "fe0f");
    if (normalized.length === 0) return [];

    const key = normalized.join("-");
    const cached = twemojiCache.get(key);
    if (cached) return cached.value ?? [];

    try {
      const url = `https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/${key}.svg`;
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (!res.ok) {
        twemojiCache.set(key, { value: null }, { ttl: 1000 * 60 });
        return [];
      }
      const svgText = await res.text();
      const dataUri = `data:image/svg+xml;base64,${Buffer.from(svgText).toString("base64")}`;
      twemojiCache.set(key, { value: dataUri });
      return dataUri;
    } catch {
      return [];
    }
  }

  const codes = code.split("|");
  const fonts: Font[] = [];

  if (codes.some((c) => c === "zh-CN" || c === "zh-TW" || c === "zh-HK")) {
    fonts.push(...(await getCjkFonts()));
  }

  const families = detectFamiliesForSegment(code, segment);
  if (families.length > 0) {
    fonts.push(...(await fetchDynamicFonts(families, segment)));
  }

  return fonts;
}

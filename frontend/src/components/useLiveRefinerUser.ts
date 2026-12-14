import { useEffect, useState } from "react";
import { buildRefinerQuery, type RefinerResponse } from "../cards";
import { refinerAPI } from "../utils/const";

const LIVE_POLL_INTERVAL_MS = 15_000;

export function useLiveRefinerUser(
  id: string | null,
  flags: {
    wantAccentColor?: boolean;
    wantBannerImage?: boolean;
    avatarDecoration?: boolean;
    primaryGuild?: boolean;
    activity?: boolean;
  },
): RefinerResponse | null {
  const [user, setUser] = useState<RefinerResponse | null>(null);

  const query = buildRefinerQuery(flags).toString();

  useEffect(() => {
    if (!id) return undefined;

    let cancelled = false;
    let activeController: AbortController | null = null;

    const fetchUser = async () => {
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const url = `${refinerAPI}/user/${encodeURIComponent(id)}${query ? `?${query}` : ""}`;
        const res = await fetch(url, {
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as RefinerResponse;
        if (!cancelled) {
          setUser(data);
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          console.error("Failed to fetch live Discord status", error);
        }
      }
    };

    void fetchUser();
    const intervalId = window.setInterval(() => {
      void fetchUser();
    }, LIVE_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      activeController?.abort();
      window.clearInterval(intervalId);
    };
  }, [id, query]);

  return user;
}

export function useCardScale(cardWidth: number): number {
  const [ratio, setRatio] = useState(() =>
    typeof window !== "undefined" ? Math.min(1, window.innerWidth / cardWidth) : 1,
  );

  useEffect(() => {
    const updateRatio = () => {
      setRatio(Math.min(1, window.innerWidth / cardWidth));
    };
    updateRatio();
    window.addEventListener("resize", updateRatio);
    return () => window.removeEventListener("resize", updateRatio);
  }, [cardWidth]);

  return ratio;
}

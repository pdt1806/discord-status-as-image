import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import {
  buildLargeCardProps,
  DEFAULT_R2_BUCKET_URL,
  getUserActivities,
  LARGE_CARD_WIDTH,
  LargeCardView,
  parseLargeCardParams,
  resolveBannerImageUrl,
  resolveLargeCardColors,
} from "../../cards";
import { R2_BUCKET } from "../../utils/const";
import { useCardScale, useLiveRefinerUser } from "../useLiveRefinerUser";

const LargeCard = () => {
  const { search } = useLocation();
  const params = useMemo(
    () => parseLargeCardParams(new URLSearchParams(search)),
    [search],
  );

  const user = useLiveRefinerUser(params.id, params);
  const ratio = useCardScale(LARGE_CARD_WIDTH);
  const [now, setNow] = useState(() => Date.now());
  const [bannerFailed, setBannerFailed] = useState(false);

  const r2BucketUrl = R2_BUCKET || DEFAULT_R2_BUCKET_URL;
  const resolvedBannerUrl = useMemo(
    () => resolveBannerImageUrl(params, user?.banner, r2BucketUrl),
    [params, user?.banner, r2BucketUrl],
  );

  useEffect(() => {
    setBannerFailed(false);
  }, [resolvedBannerUrl]);

  const hasTimedActivity = Boolean(
    params.activity &&
      getUserActivities(user).some((act) => Boolean(act.timestamps?.start)),
  );

  useEffect(() => {
    if (!hasTimedActivity) return undefined;

    setNow(Date.now());
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [hasTimedActivity]);

  const cardProps = useMemo(() => {
    if (user) {
      const built = buildLargeCardProps(user, params, {
        now,
        r2BucketUrl,
      });
      return {
        ...built,
        bannerImage: bannerFailed ? null : built.bannerImage,
      };
    }

    const colors = resolveLargeCardColors(params, null);
    return {
      displayName: "",
      username: "",
      avatar: null,
      avatarDecoration: null,
      status: "offline",
      createdDate: null,
      bannerImage: bannerFailed ? null : resolvedBannerUrl,
      bannerBgColor: colors.bannerBgColor,
      aboutMe: params.aboutMe,
      pronouns: params.pronouns,
      activities: [],
      mood: null,
      primaryGuild: null,
      background: colors.background,
      textColor: colors.textColor,
      dimmedColor: colors.dimmedColor,
      boxBackgroundColor: colors.boxBackgroundColor,
      cutoutColor: colors.cutoutColor,
      discordLabel: params.discordLabel,
      emojiImageUrl: null,
      now,
    };
  }, [user, params, now, r2BucketUrl, bannerFailed, resolvedBannerUrl]);

  return (
    <a
      href={`https://discord.com/users/${params.id ?? ""}`}
      target="_blank"
      rel="noreferrer"
      style={{ textDecoration: "none", display: "block" }}
    >
      <Helmet>
        <title>{`${params.id ?? ""} - Large - Discord Status as Image`}</title>
      </Helmet>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          transformOrigin: "top left",
          transform: ratio < 1 ? `scale(${ratio})` : undefined,
        }}
      >
        <LargeCardView
          {...cardProps}
          onBannerError={() => setBannerFailed(true)}
        />
      </div>
    </a>
  );
};

export default LargeCard;

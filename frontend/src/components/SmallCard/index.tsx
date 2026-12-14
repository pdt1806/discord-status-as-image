import { useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import {
  buildSmallCardProps,
  parseSmallCardParams,
  resolveSmallCardColors,
  SMALL_CARD_WIDTH,
  SmallCardView,
} from "../../cards";
import { useCardScale, useLiveRefinerUser } from "../useLiveRefinerUser";

const SmallCard = () => {
  const { search } = useLocation();
  const params = useMemo(
    () => parseSmallCardParams(new URLSearchParams(search)),
    [search],
  );

  const user = useLiveRefinerUser(params.id, params);
  const ratio = useCardScale(SMALL_CARD_WIDTH);

  const cardProps = useMemo(() => {
    if (user) {
      return buildSmallCardProps(user, params);
    }
    const colors = resolveSmallCardColors(params, null, "offline");
    return {
      displayName: "",
      avatar: null,
      avatarDecoration: null,
      status: "offline",
      createdDate: null,
      activity: null,
      mood: null,
      primaryGuild: null,
      background: colors.background,
      textColor: colors.textColor,
      mutedTextColor: colors.mutedTextColor,
      cutoutColor: colors.cutoutColor,
      discordLabel: params.discordLabel,
      emojiImageUrl: null,
    };
  }, [user, params]);

  return (
    <a
      href={`https://discord.com/users/${params.id ?? ""}`}
      target="_blank"
      rel="noreferrer"
      style={{ textDecoration: "none", display: "block" }}
    >
      <Helmet>
        <title>{`${params.id ?? ""} - Small - Discord Status as Image`}</title>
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
        <SmallCardView {...cardProps} />
      </div>
    </a>
  );
};

export default SmallCard;

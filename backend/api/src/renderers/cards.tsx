import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import {
  buildLargeCardProps,
  buildSmallCardProps,
  LARGE_CARD_WIDTH,
  LargeCardView,
  SMALL_CARD_HEIGHT,
  SMALL_CARD_WIDTH,
  SmallCardView,
  type LargeCardParams,
  type RefinerResponse,
  type SmallCardParams,
} from "../../../../frontend/src/cards";
import { getCardFonts, loadAdditionalAsset } from "./fonts";
import { fetchImageAsDataUri } from "./images";

export async function renderSmallCardSvg(
  user: RefinerResponse,
  params: SmallCardParams,
): Promise<string> {
  const baseProps = buildSmallCardProps(user, params, {
    preferStaticEmoji: true,
  });

  const [fonts, avatar, avatarDecoration, guildBadge, emojiImageUrl] =
    await Promise.all([
      getCardFonts(),
      fetchImageAsDataUri(baseProps.avatar),
      fetchImageAsDataUri(baseProps.avatarDecoration),
      fetchImageAsDataUri(baseProps.primaryGuild?.badge),
      fetchImageAsDataUri(baseProps.emojiImageUrl),
    ]);

  const props = {
    ...baseProps,
    avatar,
    avatarDecoration,
    primaryGuild: baseProps.primaryGuild
      ? {
          ...baseProps.primaryGuild,
          badge: guildBadge ?? "",
        }
      : null,
    emojiImageUrl,
  };

  return satori(<SmallCardView {...props} />, {
    width: SMALL_CARD_WIDTH,
    height: SMALL_CARD_HEIGHT,
    fonts,
    loadAdditionalAsset,
  });
}

export async function renderLargeCardSvg(
  user: RefinerResponse,
  params: LargeCardParams,
  r2BucketUrl: string,
): Promise<string> {
  const baseProps = buildLargeCardProps(user, params, {
    now: Date.now(),
    r2BucketUrl,
    preferStaticEmoji: true,
  });

  const [
    fonts,
    avatar,
    avatarDecoration,
    bannerImage,
    guildBadge,
    emojiImageUrl,
    activities,
  ] = await Promise.all([
    getCardFonts(),
    fetchImageAsDataUri(baseProps.avatar),
    fetchImageAsDataUri(baseProps.avatarDecoration),
    fetchImageAsDataUri(baseProps.bannerImage),
    fetchImageAsDataUri(baseProps.primaryGuild?.badge),
    fetchImageAsDataUri(baseProps.emojiImageUrl),
    Promise.all(
      baseProps.activities.map(async (item) => {
        const [primaryImageUrl, secondaryImageUrl] = await Promise.all([
          fetchImageAsDataUri(item.primaryImageUrl),
          fetchImageAsDataUri(item.secondaryImageUrl),
        ]);
        return {
          ...item,
          primaryImageUrl,
          secondaryImageUrl,
        };
      }),
    ),
  ]);

  const props = {
    ...baseProps,
    avatar,
    avatarDecoration,
    bannerImage,
    primaryGuild: baseProps.primaryGuild
      ? {
          ...baseProps.primaryGuild,
          badge: guildBadge ?? "",
        }
      : null,
    emojiImageUrl,
    activities,
  };

  return satori(<LargeCardView {...props} />, {
    width: LARGE_CARD_WIDTH,
    fonts,
    loadAdditionalAsset,
  });
}

export function renderSvgToPng(svg: string): Buffer {
  const resvg = new Resvg(svg, {
    font: {
      loadSystemFonts: false,
    },
  });
  return resvg.render().asPng();
}

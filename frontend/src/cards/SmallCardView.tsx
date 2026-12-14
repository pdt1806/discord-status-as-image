import { DiscordAvatar } from "./DiscordAvatar";
import { DiscordLabelBadge, DiscordLogoIcon } from "./Icons";
import { ServerTag } from "./ServerTag";
import type { MoodType, SmallCardViewProps } from "./types";
import {
  CARD_FONT_FAMILY,
  formatCardDate,
  getSmallCardActivityText,
  getSmallCardTitleSize,
  SMALL_CARD_HEIGHT,
  SMALL_CARD_WIDTH,
} from "./utils";

const SUBTITLE_ROW_STYLE = {
  display: "flex",
  alignItems: "center",
  width: "100%",
  maxWidth: 860,
  height: 64,
  marginTop: 12,
  overflow: "hidden",
  fontSize: 40,
  fontWeight: 400,
  whiteSpace: "nowrap",
} as const;

function SmallCardMood({
  mood,
  emojiImageUrl,
  color,
}: {
  mood: MoodType;
  emojiImageUrl?: string | null;
  color: string;
}) {
  const hasMoodText = Boolean(mood.state && mood.state !== "Custom Status");
  const hasMoodEmoji = Boolean(
    mood.emoji && (mood.emoji.id || mood.emoji.name),
  );

  return (
    <div style={{ ...SUBTITLE_ROW_STYLE, color }}>
      {hasMoodEmoji &&
        (emojiImageUrl ? (
          <img
            src={emojiImageUrl}
            alt=""
            width={56}
            height={56}
            style={{
              width: 56,
              height: 56,
              marginRight: hasMoodText ? 16 : 0,
              objectFit: "contain",
              flexShrink: 0,
            }}
          />
        ) : !mood.emoji?.id ? (
          <span
            style={{
              fontSize: 44,
              marginRight: hasMoodText ? 16 : 0,
              flexShrink: 0,
            }}
          >
            {mood.emoji?.name}
          </span>
        ) : null)}
      {hasMoodText && (
        <div
          style={{
            display: "block",
            flexShrink: 1,
            minWidth: 0,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {mood.state}
        </div>
      )}
    </div>
  );
}

function SmallCardActivity({
  prefix,
  detail,
  color,
}: {
  prefix: string;
  detail: string;
  color: string;
}) {
  return (
    <div style={{ ...SUBTITLE_ROW_STYLE, color }}>
      <span style={{ whiteSpace: "pre", flexShrink: 0 }}>{prefix}</span>
      <div
        style={{
          display: "block",
          flexShrink: 1,
          minWidth: 0,
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
          fontWeight: 600,
        }}
      >
        {detail}
      </div>
    </div>
  );
}

export function SmallCardView({
  displayName,
  avatar,
  avatarDecoration,
  status,
  createdDate,
  activity,
  mood,
  primaryGuild,
  background,
  textColor,
  mutedTextColor,
  cutoutColor,
  discordLabel,
  emojiImageUrl,
}: SmallCardViewProps) {
  const activityText = activity ? getSmallCardActivityText(activity) : null;
  const hasMood = Boolean(
    mood &&
    ((mood.state && mood.state !== "Custom Status") ||
      (mood.emoji && (mood.emoji.id || mood.emoji.name))),
  );
  const titleSize = getSmallCardTitleSize(displayName);

  return (
    <div
      id="disi-small-card"
      style={{
        width: SMALL_CARD_WIDTH,
        height: SMALL_CARD_HEIGHT,
        position: "relative",
        display: "flex",
        alignItems: "center",
        padding: "30px 30px 30px 70px",
        boxSizing: "border-box",
        overflow: "hidden",
        background,
        fontFamily: CARD_FONT_FAMILY,
      }}
    >
      <DiscordAvatar
        avatar={avatar}
        avatarDecoration={avatarDecoration}
        status={status}
        size={273}
        statusSize={70}
        cutoutColor={cutoutColor}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          flex: 1,
          minWidth: 0,
          height: "100%",
          marginLeft: 60,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            minHeight: 130,
            gap: 30,
            maxWidth: 920,
          }}
        >
          <div
            style={{
              display: "block",
              flexShrink: 1,
              minWidth: 0,
              color: mutedTextColor,
              fontSize: titleSize,
              fontWeight: 600,
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {displayName}
          </div>
          {primaryGuild && (
            <div style={{ display: "flex", flexShrink: 0, marginTop: 24 }}>
              <ServerTag
                textColor={textColor}
                primaryGuild={primaryGuild}
                size="large"
              />
            </div>
          )}
        </div>

        {hasMood && mood ? (
          <SmallCardMood
            mood={mood}
            emojiImageUrl={emojiImageUrl}
            color={mutedTextColor}
          />
        ) : activityText ? (
          <SmallCardActivity
            prefix={activityText.prefix}
            detail={activityText.detail}
            color={mutedTextColor}
          />
        ) : createdDate ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 15,
              color: mutedTextColor,
              fontSize: 40,
              fontWeight: 400,
              lineHeight: 1.2,
            }}
          >
            <div
              style={{
                display: "flex",
                flexShrink: 0,
                marginRight: 24,
              }}
            >
              <DiscordLogoIcon color={mutedTextColor} size={60} />
            </div>
            <span>{formatCardDate(createdDate)}</span>
          </div>
        ) : null}
      </div>

      {discordLabel && (
        <div
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            display: "flex",
          }}
        >
          <DiscordLabelBadge width={339} height={90} />
        </div>
      )}
    </div>
  );
}

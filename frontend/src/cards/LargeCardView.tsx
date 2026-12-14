import { DiscordAvatar } from "./DiscordAvatar";
import { DiscordLabelBadge } from "./Icons";
import { ServerTag } from "./ServerTag";
import type { ActivityType, LargeCardViewProps, MoodType } from "./types";
import {
  CARD_FONT_FAMILY,
  formatCardDate,
  getLargeCardTitleSize,
  getListeningProgress,
  getPlayingElapsed,
  LARGE_CARD_WIDTH,
} from "./utils";

const SUPPORTED_LARGE_ACTIVITY_TYPES = new Set([
  "playing",
  "listening",
  "streaming",
  "watching",
  "competing",
]);

function MoodBubble({
  mood,
  textColor,
  emojiImageUrl,
}: {
  mood: MoodType;
  textColor: string;
  emojiImageUrl?: string | null;
}) {
  const bg = textColor === "white" ? "#313338" : "#f8fcfc";
  const hasEmoji = Boolean(mood.emoji && (mood.emoji.id || mood.emoji.name));
  const hasText = Boolean(mood.state && mood.state !== "Custom Status");

  if (!hasEmoji && !hasText) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: 280,
        top: 235,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          width: 24,
          height: 24,
          borderRadius: "50%",
          backgroundColor: bg,
          marginLeft: 0,
        }}
      />
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          backgroundColor: bg,
          marginTop: 6,
          marginLeft: 20,
        }}
      />
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          marginTop: -24,
          marginLeft: 12,
          minHeight: 54,
          minWidth: 100,
          maxWidth: 460,
          padding: "12px 24px 20px 24px",
          borderRadius: 32,
          backgroundColor: bg,
          color: textColor,
          fontSize: 23,
          lineHeight: 1.6,
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {hasEmoji &&
          (emojiImageUrl ? (
            <img
              src={emojiImageUrl}
              alt=""
              width={34}
              height={34}
              style={{
                width: 34,
                height: 34,
                marginRight: hasText ? 12 : 0,
                objectFit: "contain",
                flexShrink: 0,
              }}
            />
          ) : !mood.emoji?.id ? (
            <span
              style={{
                fontSize: 28,
                marginRight: hasText ? 12 : 0,
                flexShrink: 0,
              }}
            >
              {mood.emoji?.name}
            </span>
          ) : null)}
        {hasText && (
          <div
            style={{
              display: "flex",
              maxHeight: 66,
              overflow: "hidden",
              wordBreak: "break-word",
            }}
          >
            {mood.state}
          </div>
        )}
      </div>
    </div>
  );
}

function ActivityAssetThumb({
  primaryUrl,
  secondaryUrl,
  background,
}: {
  primaryUrl: string | null | undefined;
  secondaryUrl: string | null | undefined;
  background: string | undefined;
}) {
  if (!primaryUrl) return null;

  const imageSize = 180;

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexShrink: 0,
        width: imageSize,
        height: imageSize,
      }}
    >
      <img
        src={primaryUrl}
        alt=""
        width={imageSize}
        height={imageSize}
        style={{
          width: imageSize,
          height: imageSize,
          borderRadius: 10,
          objectFit: "cover",
        }}
      />
      {secondaryUrl && (
        <div
          style={{
            position: "absolute",
            right: -12,
            bottom: -8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 64,
            height: 64,
            borderRadius: "50%",
            backgroundColor: background,
            overflow: "hidden",
          }}
        >
          <img
            src={secondaryUrl}
            alt=""
            style={{
              width: 54,
              height: 54,
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />
        </div>
      )}
    </div>
  );
}

type LargeActivityLayout = {
  heading: string;
  title?: string;
  multilineTitle?: boolean;
  lines: string[];
};

function getLargeActivityLayout(
  activity: ActivityType,
  elapsed: string | null,
): LargeActivityLayout | null {
  const nonEmpty = (items: Array<string | null | undefined>) =>
    items.filter((item): item is string => Boolean(item));

  switch (activity.type) {
    case "listening":
      return {
        heading: `Listening to ${activity.platform ?? activity.name ?? ""}`,
        title: activity.platform ? activity.name : activity.details,
        lines: nonEmpty([
          activity.platform
            ? (activity.artists ?? []).join(", ")
            : activity.state,
        ]),
      };
    case "playing":
      return {
        heading: "Playing",
        title: activity.name,
        lines: nonEmpty([
          activity.details,
          activity.state,
          elapsed ? `${elapsed} elapsed` : null,
        ]),
      };
    case "streaming":
      return {
        heading: `Live on ${activity.platform ?? ""}`,
        title: activity.details,
        lines: nonEmpty([
          activity.game ? `playing ${activity.game}` : null,
          elapsed ? `${elapsed} elapsed` : null,
        ]),
      };
    case "watching":
    case "competing":
      return {
        heading:
          activity.type === "watching"
            ? `Watching ${activity.name ?? ""}`
            : `Competing in ${activity.name ?? ""}`,
        title: activity.details,
        multilineTitle: true,
        lines: nonEmpty([
          activity.state,
          elapsed ? `${elapsed} elapsed` : null,
        ]),
      };
    default:
      return null;
  }
}

function LargeActivityBox({
  background,
  textColor,
  activity,
  primaryImageUrl,
  secondaryImageUrl,
  now,
}: {
  background: string;
  textColor: string;
  activity: ActivityType;
  primaryImageUrl?: string | null;
  secondaryImageUrl?: string | null;
  now: number;
}) {
  const isListening = activity.type === "listening";
  const listeningProgress = isListening
    ? getListeningProgress(activity.timestamps, now)
    : null;
  const elapsed = isListening
    ? null
    : getPlayingElapsed(activity.timestamps, now);

  const layout = getLargeActivityLayout(activity, elapsed);
  if (!layout) return null;

  const progressTrackBg =
    textColor === "white" ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.2)";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 747,
        marginLeft: 30,
        marginBottom: 30,
        padding: 30,
        borderRadius: 15,
        backgroundColor: background,
        color: textColor,
        boxSizing: "border-box",
      }}
    >
      <div style={{ fontSize: 23, fontWeight: 700, lineHeight: 1.6 }}>
        {layout.heading}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          marginTop: 20,
          width: "100%",
        }}
      >
        <ActivityAssetThumb
          primaryUrl={primaryImageUrl}
          secondaryUrl={isListening ? null : secondaryImageUrl}
          background={background}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minWidth: 0,
          }}
        >
          {layout.title && (
            <div
              style={
                layout.multilineTitle
                  ? {
                      display: "flex",
                      fontSize: 26,
                      fontWeight: 700,
                      lineHeight: 1.6,
                      maxHeight: 84,
                      overflow: "hidden",
                      wordBreak: "break-word",
                    }
                  : {
                      display: "block",
                      fontSize: 26,
                      fontWeight: 700,
                      lineHeight: 1.6,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }
              }
            >
              {layout.title}
            </div>
          )}

          {layout.lines.map((line, index) => (
            <div
              key={`${index}-${line}`}
              style={{
                display: "block",
                marginTop: 4,
                fontSize: 23,
                fontWeight: 400,
                lineHeight: 1.6,
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {line}
            </div>
          ))}

          {listeningProgress && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                width: "100%",
                marginTop: 18,
                gap: 14,
              }}
            >
              <span style={{ fontSize: 20, flexShrink: 0 }}>
                {listeningProgress.elapsedTime}
              </span>
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: progressTrackBg,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${listeningProgress.progress}%`,
                    height: 8,
                    borderRadius: 999,
                    backgroundColor: textColor,
                  }}
                />
              </div>
              <span style={{ fontSize: 20, flexShrink: 0 }}>
                {listeningProgress.totalTime}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LargeCardView({
  displayName,
  username,
  avatar,
  avatarDecoration,
  status,
  createdDate,
  bannerImage,
  bannerBgColor,
  aboutMe,
  pronouns,
  activities,
  mood,
  primaryGuild,
  background,
  textColor,
  dimmedColor,
  boxBackgroundColor,
  cutoutColor,
  discordLabel,
  emojiImageUrl,
  now,
  onBannerError,
}: LargeCardViewProps) {
  const titleSize = getLargeCardTitleSize(displayName);
  const visibleActivities = activities.filter((item) =>
    SUPPORTED_LARGE_ACTIVITY_TYPES.has(item.activity.type),
  );

  return (
    <div
      id="disi-large-card"
      style={{
        width: LARGE_CARD_WIDTH,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background,
        fontFamily: CARD_FONT_FAMILY,
        boxSizing: "border-box",
      }}
    >
      {bannerImage ? (
        <img
          id="banner"
          src={bannerImage}
          alt="Banner"
          width={LARGE_CARD_WIDTH}
          height={300}
          onError={onBannerError}
          style={{
            width: LARGE_CARD_WIDTH,
            height: 300,
            objectFit: "cover",
          }}
        />
      ) : (
        <div
          id="banner"
          style={{
            width: LARGE_CARD_WIDTH,
            height: 300,
            backgroundColor: bannerBgColor,
          }}
        />
      )}

      <div
        style={{
          display: "flex",
          marginTop: -128,
          marginLeft: 26,
        }}
      >
        <DiscordAvatar
          avatar={avatar}
          avatarDecoration={avatarDecoration}
          status={status}
          size={218}
          statusSize={56}
          cutoutColor={cutoutColor}
          outerBorderWidth={16}
        />
      </div>

      {mood && (
        <MoodBubble
          mood={mood}
          textColor={textColor}
          emojiImageUrl={emojiImageUrl}
        />
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "20px 30px 30px 30px",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "block",
            fontSize: titleSize,
            fontWeight: 600,
            color: textColor,
            // lineHeight: 1.2,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {displayName}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            marginTop: 14,
            gap: 10,
          }}
        >
          <span
            style={{
              fontSize: 26,
              fontWeight: 400,
              color: dimmedColor,
              lineHeight: 1.6,
            }}
          >
            {username}
          </span>

          {pronouns && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: dimmedColor,
                  lineHeight: 1.6,
                }}
              >
                •
              </span>
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 400,
                  color: dimmedColor,
                  lineHeight: 1.6,
                }}
              >
                {pronouns}
              </span>
            </div>
          )}

          {primaryGuild && (
            <div style={{ display: "flex", marginLeft: 10 }}>
              <ServerTag
                textColor={textColor}
                primaryGuild={primaryGuild}
                size="small"
              />
            </div>
          )}
        </div>
      </div>

      {(aboutMe || createdDate) && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            width: 747,
            marginLeft: 30,
            marginBottom: 30,
            padding: 30,
            borderRadius: 15,
            backgroundColor: boxBackgroundColor,
            color: textColor,
            boxSizing: "border-box",
          }}
        >
          {aboutMe && (
            <div
              style={{
                display: "flex",
                fontSize: 23,
                fontWeight: 400,
                lineHeight: 1.6,
                color: textColor,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                // maxHeight: 175,
                overflow: "hidden",
              }}
            >
              {aboutMe}
            </div>
          )}

          {createdDate && (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  fontSize: 23,
                  fontWeight: 700,
                  lineHeight: 1.6,
                  color: textColor,
                }}
              >
                Member Since
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontSize: 23,
                  fontWeight: 400,
                  lineHeight: 1.6,
                  color: textColor,
                }}
              >
                {formatCardDate(createdDate)}
              </div>
            </div>
          )}
        </div>
      )}

      {visibleActivities.slice(0, 2).map((item, index) => (
        <LargeActivityBox
          key={`${item.activity.type}-${item.activity.name ?? ""}-${index}`}
          background={boxBackgroundColor}
          textColor={textColor}
          activity={item.activity}
          primaryImageUrl={item.primaryImageUrl}
          secondaryImageUrl={item.secondaryImageUrl}
          now={now}
        />
      ))}

      {discordLabel && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            width: "100%",
          }}
        >
          <DiscordLabelBadge width={226} height={60} />
        </div>
      )}
    </div>
  );
}

import { StatusIcon } from "./Icons";

export function DiscordAvatar({
  avatar,
  avatarDecoration,
  status,
  size,
  statusSize,
  cutoutColor,
  outerBorderWidth = 0,
}: {
  avatar: string | null;
  avatarDecoration: string | null;
  status: string;
  size: number;
  statusSize: number;
  cutoutColor: string;
  outerBorderWidth?: number;
}) {
  const decorationSize = Math.round(size * 1.17);
  const decorationOffset = Math.round((size - decorationSize) / 2);
  const statusRing = Math.max(8, Math.round(statusSize * 0.16));
  const statusOuterSize = statusSize + statusRing * 2;
  const statusOffset = -Math.round(statusRing * 0.45);

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: size + outerBorderWidth * 2,
        height: size + outerBorderWidth * 2,
        borderRadius: "50%",
        backgroundColor: outerBorderWidth > 0 ? cutoutColor : "transparent",
        overflow: "visible",
      }}
    >
      <div
        style={{
          position: "relative",
          display: "flex",
          width: size,
          height: size,
          borderRadius: "50%",
          backgroundColor: "#202225",
          overflow: "visible",
        }}
      >
        <div
          style={{
            display: "flex",
            width: size,
            height: size,
            borderRadius: "50%",
            overflow: "hidden",
            backgroundColor: "#202225",
          }}
        >
          {avatar && (
            <img
              id="avatar"
              src={avatar}
              alt="Avatar"
              width={size}
              height={size}
              style={{
                width: size,
                height: size,
                objectFit: "cover",
                borderRadius: "50%",
              }}
            />
          )}
        </div>

        {avatarDecoration && (
          <img
            id="avatar-decoration"
            src={avatarDecoration}
            alt="Avatar decoration"
            width={decorationSize}
            height={decorationSize}
            style={{
              position: "absolute",
              top: decorationOffset,
              left: decorationOffset,
              width: decorationSize,
              height: decorationSize,
              objectFit: "cover",
            }}
          />
        )}

        <div
          style={{
            position: "absolute",
            right: statusOffset,
            bottom: statusOffset,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: statusOuterSize,
            height: statusOuterSize,
            borderRadius: "50%",
            backgroundColor: cutoutColor,
          }}
        >
          <StatusIcon status={status} size={statusSize} />
        </div>
      </div>
    </div>
  );
}

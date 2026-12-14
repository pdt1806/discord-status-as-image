import type { PrimaryGuildType } from "./types";

export function ServerTag({
  textColor,
  primaryGuild,
  size = "small",
}: {
  textColor: string;
  primaryGuild: PrimaryGuildType;
  size?: "small" | "large";
}) {
  const isLarge = size === "large";
  const iconSize = isLarge ? 34 : 20;
  const fontSize = isLarge ? 38 : 23;
  const padding = isLarge ? "10px 18px" : "6px 12px";
  const borderRadius = isLarge ? 14 : 8;
  const gap = isLarge ? 12 : 8;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        flexShrink: 0,
        gap,
        padding,
        borderRadius,
        backgroundColor:
          textColor === "white"
            ? "rgba(255, 255, 255, 0.2)"
            : "rgba(0, 0, 0, 0.08)",
        color: textColor,
        fontSize,
        fontWeight: 600,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
      }}
    >
      {primaryGuild.badge && (
        <img
          src={primaryGuild.badge}
          alt=""
          width={iconSize}
          height={iconSize}
          style={{
            width: iconSize,
            height: iconSize,
            objectFit: "contain",
            flexShrink: 0,
          }}
        />
      )}
      <span>{primaryGuild.tag}</span>
    </div>
  );
}

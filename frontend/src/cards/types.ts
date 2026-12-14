export type GeneralActivityType = {
  type: string;
  name: string;
};

export type SpotifyActivityType = {
  platform?: string;
  timestamps?: {
    start?: string | number;
    end?: string | number;
    duration?: string;
  };
  artists?: string[];
  album?: {
    name?: string;
    cover?: string;
  };
};

export type ListeningActivityType = {
  type: string;
  name?: string;
  details?: string;
  state?: string;
  timestamps?: {
    start?: string | number;
    end?: string | number;
  };
  assets?: {
    large_image?: string;
    small_image?: string;
  };
};

export type StreamingActivityType = {
  platform?: string;
  twitch_name?: string;
  url?: string;
  game?: string;
};

export type OtherActivityType = {
  application_id?: string;
  timestamps?: {
    start?: string | number;
    end?: string | number;
  };
  details?: string;
  state?: string;
  assets?: {
    large_image?: string;
    small_image?: string;
  };
  app_icon?: string;
};

export type ActivityType = GeneralActivityType &
  SpotifyActivityType &
  ListeningActivityType &
  StreamingActivityType &
  OtherActivityType;

export type EmojiType = {
  id: number | string | null;
  name: string;
  animated?: boolean;
};

export type MoodType = {
  type?: number;
  state: string;
  name?: string;
  emoji?: EmojiType | null;
};

export type PrimaryGuildType = {
  badge: string;
  tag: string;
};

export type RefinerResponse = {
  id: string;
  username: string;
  display_name: string;
  avatar: string | null;
  avatar_decoration: string | null;
  status: string;
  banner: string | null;
  accent_color: string | null;
  created_at: string;
  activity: ActivityType | null;
  activities?: ActivityType[] | null;
  mood: MoodType | null;
  primary_guild: PrimaryGuildType | null;
};

export type QueryParamSource =
  | URLSearchParams
  | Record<string, unknown>;

export type SmallCardParams = {
  id: string | null;
  bg: string | null;
  bg1: string | null;
  bg2: string | null;
  angle: string;
  wantAccentColor: boolean;
  displayUsername: boolean;
  activity: boolean;
  mood: boolean;
  created: boolean;
  discordLabel: boolean;
  avatarDecoration: boolean;
  primaryGuild: boolean;
};

export type LargeCardParams = {
  id: string | null;
  bg: string | null;
  bg1: string | null;
  bg2: string | null;
  angle: string;
  bannerColor: string | null;
  bannerID: string | null;
  bannerImage: string | null;
  wantAccentColor: boolean;
  wantBannerImage: boolean;
  aboutMe: string;
  pronouns: string;
  activity: boolean;
  mood: boolean;
  created: boolean;
  discordLabel: boolean;
  avatarDecoration: boolean;
  primaryGuild: boolean;
};

export type SmallCardViewProps = {
  displayName: string;
  avatar: string | null;
  avatarDecoration: string | null;
  status: string;
  createdDate: string | null;
  activity: ActivityType | null;
  mood: MoodType | null;
  primaryGuild: PrimaryGuildType | null;
  background: string;
  textColor: string;
  mutedTextColor: string;
  cutoutColor: string;
  discordLabel: boolean;
  emojiImageUrl?: string | null;
};

export type LargeCardActivityItem = {
  activity: ActivityType;
  primaryImageUrl: string | null;
  secondaryImageUrl: string | null;
};

export type LargeCardViewProps = {
  displayName: string;
  username: string;
  avatar: string | null;
  avatarDecoration: string | null;
  status: string;
  createdDate: string | null;
  bannerImage: string | null;
  bannerBgColor: string;
  aboutMe: string;
  pronouns: string;
  activities: LargeCardActivityItem[];
  mood: MoodType | null;
  primaryGuild: PrimaryGuildType | null;
  background: string;
  textColor: string;
  dimmedColor: string;
  boxBackgroundColor: string;
  cutoutColor: string;
  discordLabel: boolean;
  emojiImageUrl?: string | null;
  now: number;
  onBannerError?: () => void;
};

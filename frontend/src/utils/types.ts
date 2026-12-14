export type {
  ActivityType,
  EmojiType,
  MoodType,
  PrimaryGuildType,
  RefinerResponse,
} from "../cards/types";

export type MaintenanceMessageType = {
  error500: {
    date: string;
    title: string;
    message: string;
    active: boolean;
  };
  scheduled: {
    date: string;
    active: boolean;
  };
};

export type ColorMode = "Single" | "Gradient" | "Discord Accent Color";
type BannerMode = "Custom Color" | string;

export interface DISIForm {
  username: string | null;
  colorMode: ColorMode;
  backgroundSingle: string;
  backgroundGradient1: string;
  backgroundGradient2: string;
  backgroundGradientAngle: number;
  displayUsername: boolean;
  activity: boolean;
  mood: boolean;
  created: boolean;
  aboutMe: string;
  bannerColor: string;
  pronouns: string;
  discordLabel: boolean;
  avatarDecoration: boolean;
  primaryGuild: boolean;
}

export interface DISIStore {
  smallCardLink: string;
  largeCardLink: string;
  smallTail: string;
  largeTail: string;
  userID: string;
  colorMode: ColorMode;
  wantLargeCard: boolean;
  bannerMode: BannerMode;
  customBannerMode: string;
  externalImageURL: string;
  bannerID: string;
  bannerFile: File | null;

  // Setters
  setSmallCardLink: (v: string) => void;
  setLargeCardLink: (v: string) => void;
  setSmallTail: (v: string) => void;
  setLargeTail: (v: string) => void;
  setUserID: (v: string) => void;
  setColorMode: (v: ColorMode) => void;
  setWantLargeCard: (v: boolean) => void;
  setBannerMode: (v: BannerMode) => void;
  setCustomBannerMode: (v: string) => void;
  setExternalImageURL: (v: string) => void;
  setBannerID: (v: string) => void;
  setBannerFile: (file: File | null) => void;
}

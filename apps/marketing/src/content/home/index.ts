import type { Locale } from "@/i18n/config";
import { ar } from "./ar";
import { en } from "./en";
import type { HomeCopy } from "./types";

export { GROWTH_SCREENS, JOURNEY_STEPS, TOUR_SCREENS } from "./types";
export type {
  ConnectWay,
  FeatureGroupId,
  GrowthScreen,
  HomeCopy,
  Integration,
  JourneyStepId,
  JourneyWho,
  Question,
  Story,
  Titled,
  TourScreen,
} from "./types";

const copies: Record<Locale, HomeCopy> = { ar, en };

/** The home page's words in a language — for Server Components only: a section's own part goes to its client component as props. */
export function getHome(locale: Locale): HomeCopy {
  return copies[locale];
}

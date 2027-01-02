// What the v1 shows (docs/cadrage-v1-agences.md, 2026-12-17): the fog, themed walks, tourist places, cafés and
// restaurants. A hidden feature keeps its code and its data; set it back to true to bring it back.
export type Feature =
  // The Cercle tab, the e-mail account, place and photo sharing, public spots, drawn walks.
  | 'circle'
  // Sharing a trip with friends as a walk (needs the Cercle).
  | 'tripShare'
  // Places proposed from the position of gallery photos.
  | 'galleryImport'
  // Trip reminders at 3 and 7 days, the banner that asks, and the automatic stop at 14 days.
  | 'tripReminders'
  // Recording a clip on one's own walk. Listening stays.
  | 'audioRecording'
  // Dated outings: the tab only lists walks.
  | 'outings'
  // The round camera button of the tab bar (2026-12-30). It is the only way in to the photo that discovers a place.
  | 'camera'
  // Settings rows to hear the voice trials for Helsinki (2027-01-01). Remove once a voice is chosen.
  | 'voiceTrials'
  // Freemium unlock offers (city pack, country pack, multi-audio, extra walks) on feat/monetization.
  | 'monetization'
  // Privacy-safe local sponsored editorial cards shown only when monetization is active and user has no purchase.
  | 'nativeAds'
  // Local travel agenda / wishlists (feat/travel-planner).
  | 'travelPlanner'
  // On-device personalized event recommendations (feat/personalized-events).
  | 'personalizedEvents';

// Typed as boolean, not as literals, so a check on a hidden feature still type-checks its code.
export const FEATURES: Readonly<Record<Feature, boolean>> = {
  circle: false,
  tripShare: false,
  galleryImport: false,
  tripReminders: false,
  audioRecording: false,
  outings: false,
  camera: false,
  voiceTrials: true,
  monetization: false,
  nativeAds: false,
  travelPlanner: true,
  personalizedEvents: true,
};

// The tabs whose whole screen belongs to a hidden feature.
export function hiddenTabs(features: Readonly<Record<Feature, boolean>> = FEATURES): string[] {
  return [...(features.camera ? [] : ['photo']), ...(features.circle ? [] : ['circle'])];
}

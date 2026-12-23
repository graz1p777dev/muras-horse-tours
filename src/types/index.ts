export type Lang = "en" | "ru";
export type Localized = Record<Lang, string>;

export type SequenceId = "muras-horse" | "eye-to-arrow" | "arrow-to-map" | "song-kol";
export type SceneId = "hero" | "gallop" | "eye" | "arrow" | "map" | "song-kol" | "camp";
/** Every in-page anchor. Navigate with plain `<a href="#id">`; smooth scrolling is handled globally. */
export type SectionId = SceneId | "tours" | "reviews" | "about" | "location" | "contact";

export interface FrameSet {
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  /** Folder URL, e.g. /media/generated/song-kol */
  basePath: string;
  files: string[];
  totalBytes: number;
}

/** Written by `npm run media:prepare` to public/media/generated/<id>/manifest.json */
export interface SequenceManifest extends FrameSet {
  id: SequenceId;
  sourceFps: number;
  /** True while the sequence is a stand-in and not the owner's real footage. */
  placeholder: boolean;
  poster: string;
  /** Smaller frames, sampled less often, for phones. */
  mobile: FrameSet;
}

/** source px * scale + offset = viewport px */
export interface CoverTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  sourceWidth: number;
  sourceHeight: number;
}

export type ServiceId = "horse-tour" | "private-tour" | "group-tour" | "accommodation" | "general";

export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: Localized;
}

export interface Price {
  amount: number;
  currency: "USD";
  unit: Localized;
  /** Demo prices must be visibly labelled as demo in the UI. */
  demo: boolean;
}

export interface Tour {
  id: string;
  name: Localized;
  summary: Localized;
  duration: Localized;
  route: Localized;
  capacity: Localized;
  price: Price;
  photo: Photo;
  service: ServiceId;
}

export interface Accommodation {
  id: string;
  name: Localized;
  type: "yurt" | "clay-house";
  /** Normalized 0..1 in the SOURCE FRAME of the song-kol sequence, never in the viewport. Absent for a stay outside the camp. */
  hotspot?: { x: number; y: number };
  description: Localized;
  capacity: number;
  beds: number;
  amenities: Localized[];
  meals: Localized;
  price: Price;
  photos: Photo[];
  bookingCategory: string;
}

export interface Review {
  id: string;
  quote: Localized;
  author: Localized;
  source?: { label: string; url: string };
  demo: boolean;
}

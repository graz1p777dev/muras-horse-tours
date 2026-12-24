export type Lang = "en" | "ru";
export type Localized = Record<Lang, string>;

export type SequenceId = "muras-horse" | "eye-to-map" | "song-kol";
export type SceneId = "hero" | "gallop" | "eye" | "map" | "song-kol" | "camp";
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

export type ServiceId = "horse-tour" | "private-tour" | "accommodation" | "general";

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
}

export interface Tour {
  id: string;
  name: Localized;
  summary: Localized;
  duration: Localized;
  /** Facts next to the duration: riding time, group, route. */
  facts: { term: Localized; value: Localized }[];
  /** Programme by days, in order. */
  days?: { label: Localized; title: Localized; text: Localized; points?: Localized[] }[];
  /** Only prices the family has confirmed. Without any the card says that the price is given on request. */
  prices: { label?: Localized; price: Price }[];
  photos: Photo[];
  service: ServiceId;
}

export interface Accommodation {
  id: string;
  name: Localized;
  /** Its yurts in the camp picture, as numbers in CAMP_YURTS; the first carries the name. */
  yurts: number[];
  description: Localized;
  /** Sleeping places and rooms: sample values until the family confirms them. */
  places: number;
  rooms: number;
  amenities: Localized[];
  meals: Localized;
  photos: Photo[];
  bookingCategory: string;
}

export interface Review {
  id: string;
  name: string;
  country: Localized;
  text: Localized;
  /** Only with the guest's permission. */
  photo?: string;
  source?: { label: string; url: string };
  /** false keeps the review in the file but off the site. */
  published: boolean;
}

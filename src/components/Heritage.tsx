import styles from "./Heritage.module.css";

export type Figure = "horse" | "ibex" | "sun" | "rider" | "archer" | "yurt" | "family" | "deer" | "spiral";
/** Width divided by height of each picture in public/media/heritage. */
const RATIO: Record<Figure | "hunt" | "caravan" | "ornament", number> = {
  hunt: 1600 / 357, caravan: 1600 / 385, ornament: 640 / 283,
  horse: 320 / 197, ibex: 320 / 341, sun: 320 / 501, rider: 320 / 273, archer: 320 / 394, yurt: 320 / 263, family: 320 / 322, deer: 320 / 343, spiral: 320 / 336,
};
const mask = (name: keyof typeof RATIO) => ({ "--mask": `url(/media/heritage/${name}.webp)`, aspectRatio: RATIO[name] }) as React.CSSProperties;

/**
 * Rock drawings behind a section, brown and barely visible. The section needs
 * `position: relative; isolation: isolate`. `className` places them (top, left, width).
 */
export const RockDrawing = ({ name, className = "" }: { name: Figure | "hunt" | "caravan"; className?: string }) => (
  <span className={`${styles.drawing} ${className}`} style={mask(name)} aria-hidden="true" />
);

/** One small drawing as a sign next to a text. */
export const Sign = ({ name, className = "" }: { name: Figure; className?: string }) => (
  <span className={`${styles.sign} ${className}`} style={mask(name)} aria-hidden="true" />
);

/** The ram's horn of Kyrgyz felt carpets between two thin lines. */
export const Ornament = ({ className = "" }: { className?: string }) => (
  <div className={`${styles.ornament} ${className}`} aria-hidden="true">
    <span style={mask("ornament")} />
  </div>
);

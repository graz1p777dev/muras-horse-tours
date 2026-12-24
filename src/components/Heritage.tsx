import styles from "./Heritage.module.css";

export type Figure = "rider" | "plough" | "wolf" | "sun" | "ibex" | "scene" | "border";
/** Width divided by height of each picture in public/media/heritage. */
const RATIO: Record<Figure, number> = {
  rider: 1000 / 974, plough: 1000 / 646, wolf: 1000 / 691, sun: 899 / 930, ibex: 681 / 649, scene: 1500 / 1498, border: 640 / 137,
};
const mask = (name: Figure) => ({ "--mask": `url(/media/heritage/${name}.webp)`, aspectRatio: RATIO[name] }) as React.CSSProperties;

/**
 * Rock drawings from Saimaluu-Tash and Cholpon-Ata behind a section, brown and barely visible. The section needs
 * `position: relative; isolation: isolate`. `className` places them (top, left, width).
 */
export const RockDrawing = ({ name, className = "" }: { name: Figure; className?: string }) => (
  <span className={`${styles.drawing} ${className}`} style={mask(name)} aria-hidden="true" />
);

/** One small drawing as a sign next to a text. */
export const Sign = ({ name, className = "" }: { name: Figure; className?: string }) => (
  <span className={`${styles.sign} ${className}`} style={mask(name)} aria-hidden="true" />
);

/** The border sewn on the family's yurts, between two thin lines. */
export const Ornament = ({ className = "" }: { className?: string }) => (
  <div className={`${styles.ornament} ${className}`} aria-hidden="true">
    <span style={mask("border")} />
  </div>
);

/** The same border from edge to edge, as it runs around a yurt. */
export const Border = ({ className = "" }: { className?: string }) => <div className={`${styles.border} ${className}`} aria-hidden="true" />;

interface Size {
  width: number;
  height: number;
}

/** Words beside the scene, or below it: the same breakpoint as `max-aspect-ratio: 11/10` in the styles. */
export const isWide = ({ width, height }: Size) => width / height > 1.1;

/** The calendar's needle, as an angle on the ring: left of the dial on wide screens, above it on tall ones. */
export const needleAt = (size: Size) => (isWide(size) ? 180 : -90);

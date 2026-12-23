/** The calendar's needle, as an angle on the ring: left of the dial on wide screens, above it on tall ones. */
export const needleAt = ({ width, height }: { width: number; height: number }) => (width / height > 1.1 ? 180 : -90);

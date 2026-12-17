// Reach of the lantern on each side of a walk (setting « Portée de la lanterne », spec zone-decouverte).
// Apart from fogArea so that the settings module does not pull the polygon library in.
export const LANTERN_RANGES = [60, 90, 120, 150, 200] as const;
export type LanternRange = (typeof LANTERN_RANGES)[number];
export const DEFAULT_LANTERN_RANGE: LanternRange = 120;

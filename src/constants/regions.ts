/** API regions (decision in discovery §3): GB uses the UK host, everything else the default host. */
export const REGION = {
  india: "IN",
  unitedKingdom: "GB",
} as const;
export type Region = (typeof REGION)[keyof typeof REGION];

export const DEFAULT_REGION: Region = REGION.india;

/** Giddh returns loggedInRegion as "IN", "IND", "GB" or "UK" (docs gap D-3). */
const REGION_ALIASES: Record<string, Region> = {
  IN: REGION.india,
  IND: REGION.india,
  GB: REGION.unitedKingdom,
  UK: REGION.unitedKingdom,
};

export function toRegion(value: string | null | undefined): Region {
  return (value && REGION_ALIASES[value.toUpperCase()]) || DEFAULT_REGION;
}

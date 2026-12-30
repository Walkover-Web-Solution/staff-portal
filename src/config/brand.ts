/**
 * Everything that differs per white-label tenant (decision D6).
 * V1 returns Giddh defaults; later this is loaded from GET <api>/white-label per host.
 */
export type BrandTheme = {
  primary: string;
  primaryForeground: string;
  /** The bar at the top of every signed-in page. */
  header: string;
  headerForeground: string;
};

export type BrandConfig = {
  brandName: string;
  legalName: string;
  shortName: string;
  supportEmail: string;
  salesEmail: string;
  supportPhone: string;
  calendlyUrl: string;
  theme: BrandTheme;
  /** The brand's mark, shown beside the app name. A file under `public/`. */
  logoSrc: string;
  /** The brand's name as drawn in its logo, and that drawing's width over height. */
  wordmark: { src: string; ratio: number };
  isGiddhDomain: boolean;
};

export const GIDDH_BRAND: BrandConfig = {
  brandName: "Giddh",
  legalName: "Walkover Web Solutions Private Limited",
  shortName: "Petty Cash",
  supportEmail: "support@giddh.com",
  salesEmail: "sales@giddh.com",
  supportPhone: "",
  calendlyUrl: "https://calendly.com/sales-accounting-software/talk-to-sale",
  theme: {
    primary: "#005cbb",
    primaryForeground: "#ffffff",
    header: "#1a237e",
    headerForeground: "#ffffff",
  },
  logoSrc: "/icons/icon.svg",
  wordmark: { src: "/icons/wordmark.svg", ratio: 126.833 / 25 },
  isGiddhDomain: true,
};

export function getBrandConfig(): BrandConfig {
  return GIDDH_BRAND;
}

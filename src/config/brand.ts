/**
 * Everything that differs per white-label tenant (decision D6).
 * V1 returns Giddh defaults; later this is loaded from GET <api>/white-label per host.
 */
export type BrandTheme = {
  primary: string;
  primaryForeground: string;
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
  theme: { primary: "#005cbb", primaryForeground: "#ffffff" },
  logoSrc: "/icons/icon.svg",
  isGiddhDomain: true,
};

export function getBrandConfig(): BrandConfig {
  return GIDDH_BRAND;
}

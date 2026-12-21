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
  isGiddhDomain: boolean;
  /**
   * MSG91 OTP widget (decision D2). Both values are sent to the browser to start
   * the widget, so they are public by design, as in Giddh's white-label response.
   */
  otpWidgetId: string;
  otpTokenAuth: string;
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
  isGiddhDomain: true,
  otpWidgetId: "366c646b6e52343435373033",
  otpTokenAuth: "404119T9oILVzu6p6b12a155P1",
};

export function getBrandConfig(): BrandConfig {
  return GIDDH_BRAND;
}

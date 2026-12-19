import type { MetadataRoute } from "next";

import { getBrandConfig } from "@/config/brand";
import { ROUTES } from "@/constants/routes";
import { formatMessage, messages } from "@/messages";

const ICON_SIZES = [192, 512] as const;

/** Built from BrandConfig, so a white-label tenant gets its own name and colour (D6). */
export default function manifest(): MetadataRoute.Manifest {
  const brand = getBrandConfig();
  return {
    name: formatMessage(messages.app.name, { brandName: brand.brandName }),
    short_name: brand.shortName,
    description: messages.app.description,
    id: ROUTES.home,
    start_url: ROUTES.pettyCash,
    scope: ROUTES.home,
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: brand.theme.primary,
    icons: [
      ...ICON_SIZES.map((size) => ({
        src: `/icons/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose: "any" as const,
      })),
      ...ICON_SIZES.map((size) => ({
        src: `/icons/maskable-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose: "maskable" as const,
      })),
    ],
  };
}

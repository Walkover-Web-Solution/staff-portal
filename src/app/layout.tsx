import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { CSSProperties } from "react";

import { AppProviders } from "@/components/providers/app-providers";
import { getBrandConfig } from "@/config/brand";
import { IS_PRODUCTION } from "@/config/env";
import { TEST_IDS } from "@/constants/test-ids";
import { THEME_INIT_SCRIPT } from "@/features/preferences/theme-script";
import { formatMessage, messages } from "@/messages";

import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const brand = getBrandConfig();
const appName = formatMessage(messages.app.name, { brandName: brand.brandName });

export const metadata: Metadata = {
  title: { default: appName, template: `%s · ${appName}` },
  description: messages.app.description,
  applicationName: appName,
  appleWebApp: { capable: true, title: brand.shortName, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: brand.logoSrc, type: "image/svg+xml", sizes: "any" }],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: brand.theme.primary,
  width: "device-width",
  initialScale: 1,
  // Lets the page reach under a phone's notch and home bar; padding keeps content clear of them.
  viewportFit: "cover",
};

/** Brand colours become CSS variables, so a white-label tenant restyles without code (D6). */
const brandStyle = {
  "--brand-primary": brand.theme.primary,
  "--brand-primary-foreground": brand.theme.primaryForeground,
  "--brand-header": brand.theme.header,
  "--brand-header-foreground": brand.theme.headerForeground,
} as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      style={brandStyle}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // The theme script below sets the dark class before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          data-testid={TEST_IDS.skipLink}
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-background focus:px-3 focus:py-2"
        >
          {messages.app.skipToContent}
        </a>
        <AppProviders pwaDisabled={!IS_PRODUCTION} themeColor={brand.theme.primary}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}

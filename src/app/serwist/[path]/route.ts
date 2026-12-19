import { createSerwistRoute } from "@serwist/turbopack";
import { randomUUID } from "node:crypto";

import { ROUTES } from "@/constants/routes";

/** Changes every build so the offline page is re-cached after a deploy. */
const revision = randomUUID();

const route = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  additionalPrecacheEntries: [{ url: ROUTES.offline, revision }],
  // Native esbuild needs an install script we have not approved; wasm needs none.
  useNativeEsbuild: false,
});

// Only GET and generateStaticParams: segment options like `dynamic` are not allowed with Cache Components.
export const { GET, generateStaticParams } = route;

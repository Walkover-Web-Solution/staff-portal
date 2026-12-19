/**
 * Builds the service worker once, after `next build`, into public/sw.js
 * (decision D10). Building it on request needed esbuild at runtime, which
 * failed under the host's 256 MB memory cap.
 */
import { getFileManifestEntries } from "@serwist/build";
import * as esbuild from "esbuild-wasm";
import { randomUUID } from "node:crypto";
import path from "node:path";

const DIST_DIR = ".next/";
const SW_SRC = "src/app/sw.ts";
const SW_DEST = "public/sw.js";
const OFFLINE_URL = "/offline";

const { manifestEntries, count, size, warnings } = await getFileManifestEntries({
  globDirectory: process.cwd(),
  globPatterns: [
    `${DIST_DIR}static/**/*.{js,css,html,ico,apng,png,avif,jpg,jpeg,gif,svg,webp,json,webmanifest,woff2}`,
    "public/**/*",
  ],
  globIgnores: [SW_DEST, `${SW_DEST}.map`],
  // Next's static files already have content hashes in their names.
  dontCacheBustURLsMatching: new RegExp(`^/_next/static/`),
  // A new revision every build, so the offline page is re-cached after a deploy.
  additionalPrecacheEntries: [{ url: OFFLINE_URL, revision: randomUUID() }],
  manifestTransforms: [
    async (entries) => ({
      manifest: entries.map((entry) => {
        if (entry.url.startsWith(DIST_DIR))
          entry.url = `/_next/${entry.url.slice(DIST_DIR.length)}`;
        if (entry.url.startsWith("public/"))
          entry.url = path.posix.join("/", entry.url.slice("public/".length));
        return entry;
      }),
      warnings: [],
    }),
  ],
});

await esbuild.build({
  entryPoints: [SW_SRC],
  outfile: SW_DEST,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  sourcemap: false,
  define: {
    "self.__SW_MANIFEST": JSON.stringify(manifestEntries),
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});
await esbuild.stop?.();

for (const warning of warnings) console.warn(`(sw) ${warning}`);
console.log(`(sw) ${SW_DEST}: ${count} precache entries (${(size / 1024).toFixed(1)} KiB)`);

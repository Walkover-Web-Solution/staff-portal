import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { GIDDH_BRAND } from "@/config/brand";

import manifest from "./manifest";

const inPublic = (src: string) => path.join(process.cwd(), "public", src);

/** Width, height and colour type from a PNG file's first chunk. */
function readPng(src: string) {
  const file = readFileSync(inPublic(src));
  expect(file.subarray(1, 4).toString("latin1"), `${src} is a PNG`).toBe("PNG");
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20), colourType: file[25] };
}

describe("install icons", () => {
  const icons = manifest().icons ?? [];

  it("names an icon for both sizes, plain and maskable", () => {
    expect(icons.map((icon) => `${icon.purpose} ${icon.sizes}`).sort()).toEqual([
      "any 192x192",
      "any 512x512",
      "maskable 192x192",
      "maskable 512x512",
    ]);
  });

  it.each(icons.map((icon) => [icon.src, icon.sizes] as const))(
    "%s is on disk at the size the manifest says",
    (src, sizes) => {
      const { width, height } = readPng(src);
      expect(`${width}x${height}`).toBe(sizes);
    },
  );

  it("maskable icons have no see-through corners for the phone to cut into", () => {
    const PNG_COLOUR_TYPES_WITH_ALPHA = [4, 6];
    for (const icon of icons.filter((entry) => entry.purpose === "maskable")) {
      expect(PNG_COLOUR_TYPES_WITH_ALPHA, icon.src).not.toContain(readPng(icon.src).colourType);
    }
  });

  it("the brand mark shown in the app is a file we ship", () => {
    expect(readFileSync(inPublic(GIDDH_BRAND.logoSrc), "utf8")).toContain("<svg");
  });
});

import { APP_CONFIG } from "@/config/app";

const JPEG = "image/jpeg";

/**
 * Phone photos are often larger than the upload limit. Scales one down in the
 * browser so it fits (D13). Returns the file unchanged when it already fits or
 * the browser can't read it; the caller still checks the size afterwards.
 */
export async function shrinkImage(file: File): Promise<File> {
  const { maxBytes, shrinkMaxSide, shrinkQuality } = APP_CONFIG.receipts;
  if (file.size <= maxBytes) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, shrinkMaxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, JPEG, shrinkQuality),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: JPEG });
  } catch {
    return file;
  }
}

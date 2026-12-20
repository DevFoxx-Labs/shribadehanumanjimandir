import "server-only";
import sharp from "sharp";

/**
 * Shringar photo pipeline (Plan C4): accept only real JPEG/PNG/WebP/HEIC images (checked by
 * decoding, not by the file name or the browser's type), cap the input, rotate by EXIF, then
 * re-encode to WebP. Re-encoding drops every metadata block (GPS, device, owner).
 */
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
export const SHRINGAR_WIDTHS = [600, 1200] as const;
const allowed = new Set(["jpeg", "png", "webp", "heif"]);

export class ImageError extends Error {}

export async function toShringarWebp(input: Uint8Array): Promise<{ width: number; height: number; files: { width: number; data: Uint8Array }[] }> {
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new ImageError("too large");
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(input, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw new ImageError("not an image");
  }
  if (!meta.format || !allowed.has(meta.format)) throw new ImageError("only JPEG, PNG, WebP or HEIC photos");
  const files = [];
  let size = { width: 0, height: 0 };
  for (const width of SHRINGAR_WIDTHS) {
    const { data, info } = await sharp(input, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width, height: width * 2, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer({ resolveWithObject: true });
    files.push({ width, data: new Uint8Array(data) });
    if (width === SHRINGAR_WIDTHS[SHRINGAR_WIDTHS.length - 1]) size = { width: info.width, height: info.height };
  }
  return { ...size, files };
}

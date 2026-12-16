import type { ResultSetHeader } from "mysql2/promise";
import { pool, run } from "./db";

export const MAX_BYTES = 5 * 1024 * 1024;

// Decide the real type from the first bytes of the file, never from its name.
export function sniff(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return null;
}

export async function saveUpload(
  file: File, purpose: string, userId: number | null, opts: { imageOnly?: boolean; maxBytes?: number; isPublic?: boolean } = {}
): Promise<{ id: number; mime: string } | { error: string }> {
  const max = opts.maxBytes ?? MAX_BYTES;
  if (file.size === 0) return { error: "The file is empty." };
  if (file.size > max) return { error: `The file is bigger than ${Math.round(max / 1024)} KB.` };
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return { error: "Only JPG, PNG, WebP or PDF files are allowed." };
  if (opts.imageOnly && mime === "application/pdf") return { error: "Please choose an image (JPG, PNG or WebP)." };
  const name = (file.name || "upload").replace(/[^\w.\- ]+/g, "_").slice(0, 190);
  try {
    const [res] = await pool.execute("INSERT INTO files (filename, mime_type, size_bytes, data, purpose, is_public, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [name, mime, buf.length, buf, purpose, opts.isPublic === false ? 0 : 1, userId]);
    return { id: (res as ResultSetHeader).insertId, mime };
  } catch (e) {
    console.error("upload", e);
    return { error: "Could not save the file. Please try a smaller file." };
  }
}

// Removes a stored file when a setting that pointed to it is replaced or cleared.
export async function deleteFileByUrl(url: string) {
  const m = /^\/files\/(\d+)$/.exec(url);
  if (m) await run("DELETE FROM files WHERE id = ?", [Number(m[1])]);
}

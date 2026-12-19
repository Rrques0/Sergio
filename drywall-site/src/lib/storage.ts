import "server-only";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { env } from "./env";

/**
 * Storage adapter for the Railway persistent volume (UPLOAD_DIR, default /data/uploads).
 * Files get random names; the original name and type live in the LeadFile table.
 * Nothing in UPLOAD_DIR is ever served publicly — only via /api/admin/files/[id].
 */

export type AllowedMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export const UPLOAD_RULES = {
  photo: { maxFiles: 8, maxBytes: 10 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] as AllowedMime[] },
  plan: { maxFiles: 5, maxBytes: 30 * 1024 * 1024, types: ["application/pdf", "image/jpeg", "image/png", "image/webp"] as AllowedMime[] },
} as const;

const EXT: Record<AllowedMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** Identify the real file type from its magic bytes; the browser-supplied type is not trusted. */
export function sniffMime(bytes: Uint8Array): AllowedMime | null {
  const at = (i: number) => bytes[i] ?? -1;
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "image/jpeg";
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47 && at(4) === 0x0d && at(5) === 0x0a) return "image/png";
  if (at(0) === 0x52 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x46 && at(8) === 0x57 && at(9) === 0x45 && at(10) === 0x42 && at(11) === 0x50)
    return "image/webp";
  if (at(0) === 0x25 && at(1) === 0x50 && at(2) === 0x44 && at(3) === 0x46 && at(4) === 0x2d) return "application/pdf";
  return null;
}

export type ValidatedUpload = { file: File; bytes: Uint8Array; mimeType: AllowedMime };

/** Validates count, size, and real type of a batch. Returns an error message or the validated files. */
export async function validateUploads(files: File[], rules: (typeof UPLOAD_RULES)[keyof typeof UPLOAD_RULES]): Promise<{ error: string } | { files: ValidatedUpload[] }> {
  if (files.length > rules.maxFiles) return { error: `Please upload ${rules.maxFiles} files or fewer.` };
  const out: ValidatedUpload[] = [];
  for (const file of files) {
    if (file.size > rules.maxBytes) {
      return { error: `"${file.name}" is larger than ${Math.round(rules.maxBytes / 1024 / 1024)} MB.` };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mimeType = sniffMime(bytes);
    if (!mimeType || !rules.types.includes(mimeType)) {
      return { error: `"${file.name}" isn't a supported file. Use ${rules.types.map((t) => EXT[t].toUpperCase()).join(", ")}.` };
    }
    out.push({ file, bytes, mimeType });
  }
  return { files: out };
}

function uploadDir(): string {
  return path.resolve(env().UPLOAD_DIR);
}

function safePath(storedName: string): string {
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/.test(storedName)) throw new Error("Invalid stored file name");
  return path.join(uploadDir(), storedName);
}

export async function saveUpload(upload: ValidatedUpload): Promise<{ storedName: string; mimeType: AllowedMime; sizeBytes: number; originalName: string }> {
  await mkdir(uploadDir(), { recursive: true });
  const storedName = `${randomUUID()}.${EXT[upload.mimeType]}`;
  await writeFile(safePath(storedName), upload.bytes, { flag: "wx", mode: 0o640 });
  const originalName = upload.file.name.replace(/[^\w.\- ()]/g, "_").slice(0, 120) || `upload.${EXT[upload.mimeType]}`;
  return { storedName, mimeType: upload.mimeType, sizeBytes: upload.bytes.byteLength, originalName };
}

export async function deleteUpload(storedName: string): Promise<void> {
  await rm(safePath(storedName), { force: true });
}

export async function openUpload(storedName: string): Promise<{ stream: ReadableStream; size: number } | null> {
  const p = safePath(storedName);
  try {
    const s = await stat(p);
    return { stream: Readable.toWeb(createReadStream(p)) as ReadableStream, size: s.size };
  } catch {
    return null;
  }
}

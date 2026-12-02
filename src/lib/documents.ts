import { z } from "zod";

export const DOCUMENT_BUCKET = "trade-documents";
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
/**
 * Hosting platforms cap the size of a request body a function may receive
 * (about 4.5 MB on Vercel). Larger files go straight to storage through a
 * signed upload URL instead of through this API.
 */
export const MAX_INLINE_UPLOAD_BYTES = 4 * 1024 * 1024;

export const documentTypeSchema = z.enum([
  "registration", "invoice", "contract", "specification", "packing_list", "certificate",
  "inspection_report", "shipping_document", "photo_video", "other",
]);

/** Accepted file extensions and the content types each may be declared as. */
const acceptedTypes: Record<string, readonly string[]> = {
  ".pdf": ["application/pdf"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
  ".webp": ["image/webp"],
  ".gif": ["image/gif"],
  ".mp4": ["video/mp4"],
  ".mov": ["video/quicktime"],
  ".txt": ["text/plain"],
  ".csv": ["text/csv", "application/vnd.ms-excel"],
  ".doc": ["application/msword"],
  ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ".xls": ["application/vnd.ms-excel"],
  ".xlsx": ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
};

export function fileExtension(name: string) {
  return name.toLowerCase().match(/\.[^./\\]+$/)?.[0] ?? "";
}

export function normalizeMimeType(value: string) {
  return value.split(";")[0].trim().toLowerCase();
}

/** True when the extension is accepted and the content type belongs to it. */
export function isAcceptedFile(name: string, mimeType: string) {
  return acceptedTypes[fileExtension(name)]?.includes(normalizeMimeType(mimeType)) ?? false;
}

export function isAcceptedSize(bytes: number) {
  return Number.isInteger(bytes) && bytes >= 1 && bytes <= MAX_DOCUMENT_BYTES;
}

export function safeFileName(value: string) {
  const cleaned = value.normalize("NFKC").replace(/[^\w.-]+/g, "_").replace(/\.{2,}/g, ".").replace(/^[._]+/, "").slice(-120);
  return cleaned || "document";
}

export function buildStorageKey(transactionId: string, fileName: string, id: string = crypto.randomUUID()) {
  return `${transactionId}/${id}-${safeFileName(fileName)}`;
}

const storageKeyPattern = /^[0-9a-f-]{36}\/[0-9a-f-]{36}-[\w.-]{1,120}$/i;

/** A storage key is only trusted when it sits under the transaction it is filed against. */
export function isStorageKeyForTransaction(storageKey: string, transactionId: string) {
  return storageKeyPattern.test(storageKey) && storageKey.toLowerCase().startsWith(`${transactionId.toLowerCase()}/`);
}

const optionalDate = z.union([z.iso.date(), z.literal(""), z.null()]).optional().transform((value) => value || null);
const optionalUuid = z.union([z.string().uuid(), z.literal(""), z.null()]).optional().transform((value) => value || null);

export const documentMetadataSchema = z.object({
  document_type: documentTypeSchema.default("other"),
  document_name: z.string().trim().min(1).max(300),
  source_party: z.string().trim().min(1).max(200),
  organization_id: optionalUuid,
  document_key: optionalUuid,
  document_date: optionalDate,
  expiry_date: optionalDate,
  notes: z.union([z.string().trim().max(5000), z.null()]).optional().transform((value) => value || null),
  is_restricted: z.union([z.boolean(), z.enum(["true", "false"])]).default(true)
    .transform((value) => value === true || value === "true"),
});

export type DocumentMetadata = z.infer<typeof documentMetadataSchema>;

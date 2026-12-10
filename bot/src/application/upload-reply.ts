import { classifyUpload, type UploadFields, type UploadRef } from "../domain/upload";

/** The file_id reply for an admin's upload; nothing for anyone else. */
export function planUploadReply(
  userId: number | undefined,
  adminIds: ReadonlySet<string>,
  msg: UploadFields | undefined,
): UploadRef | undefined {
  if (!adminIds.has(String(userId))) return undefined;
  return classifyUpload(msg);
}

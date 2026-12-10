/** What an uploaded media message carries (structural: no grammY types in the domain). */
export interface UploadFields {
  video?: { file_id: string };
  audio?: { file_id: string };
  voice?: { file_id: string };
  photo?: readonly { file_id: string }[];
  document?: { file_id: string; mime_type?: string };
}

export type UploadType = "video" | "audio" | "image" | "document";

export interface UploadRef {
  type: UploadType;
  fileId: string;
}

/**
 * Finds the file of an upload and its kind. The first matching field wins, as before; an empty
 * file_id means no reply.
 */
export function classifyUpload(msg: UploadFields | undefined): UploadRef | undefined {
  if (msg?.video) return found("video", msg.video.file_id);
  if (msg?.audio) return found("audio", msg.audio.file_id);
  if (msg?.voice) return found("audio", msg.voice.file_id);
  if (msg?.photo?.length) {
    return found("image", msg.photo[msg.photo.length - 1].file_id); // eng katta o'lcham
  }
  if (msg?.document) {
    return found(documentType(msg.document.mime_type ?? ""), msg.document.file_id);
  }
  return undefined;
}

function found(type: UploadType, fileId: string): UploadRef | undefined {
  return fileId ? { type, fileId } : undefined;
}

function documentType(mime: string): UploadType {
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("image/")) return "image";
  return "document";
}

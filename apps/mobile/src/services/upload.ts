import { useMutation } from "convex/react";
import { api } from "@/services/api";
import type { Id } from "@/convex/_generated/dataModel";

/**
 * Uploads a blob to storage and registers it (it then counts against the person's storage limit, and is deleted with its
 * board). Returns the storage id. Throws the server's message if the limit is reached.
 */
export function useUpload(boardId?: string) {
  const uploadUrl = useMutation(api.kanban.uploadUrl);
  const track = useMutation(api.files.track);
  return async (blob: Blob, mimeType?: string | null): Promise<Id<"_storage">> => {
    const res = await fetch(await uploadUrl(), {
      method: "POST",
      headers: { "Content-Type": mimeType ?? "application/octet-stream" },
      body: blob,
    });
    const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
    await track({ storageId, boardId: boardId as any });
    return storageId;
  };
}

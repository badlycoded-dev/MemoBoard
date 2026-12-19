import { useMutation } from "convex/react";
import { api } from "@/services/api";
import type { Id } from "@/convex/_generated/dataModel";
import { mimeOf } from "@/features/whiteboard/components/utils";

/**
 * Uploads a blob to storage and registers it (it then counts against the person's storage limit, and is deleted with its
 * board). Returns the storage id. Throws the server's message if the limit is reached.
 * The file is stored with its real type: `mimeType`, else one worked out from `name`, so videos and audio play with sound.
 */
export function useUpload(boardId?: string) {
  const uploadUrl = useMutation(api.kanban.uploadUrl);
  const track = useMutation(api.files.track);
  return async (blob: Blob, mimeType?: string | null, name?: string): Promise<Id<"_storage">> => {
    const res = await fetch(await uploadUrl(), {
      method: "POST",
      headers: {
        "Content-Type":
          mimeType && mimeType !== "application/octet-stream"
            ? mimeType
            : name
              ? mimeOf(name)
              : "application/octet-stream",
      },
      body: blob,
    });
    const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
    await track({ storageId, boardId: boardId as any });
    return storageId;
  };
}

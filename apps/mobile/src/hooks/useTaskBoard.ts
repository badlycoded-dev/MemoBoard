import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/services/api";
import { errorText } from "@/services/errors";
import type { Doc } from "@/convex/_generated/dataModel";

export type TaskItem = Doc<"tk_items">;
export type TaskColumn = Doc<"tk_columns">;

/**
 * Data layer of a task board: board, columns, items, presence, current user and every write.
 * The screen only decides how it looks.
 *
 *  - `m.*` are the writes. Viewers can't write, so for them they do nothing; for everyone else a
 *    refused write shows a notice (`note`) instead of an uncaught "Not allowed".
 *  - `note` / `setNote` hold that short notice (also used by the collaboration toast).
 */
export function useTaskBoard(publicId: string) {
  const board: any = useQuery(api.boards.byPublicId, { publicId });
  const args = board ? { boardId: board._id } : "skip";
  const cols: TaskColumn[] = useQuery(api.kanban.colList, args) ?? [];
  const items: TaskItem[] = useQuery(api.kanban.itemList, args) ?? [];
  const presence: any[] = useQuery(api.presence.list, args) ?? [];
  const me: any = useQuery(api.users.me);
  const [note, setNote] = useState<string | null>(null);

  const raw: Record<string, (...a: any[]) => any> = {
    add: useMutation(api.kanban.itemAdd),
    move: useMutation(api.kanban.itemMove),
    claim: useMutation(api.kanban.itemClaim),
    finish: useMutation(api.kanban.itemFinish),
    trash: useMutation(api.kanban.itemTrash),
    restore: useMutation(api.kanban.itemRestore),
    purge: useMutation(api.kanban.itemPurge),
    colAdd: useMutation(api.kanban.colAdd),
    colUpdate: useMutation(api.kanban.colUpdate),
    colMove: useMutation(api.kanban.colMove),
    colRemove: useMutation(api.kanban.colRemove),
    setStyle: useMutation(api.boards.setStyle),
    rename: useMutation(api.boards.rename),
    setOptions: useMutation(api.boards.setOptions),
  };
  const ro = board?.role === "viewer";
  const isOwner = board?.role === "owner";
  const m: Record<string, (...a: any[]) => Promise<any>> = Object.fromEntries(
    Object.entries(raw).map(([k, f]) => [
      k,
      (...a: any[]) =>
        ro
          ? Promise.resolve(null)
          : Promise.resolve(f(...a)).catch((e) => setNote(errorText(e, "You can't do that on this board."))),
    ]),
  );

  return { board, cols, items, presence, me, m, ro, isOwner, note, setNote };
}

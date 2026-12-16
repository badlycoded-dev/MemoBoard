import { MutableRefObject, useRef, useState } from "react";

type Write = (a: any) => Promise<unknown>;

/** One undoable step. `s` marks strokes, otherwise the entry is an object. */
export type HistoryEntry =
  | { op: "add"; ref: { id: string }; s?: boolean; data: Record<string, unknown> }
  | { op: "del"; ref: { id: string }; s?: boolean; data: Record<string, unknown> }
  | { op: "upd"; ref: { id: string }; before: Record<string, unknown>; after: Record<string, unknown> }
  | { op: "batch"; items: HistoryEntry[] };

type Ops = {
  addS: Write;
  rmS: Write;
  addO: Write;
  rmO: Write;
  patchO: Write;
  boardId?: string;
  gone: MutableRefObject<Set<string>>;
};

/**
 * Undo/redo stack for board edits. An entry is { op: "add" | "del" | "upd" | "batch", ref, s, data,
 * before, after, items }; `s` marks strokes, otherwise the entry is an object.
 */
export function useHistory(ops: Ops) {
  const undoStack = useRef<HistoryEntry[]>([]);
  const redoStack = useRef<HistoryEntry[]>([]);
  const [, rerender] = useState(0);

  const push = (entry: HistoryEntry) => {
    undoStack.current.push(entry);
    redoStack.current = [];
  };

  const apply = async (e: HistoryEntry, undoing: boolean): Promise<void> => {
    if (e.op === "batch") {
      for (const item of undoing ? [...e.items].reverse() : e.items) await apply(item, undoing);
      return;
    }
    if (e.op === "upd") {
      await ops.patchO({ id: e.ref.id, patch: undoing ? e.before : e.after });
      return;
    }
    if ((e.op === "add") === !undoing) {
      e.ref.id = String(await (e.s ? ops.addS : ops.addO)({ boardId: ops.boardId, ...e.data }));
    } else {
      ops.gone.current.add(e.ref.id);
      await (e.s ? ops.rmS : ops.rmO)({ id: e.ref.id });
    }
  };

  const undo = async () => {
    const e = undoStack.current.pop();
    if (!e) return;
    await apply(e, true);
    redoStack.current.push(e);
    rerender((n) => n + 1);
  };

  const redo = async () => {
    const e = redoStack.current.pop();
    if (!e) return;
    await apply(e, false);
    undoStack.current.push(e);
    rerender((n) => n + 1);
  };

  return {
    push,
    undo,
    redo,
    canUndo: undoStack.current.length > 0,
    canRedo: redoStack.current.length > 0,
  };
}

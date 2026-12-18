import { useRef, useState } from "react";

type Write = (a: Record<string, unknown>) => Promise<unknown>;

/** One undoable step. `s` marks strokes, otherwise the entry is an object. */
export type HistoryEntry =
  | { op: "add"; ref: { id: string }; s?: boolean; data: Record<string, unknown> }
  | { op: "del"; ref: { id: string }; s?: boolean; data: Record<string, unknown> }
  | { op: "upd"; ref: { id: string }; before: Record<string, unknown>; after: Record<string, unknown> }
  | { op: "batch"; items: HistoryEntry[] };

export type Ops = {
  addS: Write;
  rmS: Write;
  addO: Write;
  rmO: Write;
  patchO: Write;
  boardId?: string;
  /** Called with the id of an item/stroke that is being deleted. */
  markGone: (id: string) => void;
};

/** Undoes (`undoing`) or redoes one history entry through the board's write functions. */
export async function applyEntry(ops: Ops, e: HistoryEntry, undoing: boolean): Promise<void> {
  if (e.op === "batch") {
    for (const item of undoing ? [...e.items].reverse() : e.items) await applyEntry(ops, item, undoing);
    return;
  }
  if (e.op === "upd") {
    await ops.patchO({ id: e.ref.id, patch: undoing ? e.before : e.after });
    return;
  }
  if ((e.op === "add") === !undoing) {
    e.ref.id = String(await (e.s ? ops.addS : ops.addO)({ boardId: ops.boardId, ...e.data }));
  } else {
    ops.markGone(e.ref.id);
    await (e.s ? ops.rmS : ops.rmO)({ id: e.ref.id });
  }
}

/**
 * Undo/redo stack for board edits. An entry is { op: "add" | "del" | "upd" | "batch", ref, s, data,
 * before, after, items }; `s` marks strokes, otherwise the entry is an object.
 */
export function useHistory(ops: Ops) {
  const undoStack = useRef<HistoryEntry[]>([]);
  const redoStack = useRef<HistoryEntry[]>([]);
  const [can, setCan] = useState({ undo: false, redo: false });
  const sync = () => setCan({ undo: undoStack.current.length > 0, redo: redoStack.current.length > 0 });

  const push = (entry: HistoryEntry) => {
    undoStack.current.push(entry);
    redoStack.current = [];
    sync();
  };

  const apply = (e: HistoryEntry, undoing: boolean) => applyEntry(ops, e, undoing);

  const undo = async () => {
    const e = undoStack.current.pop();
    if (!e) return;
    await apply(e, true);
    redoStack.current.push(e);
    sync();
  };

  const redo = async () => {
    const e = redoStack.current.pop();
    if (!e) return;
    await apply(e, false);
    undoStack.current.push(e);
    sync();
  };

  return {
    push,
    undo,
    redo,
    canUndo: can.undo,
    canRedo: can.redo,
  };
}

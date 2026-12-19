import type { Pt } from "./model";

/** Look of a board item (matches `style` in the `wb_objects` table). */
export type ItemStyle = {
  stroke: string;
  fill: string;
  sw: number;
  fs: number;
  bold: boolean;
  tc: string;
  r?: number;
  dash?: string;
};

/**
 * A board item as the client sees it: a `wb_objects` row, or a temporary one (`_id` starting with "t")
 * while its save is still in flight. `fileUrl` is added by the server list query.
 */
export type WbItem = {
  _id: string;
  _creationTime?: number;
  kind: string;
  taskId?: string;
  taskTitle?: string | null;
  taskStatus?: string;
  taskBoardPublicId?: string | null;
  x: number;
  y: number;
  w: number;
  h: number;
  style: ItemStyle;
  text?: string;
  code?: string;
  hidden?: boolean;
  showContent?: boolean;
  url?: string;
  rot?: number;
  flipX?: boolean;
  flipY?: boolean;
  fromId?: string;
  toId?: string;
  file?: { storageId: string; name: string };
  fileUrl?: string | null;
  updatedAt?: number;
  lockedBy?: string;
  lockedName?: string;
  lockedAt?: number;
  isS?: boolean;
};

/** A pen / marker / wood stroke (`wb_strokes` row, or a temporary one while it is being saved). */
export type WbStroke = {
  _id: string;
  _creationTime?: number;
  tool?: string;
  color: string;
  width: number;
  points: number[];
  isS?: boolean;
};

/** Pen / eraser / ... settings, keyed by tool. */
export type ToolConfig = Record<string, { color: string; width: number }>;

/** What the finger is doing right now (set on touch start, read on move and release). */
export type Live = { p?: Pt } & (
  | { k: "draw" | "cut"; pts: number[] }
  | { k: "erase" }
  | { k: "shape"; s: Pt; from?: string }
  | { k: "resize"; id: string; o: WbItem; handle: string }
  | { k: "move"; id: string; o: WbItem; s: Pt }
  | { k: "pan"; s: Pt; c: { x: number; y: number; k: number } }
);

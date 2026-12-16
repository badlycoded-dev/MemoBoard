/** Board kinds the app knows. Stored in `boards.type` (missing = whiteboard, for old data). */
export type BoardType = "whiteboard" | "task" | "note";

/** One place that maps a board to its screen, so new board types need only one change here. */
export const boardPath = (type: string | undefined, publicId: string) =>
  (type === "task"
    ? `/task/${publicId}`
    : type === "note"
      ? `/note/${publicId}`
      : `/board/${publicId}`) as any;

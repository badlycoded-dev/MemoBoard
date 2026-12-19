import type { BoardType } from "@/services/routes";

/** Look of each board kind on the dashboard: label, icon, tile colour and a one-line hint. */
export const TYPE_META: Record<
  BoardType,
  { label: string; plural: string; icon: any; color: string; hint: string }
> = {
  whiteboard: {
    label: "Whiteboard",
    plural: "Whiteboards",
    icon: "draw",
    color: "#FFD23F",
    hint: "Draw, sketch, pin files",
  },
  task: {
    label: "Task board",
    plural: "Task boards",
    icon: "view-column-outline",
    color: "#7DD3FC",
    hint: "Columns, claims, logs",
  },
  note: {
    label: "Notebook",
    plural: "Notebooks",
    icon: "text-box-edit-outline",
    color: "#86EFAC",
    hint: "Several markdown pages",
  },
};
export const typeOf = (b: { type?: string }): BoardType => (b.type as BoardType) ?? "whiteboard";

/** Access level of a board (boards.access): 2 private, 3 link, 4 public. */
export const ACCESS: Record<number, [string, any]> = {
  2: ["Private", "lock-outline"],
  3: ["Link", "link-variant"],
  4: ["Public", "earth"],
};

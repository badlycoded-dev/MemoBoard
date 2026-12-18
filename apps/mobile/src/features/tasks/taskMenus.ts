import type { Dispatch, SetStateAction } from "react";
import type { Opt } from "@/features/tasks/components/ui";
import type { TaskColumn, TaskItem, useTaskBoard } from "@/features/tasks/hooks/useTaskBoard";
import { ITEM_COLORS } from "@/theme/taskThemes";

const COLOR_NAMES = ["Purple", "Blue", "Green", "Amber", "Red", "Pink", "Cyan", "Slate"];

/** The task actions of the board screen (each one is saved with the person's name). */
export type ItemActions = {
  claim: (it: TaskItem, claim: boolean) => unknown;
  finish: (it: TaskItem, done: boolean) => unknown;
  move: (it: TaskItem, columnId: string) => unknown;
  trash: (it: TaskItem) => unknown;
  restore: (it: TaskItem) => unknown;
  purge: (it: TaskItem) => unknown;
};

type Sheet = { title?: string; options: Opt[] } | null;
type PromptState = { title: string; initial?: string; on: (v: string) => void } | null;

/** What the menus need from the board screen. */
export type MenuEnv = {
  A: ItemActions;
  m: ReturnType<typeof useTaskBoard>["m"];
  multi: boolean;
  cols: TaskColumn[];
  setSheet: Dispatch<SetStateAction<Sheet>>;
  setPrompt: Dispatch<SetStateAction<PromptState>>;
  setOpenId: Dispatch<SetStateAction<string | null>>;
};

/** Opens the action sheet of one task (edit, claim, move, trash, ...). */
export function openItemMenu(it: TaskItem, env: MenuEnv) {
  const { A, multi, cols, setSheet, setOpenId } = env;
  const trashed = it.status === "trashed";
  const options: Opt[] = trashed
    ? [
        { label: "Restore", icon: "delete-restore", on: () => A.restore(it) },
        {
          label: "Void (delete forever)",
          icon: "delete-forever-outline",
          danger: true,
          on: () => A.purge(it),
        },
      ]
    : [
        { label: "Edit task", icon: "pencil-outline", on: () => setOpenId(it._id) },
        {
          label: it.claimedBy ? "Unclaim task" : "Claim task",
          icon: "hand-back-right-outline",
          on: () => A.claim(it, !it.claimedBy),
        },
        ...(multi
          ? [
              {
                label: it.status === "done" ? "Reopen" : "Finish",
                icon: "check-circle-outline" as const,
                on: () => A.finish(it, it.status !== "done"),
              },
            ]
          : []),
        {
          label: "Move to…",
          icon: "arrow-right-bold-outline",
          on: () =>
            setSheet({
              title: "Move to",
              options: cols
                .filter((c) => c._id !== it.columnId)
                .map((c) => ({ label: c.name, on: () => A.move(it, c._id) })),
            }),
        },
        { label: "Send to trash bin", icon: "trash-can-outline", danger: true, on: () => A.trash(it) },
      ];
  setSheet({ title: it.title, options });
}

/** Opens the action sheet of one column (rename, color, move, delete). */
export function openColumnMenu(c: TaskColumn, i: number, env: MenuEnv) {
  const { m, multi, cols, setSheet, setPrompt } = env;
  const options: Opt[] = [
    {
      label: "Rename",
      icon: "pencil-outline",
      on: () =>
        setPrompt({
          title: "Rename column",
          initial: c.name,
          on: (name) => m.colUpdate({ id: c._id, name }),
        }),
    },
    {
      label: "Color",
      icon: "palette-outline",
      on: () =>
        setSheet({
          title: "Column color",
          options: [
            { label: "Default", on: () => m.colUpdate({ id: c._id, color: "" }) },
            ...ITEM_COLORS.map((hex, n) => ({
              label: COLOR_NAMES[n],
              on: () => m.colUpdate({ id: c._id, color: hex }),
            })),
          ],
        }),
    },
  ];
  if (multi) {
    if (i > 0)
      options.push({ label: "Move left", icon: "arrow-left", on: () => m.colMove({ id: c._id, dir: -1 }) });
    if (i < cols.length - 1)
      options.push({
        label: "Move right",
        icon: "arrow-right",
        on: () => m.colMove({ id: c._id, dir: 1 }),
      });
    if (cols.length > 2) {
      const to = cols[i === 0 ? 1 : i - 1];
      options.push({
        label: `Delete (tasks go to ${to.name})`,
        icon: "trash-can-outline",
        danger: true,
        on: () => m.colRemove({ id: c._id, toId: to._id }),
      });
    }
  }
  setSheet({ title: c.name, options });
}

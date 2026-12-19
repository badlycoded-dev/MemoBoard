import { useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "@/services/api";
import { isAndroid } from "@/services/platform";
import { useSettings } from "@/services/settings";
import { typeOf } from "@/features/dashboard/components/meta";

/** Removes the most common markdown marks so a note reads fine as plain widget text. */
const plain = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*[#>]+\s?/gm, "")
    .replace(/^\s*[-*+]\s+\[( |x)\]\s?/gim, (_, c) => (c === " " ? "☐ " : "☑ "))
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/[*_`~]/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/** The widget objects only exist in builds that include expo-widgets (not Expo Go, not web). */
const widgets = () => {
  if (!isAndroid) return null;
  try {
    return {
      note: require("@/widgets/MemoBoardNote").default,
      tasks: require("@/widgets/MemoBoardTasks").default,
      boards: require("@/widgets/MemoBoardBoards").default,
    };
  } catch {
    return null;
  }
};

/**
 * Pushes the current data to the Android home-screen widgets (updateSnapshot).
 * Runs while the app is open; the widgets keep showing the last pushed data afterwards.
 * Which note / task board is shown is chosen in Settings → Widgets.
 */
export function useHomeWidgets() {
  const st = useSettings();
  const boards: any[] | undefined = useQuery(api.boards.list);
  const noteId = st.widgetNoteId as any;
  const taskId = st.widgetTaskId as any;
  const note: any = useQuery(api.notes.firstPage, noteId ? { boardId: noteId } : "skip");
  const cols: any[] | undefined = useQuery(api.kanban.colList, taskId ? { boardId: taskId } : "skip");
  const items: any[] | undefined = useQuery(api.kanban.itemList, taskId ? { boardId: taskId } : "skip");

  // ---- all boards ----
  useEffect(() => {
    const w = widgets();
    if (!w || !boards) return;
    const icon = { whiteboard: "🖊", task: "▦", note: "📝" } as const;
    w.boards.updateSnapshot({
      title: "My boards",
      subtitle: `${boards.length} boards`,
      lines: [...boards].sort((a, b) => b.createdAt - a.createdAt).map((b) => `${icon[typeOf(b)]} ${b.name}`),
    });
  }, [boards]);

  // ---- chosen note ----
  useEffect(() => {
    const w = widgets();
    if (!w) return;
    const b = boards?.find((x) => x._id === noteId);
    if (!noteId || !b) return;
    w.note.updateSnapshot({ title: b.name, lines: plain(note?.content ?? "").slice(0, 8) });
  }, [boards, noteId, note?.content]);

  // ---- chosen task board ----
  useEffect(() => {
    const w = widgets();
    if (!w || !cols || !items) return;
    const b = boards?.find((x) => x._id === taskId);
    if (!b) return;
    const live = items.filter((i) => i.status !== "trashed");
    const count = (s: string) => live.filter((i) => i.status === s).length;
    const open = live
      .filter((i) => i.status === "open" || i.status === "claimed")
      .sort((a, z) => z.importance - a.importance);
    w.tasks.updateSnapshot({
      title: b.name,
      subtitle: `${count("open")} open · ${count("claimed")} doing · ${count("done")} done`,
      lines: open.slice(0, 8).map((i) => `${i.status === "claimed" ? "▶" : "○"} ${i.title}`),
    });
  }, [boards, taskId, cols, items]);
}

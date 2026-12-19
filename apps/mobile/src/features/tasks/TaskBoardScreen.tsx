import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/services/api";
import { errorText } from "@/services/errors";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CollabBar, Toast } from "@/features/collab/components/CollabBar";
import { ColumnBox } from "@/features/tasks/components/ColumnBox";
import { openColumnMenu, openItemMenu } from "./taskMenus";
import { TaskModal } from "@/features/tasks/components/TaskModal";
import { ActionSheet, Opt, Prompt } from "@/features/tasks/components/ui";
import type { Id } from "@/convex/_generated/dataModel";
import { useTaskBoard, type TaskColumn, type TaskItem } from "@/features/tasks/hooks/useTaskBoard";
import { useSettings } from "@/services/settings";
import { TASK_THEMES } from "@/theme/taskThemes";

export default function TaskBoard() {
  const { id, item } = useLocalSearchParams<{ id: string; item?: string }>();
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const st = useSettings();
  const { board, cols, items, presence, me, m, ro, isOwner, note, setNote } = useTaskBoard(id);
  const th = TASK_THEMES[board?.style ?? st.taskTheme] ?? TASK_THEMES.blueprint;
  const by = st.userName.trim() || "me";
  const multi = board?.mode === "multi";
  const showTrash = board?.showTrash ?? st.showTrash;

  const [sheet, setSheet] = useState<{ title?: string; options: Opt[] } | null>(null);
  const [openId, setOpenRaw] = useState<string | null>(null);
  const [linkUsed, setLinkUsed] = useState(false);
  /** Opens (or, with null, closes) a task; once a task was opened or closed by hand the `?item=` link is used up. */
  const setOpenId = (v: string | null) => {
    setLinkUsed(true);
    setOpenRaw(v);
  };
  const [prompt, setPrompt] = useState<{ title: string; initial?: string; on: (v: string) => void } | null>(
    null,
  );
  const [adding, setAdding] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  // Opened from a task link on the whiteboard (`?item=<task id>`): that task is shown once the items have loaded.
  const linkedId = !linkUsed && item && items.some((i) => i._id === item) ? item : null;
  const open = items.find((i) => i._id === (openId ?? linkedId));
  // The whiteboard that belongs to this task board (created on first use).
  const wb: { publicId: string } | null | undefined = useQuery(
    api.boards.attachedWhiteboard,
    board?._id ? { taskBoardId: board._id } : "skip",
  );
  const createWb = useMutation(api.boards.createAttachedWhiteboard);
  const openWhiteboard = async () => {
    try {
      const publicId = wb?.publicId ?? ((await createWb({ taskBoardId: board._id })) as string);
      router.push(`/board/${publicId}` as any);
    } catch (e) {
      setNote(errorText(e, "Could not open the whiteboard."));
    }
  };

  const A = {
    claim: (it: TaskItem, claim: boolean) => m.claim({ id: it._id, by, claim }),
    finish: (it: TaskItem, done: boolean) => m.finish({ id: it._id, by, done }),
    move: (it: TaskItem, columnId: string) =>
      m.move({ id: it._id, columnId: columnId as Id<"tk_columns">, by }),
    trash: (it: TaskItem) => m.trash({ id: it._id, by }),
    restore: (it: TaskItem) => m.restore({ id: it._id, by }),
    purge: (it: TaskItem) => m.purge({ id: it._id }),
  };

  const menuEnv = { A, m, multi, cols, setSheet, setPrompt, setOpenId };
  const itemMenu = (it: TaskItem) => openItemMenu(it, menuEnv);
  const columnMenu = (c: TaskColumn, i: number) => openColumnMenu(c, i, menuEnv);

  const submit = (columnId: string) => {
    const title = draft.trim();
    if (!title) return;
    m.add({ boardId: board._id, columnId: columnId as Id<"tk_columns">, title, by });
    setDraft("");
  };

  const colBox = (
    id: string,
    name: string,
    color: string | undefined,
    list: TaskItem[],
    opts: { menu?: () => void; add?: boolean; trash?: boolean },
  ) => (
    <ColumnBox
      key={id}
      id={id}
      name={name}
      color={color}
      list={list}
      th={th}
      ro={ro}
      meId={me?._id}
      presence={presence}
      {...opts}
      onOpen={setOpenId}
      onItemMenu={itemMenu}
      adding={adding}
      setAdding={setAdding}
      draft={draft}
      setDraft={setDraft}
      onSubmit={submit}
    />
  );

  const themeOptions: Opt[] = [
    {
      label: "Use my default",
      icon: "backup-restore",
      on: () => m.setStyle({ id: board._id, style: undefined }),
    },
    ...Object.entries(TASK_THEMES).map(([k, t]) => ({
      label: t.name + (k === (board?.style ?? st.taskTheme) ? "  ✓" : ""),
      icon: "palette-swatch-outline" as const,
      on: () => m.setStyle({ id: board._id, style: k }),
    })),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingHorizontal: 16,
          paddingTop: ins.top + 12,
          paddingBottom: 8,
        }}
      >
        <Pressable onPress={() => router.replace("/")} hitSlop={10}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={th.colText} />
        </Pressable>
        <Pressable
          style={{ flex: 1 }}
          onPress={() =>
            board &&
            isOwner &&
            setPrompt({
              title: "Rename board",
              initial: board.name,
              on: (name) => m.rename({ id: board._id, name }),
            })
          }
        >
          <Text numberOfLines={1} style={{ color: th.colText, fontSize: 22, fontWeight: "800" }}>
            {board?.name ?? "Loading…"}
          </Text>
          <Text style={{ color: th.colText, opacity: 0.65, fontSize: 12 }}>
            {multi ? "Multi-list board" : "Progress board"}
          </Text>
        </Pressable>
        {multi && !ro && (
          <Pressable
            onPress={() =>
              setPrompt({ title: "New column", on: (name) => m.colAdd({ boardId: board._id, name }) })
            }
            hitSlop={8}
          >
            <MaterialCommunityIcons name="table-column-plus-after" size={24} color={th.colText} />
          </Pressable>
        )}
        {board && (wb || !ro) && (
          <Pressable onPress={openWhiteboard} hitSlop={8} accessibilityLabel="Whiteboard of this task board">
            <MaterialCommunityIcons name="draw" size={24} color={th.colText} />
          </Pressable>
        )}
        {board && (
          <CollabBar
            boardId={board._id}
            publicId={board.publicId}
            ownerId={board.ownerId}
            role={board.role}
            editing={open?.title}
            onNote={setNote}
            tint="rgba(127,127,127,0.25)"
            fg={th.colText}
          />
        )}
        {isOwner && (
          <Pressable onPress={() => setSheet({ title: "Board style", options: themeOptions })} hitSlop={8}>
            <MaterialCommunityIcons name="palette-outline" size={24} color={th.colText} />
          </Pressable>
        )}
        <Pressable
          onPress={() =>
            setSheet({
              title: "Board settings (this board only)",
              options: [
                ...(!isOwner
                  ? []
                  : [
                      {
                        label: `Trash bin column: ${showTrash ? "on" : "off"}`,
                        icon: "trash-can-outline" as const,
                        on: () => m.setOptions({ id: board._id, showTrash: !showTrash }),
                      },
                      {
                        label: "Board style…",
                        icon: "palette-swatch-outline" as const,
                        on: () => setSheet({ title: "Board style", options: themeOptions }),
                      },
                    ]),
                {
                  label: "Global settings",
                  icon: "cog-outline",
                  on: () => router.push("/settings?from=tasks" as any),
                },
              ],
            })
          }
          hitSlop={8}
        >
          <MaterialCommunityIcons name="cog-outline" size={24} color={th.colText} />
        </Pressable>
      </View>

      {/* Page scrolls vertically, so a column simply grows as its list grows. */}
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        <ScrollView horizontal contentContainerStyle={{ padding: 16, gap: 14, alignItems: "flex-start" }}>
          {cols.map((c, i) =>
            colBox(
              c._id,
              c.name,
              c.color,
              items.filter((x) => x.columnId === c._id && x.status !== "trashed"),
              { menu: ro ? undefined : () => columnMenu(c, i), add: !ro },
            ),
          )}
          {showTrash &&
            colBox(
              "trash",
              "Trash bin",
              undefined,
              items.filter((x) => x.status === "trashed"),
              { trash: true },
            )}
        </ScrollView>
      </ScrollView>

      <Toast note={note} onNote={setNote} />
      {open && (
        <TaskModal
          readOnly={ro}
          it={open}
          th={th}
          cols={cols}
          mode={board?.mode}
          by={by}
          onClose={() => setOpenId(null)}
          onDenied={(who: string) => {
            setOpenId(null);
            setNote(`${who} is editing this task`);
          }}
          onClaim={A.claim}
          onFinish={A.finish}
          onMove={A.move}
          onTrash={A.trash}
          onRestore={A.restore}
          onPurge={A.purge}
        />
      )}
      <ActionSheet
        th={th}
        title={sheet?.title}
        options={sheet?.options ?? null}
        onClose={() => setSheet(null)}
      />
      <Prompt
        th={th}
        visible={!!prompt}
        title={prompt?.title ?? ""}
        initial={prompt?.initial}
        onSubmit={(v) => prompt?.on(v)}
        onClose={() => setPrompt(null)}
      />
    </View>
  );
}

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CollabBar, Toast } from "@/features/collab/components/CollabBar";
import { Markdown, mdPalette } from "@/features/tasks/components/Markdown";
import { Prompt } from "@/features/tasks/components/ui";
import { MarkdownEditor } from "@/features/tasks/components/MarkdownEditor";
import { BoardHeader } from "@/features/whiteboard/components/BoardHeader";
import { useNote } from "@/features/notes/hooks/useNote";
import { api } from "@/services/api";
import { useSettings } from "@/services/settings";
import { useUpload } from "@/services/upload";
import { themes } from "@/theme/theme";
import { TASK_THEMES } from "@/theme/taskThemes";

/**
 * Note board: one markdown page.
 *  - Everyone who can open the board reads it rendered (viewers: read-only).
 *  - Editors/owner press the pencil: the page is locked for others, edited with the markdown
 *    editor and auto-saved; press the check to finish.
 */
export default function NoteBoard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const st = useSettings();
  const dark = st.theme === "dark";
  const pal = mdPalette(dark);

  // ---- data ----
  const board: any = useQuery(api.boards.byPublicId, { publicId: id });
  const [toast, setToast] = useState<string | null>(null);
  const { text, status, canEdit, editing, setEditing, change, finish, saveNow } = useNote(board, setToast);
  const rename = useMutation(api.boards.rename);
  const [renaming, setRenaming] = useState(false);
  const isOwner = board?.role === "owner";
  const boardId = board?._id; // read once, null-safe: the board is undefined while loading and null without access
  const uploadFile = useUpload(boardId);
  const urlOf = useMutation(api.kanban.urlOf);

  // Uploads for the editor's attach/gallery buttons (same storage as task content).
  const upload = async (a: any) => {
    const blob = await (await fetch(a.uri)).blob();
    return (await urlOf({ storageId: await uploadFile(blob, a.mimeType) })) as string;
  };

  return (
    <View style={{ flex: 1, backgroundColor: themes[st.theme].canvas }}>
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingTop: ins.top + 76,
          paddingBottom: 120,
          maxWidth: 820,
          width: "100%",
          alignSelf: "center",
        }}
        keyboardShouldPersistTaps="handled"
      >
        {!board ? (
          <Text style={{ color: pal.muted }}>Loading…</Text>
        ) : editing ? (
          <MarkdownEditor value={text} onChange={change} upload={upload} dark={dark} />
        ) : (
          <View
            style={{
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.border,
              borderRadius: 12,
              padding: 16,
              minHeight: 240,
            }}
          >
            {text.trim() ? (
              // Ticking a task-list box counts as an edit, so it needs edit rights and is saved right away.
              <Markdown src={text} dark={dark} onChange={canEdit ? saveNow : undefined} />
            ) : (
              <Text style={{ color: pal.muted }}>
                {canEdit ? "This note is empty. Press the pencil to write." : "This note is empty."}
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      <BoardHeader
        title={board?.name ?? "Note"}
        accent={st.accent}
        variant={st.headerStyle}
        topInset={ins.top}
        onBack={() => router.replace("/")}
        onSettings={() => router.push("/settings" as any)}
        right={
          board && (
            <CollabBar
              boardId={boardId}
              publicId={board.publicId}
              ownerId={board.ownerId}
              role={board.role}
              editing={editing ? board.name : undefined}
              onNote={setToast}
            />
          )
        }
      />

      {board && (status !== "idle" || isOwner) && (
        <View
          style={{
            position: "absolute",
            top: ins.top + 64,
            right: 16,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          {status !== "idle" && (
            <Text style={{ color: pal.muted, fontSize: 12 }}>
              {status === "saving" ? "Saving…" : "✓ Saved"}
            </Text>
          )}
          {isOwner && (
            <Pressable onPress={() => setRenaming(true)} hitSlop={10}>
              <MaterialCommunityIcons name="rename-box-outline" size={20} color={pal.muted} />
            </Pressable>
          )}
        </View>
      )}
      <Prompt
        title="Rename note"
        initial={board?.name ?? ""}
        visible={renaming}
        onSubmit={(name) => boardId && rename({ id: boardId, name })}
        onClose={() => setRenaming(false)}
        th={{ ...TASK_THEMES.blueprint, dark } as any}
      />

      {canEdit && (
        <Pressable
          onPress={() => (editing ? finish() : setEditing(true))}
          style={{
            position: "absolute",
            right: 20,
            bottom: 24,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: st.accent,
            alignItems: "center",
            justifyContent: "center",
            elevation: 4,
          }}
        >
          <MaterialCommunityIcons name={editing ? "check" : "pencil"} size={26} color="#fff" />
        </Pressable>
      )}
      <Toast note={toast} onNote={setToast} />
    </View>
  );
}

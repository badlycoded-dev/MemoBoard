import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CollabBar, Toast } from "@/features/collab/components/CollabBar";
import { Markdown, mdPalette } from "@/features/tasks/components/Markdown";
import { Prompt } from "@/features/tasks/components/ui";
import { MarkdownEditor } from "@/features/tasks/components/MarkdownEditor";
import { BoardHeader } from "@/features/whiteboard/components/BoardHeader";
import { PageTabs } from "@/features/notes/components/PageTabs";
import { useNote } from "@/features/notes/hooks/useNote";
import { api } from "@/services/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSettings } from "@/services/settings";
import { useUpload } from "@/services/upload";
import { themes } from "@/theme/theme";
import { TASK_THEMES } from "@/theme/taskThemes";

type PageProps = {
  board: any;
  pageId: Id<"nt_docs">;
  dark: boolean;
  onNote: (m: string) => void;
  onEditing: (on: boolean) => void;
};

/** One page of the notebook: rendered text, or the markdown editor while it is being edited. Keyed by page id. */
function NotePage({ board, pageId, dark, onNote, onEditing }: PageProps) {
  const ins = useSafeAreaInsets();
  const st = useSettings();
  const pal = mdPalette(dark);
  const { text, status, canEdit, editing, setEditing, change, finish, saveNow } = useNote(
    board,
    pageId,
    onNote,
  );
  const uploadFile = useUpload(board?._id);
  const urlOf = useMutation(api.kanban.urlOf);
  // Uploads for the editor's attach/gallery buttons (same storage as task content).
  const upload = async (a: any) => {
    const blob = await (await fetch(a.uri)).blob();
    return (await urlOf({ storageId: await uploadFile(blob, a.mimeType, a.name) })) as string;
  };
  useEffect(() => {
    onEditing(editing);
    return () => onEditing(false);
  }, [editing]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
          maxWidth: 820,
          width: "100%",
          alignSelf: "center",
        }}
        keyboardShouldPersistTaps="handled"
      >
        {editing ? (
          <MarkdownEditor value={text} onChange={change} upload={upload} dark={dark} variant="notebook" />
        ) : (
          <View
            style={{
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.border,
              borderRadius: 12,
              padding: 18,
              minHeight: 240,
            }}
          >
            {text.trim() ? (
              // Ticking a task-list box counts as an edit, so it needs edit rights and is saved right away.
              <Markdown src={text} dark={dark} variant="notebook" onChange={canEdit ? saveNow : undefined} />
            ) : (
              <Text style={{ color: pal.muted }}>
                {canEdit ? "This page is empty. Press the pencil to write." : "This page is empty."}
              </Text>
            )}
          </View>
        )}
      </ScrollView>
      {status !== "idle" && (
        <Text style={{ position: "absolute", top: 4, right: 18, color: pal.muted, fontSize: 12 }}>
          {status === "saving" ? "Saving…" : "✓ Saved"}
        </Text>
      )}
      {canEdit && (
        <Pressable
          onPress={() => (editing ? finish() : setEditing(true))}
          style={{
            position: "absolute",
            right: 20,
            bottom: 24 + ins.bottom,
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
    </View>
  );
}

/**
 * Notebook: a board with several markdown pages.
 *  - Everyone who can open the board reads a page rendered (viewers: read-only).
 *  - Editors/owner press the pencil: the page is locked for others, edited with the markdown
 *    editor and auto-saved; press the check to finish. Pages are added, renamed, moved and deleted in the tab bar.
 */
export default function Notebook() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const st = useSettings();
  const dark = st.theme === "dark";
  const pal = mdPalette(dark);
  const th = { ...TASK_THEMES.blueprint, dark } as any;

  const board: any = useQuery(api.boards.byPublicId, { publicId: id });
  const boardId = board?._id; // read once, null-safe: the board is undefined while loading and null without access
  const canEdit = board?.role === "owner" || board?.role === "editor";
  const isOwner = board?.role === "owner";
  const pagesQ: any[] | undefined = useQuery(api.notes.pages, boardId ? { boardId } : "skip");
  const pages = pagesQ ?? [];
  const [pageId, setPageId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renamingPage, setRenamingPage] = useState(false);
  const rename = useMutation(api.boards.rename);
  const addPage = useMutation(api.notes.addPage);
  const renamePage = useMutation(api.notes.renamePage);
  const movePage = useMutation(api.notes.movePage);
  const removePage = useMutation(api.notes.removePage);

  const current = pages.find((p) => p._id === pageId) ?? pages[0];
  const fail = (e: any) => setToast(e?.data ?? "Could not change the notebook.");

  // A notebook with no page yet gets its first page as soon as an editor opens it.
  const creating = useRef(false);
  useEffect(() => {
    if (boardId && canEdit && pagesQ && pagesQ.length === 0 && !creating.current) {
      creating.current = true;
      addPage({ boardId })
        .then((p: any) => setPageId(p))
        .catch(fail)
        .finally(() => (creating.current = false));
    }
  }, [boardId, canEdit, pagesQ?.length]);

  return (
    <View style={{ flex: 1, backgroundColor: themes[st.theme].canvas, paddingTop: ins.top + 70 }}>
      {!board || !pagesQ ? (
        <Text style={{ color: pal.muted, padding: 16 }}>Loading…</Text>
      ) : (
        <>
          <PageTabs
            pages={pages}
            currentId={current?._id}
            onSelect={setPageId}
            canEdit={canEdit}
            onAdd={() =>
              addPage({ boardId })
                .then((p: any) => setPageId(p))
                .catch(fail)
            }
            onRename={() => setRenamingPage(true)}
            onMove={(by) => current && movePage({ pageId: current._id, by }).catch(fail)}
            onRemove={() =>
              current &&
              removePage({ pageId: current._id })
                .then((r: any) => {
                  if (r?.status === "locked") setToast(`${r.by} is editing this page`);
                  else setPageId(null);
                })
                .catch(fail)
            }
            pal={pal}
            accent={st.accent}
          />
          {current ? (
            <NotePage
              key={current._id}
              board={board}
              pageId={current._id}
              dark={dark}
              onNote={setToast}
              onEditing={setEditing}
            />
          ) : (
            <Text style={{ color: pal.muted, padding: 16 }}>This notebook has no pages.</Text>
          )}
        </>
      )}

      <BoardHeader
        title={board?.name ?? "Notebook"}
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
      {board && isOwner && (
        <Pressable
          onPress={() => setRenaming(true)}
          hitSlop={10}
          style={{ position: "absolute", top: ins.top + 64, right: 16 }}
        >
          <MaterialCommunityIcons name="rename-box-outline" size={20} color={pal.muted} />
        </Pressable>
      )}
      <Prompt
        title="Rename notebook"
        initial={board?.name ?? ""}
        visible={renaming}
        onSubmit={(name) => boardId && rename({ id: boardId, name })}
        onClose={() => setRenaming(false)}
        th={th}
      />
      <Prompt
        title="Rename page"
        initial={current?.title ?? ""}
        visible={renamingPage}
        onSubmit={(title) => current && renamePage({ pageId: current._id, title }).catch(fail)}
        onClose={() => setRenamingPage(false)}
        th={th}
      />
      <Toast note={toast} onNote={setToast} />
    </View>
  );
}

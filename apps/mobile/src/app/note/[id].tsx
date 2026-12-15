import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CollabBar, Toast } from "@/components/collab/CollabBar";
import { Markdown, mdPalette } from "@/components/tasks/Markdown";
import { MarkdownEditor } from "@/components/tasks/MarkdownEditor";
import { BoardHeader } from "@/components/whiteboard/BoardHeader";
import { useLock } from "@/hooks/useLock";
import { api } from "@/services/api";
import { useSettings } from "@/services/settings";
import { themes } from "@/theme/theme";

const SAVE_DELAY_MS = 800; // text is saved this long after the last keystroke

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
  const doc: any = useQuery(api.notes.get, board ? { boardId: board._id } : "skip");
  const save = useMutation(api.notes.save);
  const lockNote = useMutation(api.notes.lock);
  const unlockNote = useMutation(api.notes.unlock);
  const uploadUrl = useMutation(api.kanban.uploadUrl);
  const urlOf = useMutation(api.kanban.urlOf);
  const canEdit = board?.role === "owner" || board?.role === "editor";

  // ---- local editing state ----
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const dirty = useRef(false); // true while local text has changes not yet saved
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Follow the server copy unless the user has unsaved changes.
  useEffect(() => { if (!dirty.current) setText(doc?.content ?? ""); }, [doc?.content]);

  const flush = async (content: string) => {
    if (!board) return;
    const r: any = await save({ boardId: board._id, content }).catch(() => null);
    if (r?.status === "locked") { setToast(`${r.by} is editing this note`); setEditing(false); }
    else if (r) dirty.current = false;
  };
  const change = (v: string) => {
    setText(v);
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => flush(v), SAVE_DELAY_MS);
  };
  const finish = async () => {
    if (timer.current) clearTimeout(timer.current);
    if (dirty.current) await flush(text);
    setEditing(false);
  };

  // Hold the editing lock only while editing; denied = someone else is editing.
  useLock(editing && canEdit && board ? board._id : null, ({ id: boardId }) => lockNote({ boardId }), ({ id: boardId }) => unlockNote({ boardId }),
    (who) => { setToast(`${who} is editing this note`); setEditing(false); });

  // Save pending text when leaving the screen.
  const latest = useRef({ text, flush });
  latest.current = { text, flush };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); if (dirty.current) latest.current.flush(latest.current.text); }, []);

  // Uploads for the editor's attach/gallery buttons (same storage as task content).
  const upload = async (a: any) => {
    const blob = await (await fetch(a.uri)).blob();
    const res = await fetch(await uploadUrl(), { method: "POST", headers: { "Content-Type": a.mimeType ?? "application/octet-stream" }, body: blob });
    return (await urlOf({ storageId: (await res.json()).storageId })) as string;
  };

  return (
    <View style={{ flex: 1, backgroundColor: themes[st.theme].canvas }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: ins.top + 76, paddingBottom: 120, maxWidth: 820, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">
        {!board ? (
          <Text style={{ color: pal.muted }}>Loading…</Text>
        ) : editing ? (
          <MarkdownEditor value={text} onChange={change} upload={upload} dark={dark} />
        ) : (
          <View style={{ backgroundColor: pal.surface, borderWidth: 1, borderColor: pal.border, borderRadius: 12, padding: 16, minHeight: 240 }}>
            {text.trim() ? (
              // Ticking a task-list box counts as an edit, so it needs edit rights and is saved right away.
              <Markdown src={text} dark={dark} onChange={canEdit ? (v) => { setText(v); flush(v); } : undefined} />
            ) : (
              <Text style={{ color: pal.muted }}>{canEdit ? "This note is empty. Press the pencil to write." : "This note is empty."}</Text>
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
        right={board && <CollabBar boardId={board._id} publicId={board.publicId} ownerId={board.ownerId} role={board.role} editing={editing ? board.name : undefined} onNote={setToast} />}
      />

      {canEdit && (
        <Pressable onPress={() => (editing ? finish() : setEditing(true))}
          style={{ position: "absolute", right: 20, bottom: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: st.accent, alignItems: "center", justifyContent: "center", elevation: 4 }}>
          <MaterialCommunityIcons name={editing ? "check" : "pencil"} size={26} color="#fff" />
        </Pressable>
      )}
      <Toast note={toast} onNote={setToast} />
    </View>
  );
}

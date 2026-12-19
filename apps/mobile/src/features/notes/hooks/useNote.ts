import { useLatest } from "@/hooks/useLatest";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/services/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useLock } from "@/hooks/useLock";

/** Text is saved this long after the last keystroke. */
const SAVE_DELAY_MS = 800;

/**
 * Data layer of one notebook page: server text, local editing text, debounced auto-save and the
 * editing lock. The screen only decides how it looks. Use it in a component keyed by `pageId`,
 * so switching pages starts with fresh state (and saves the old page on the way out).
 *
 *  - `text` is what to show; while `editing` it is the local copy, otherwise it follows the server.
 *  - `change(v)` updates the text and schedules a save; `finish()` saves right away and stops editing.
 *  - `onNote(message)` is called with short notices ("Anna is editing this page").
 */
export function useNote(board: any, pageId: Id<"nt_docs"> | undefined, onNote: (message: string) => void) {
  const doc: any = useQuery(api.notes.get, pageId ? { pageId } : "skip");
  const save = useMutation(api.notes.save);
  const lockNote = useMutation(api.notes.lock);
  const unlockNote = useMutation(api.notes.unlock);

  const canEdit = board?.role === "owner" || board?.role === "editor";
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle"); // for the "saved" indicator
  const dirty = useRef(false); // local text has changes that are not saved yet
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Follow the server copy unless the user has unsaved changes.
  useEffect(() => {
    if (!dirty.current) setText(doc?.content ?? "");
  }, [doc?.content]);

  const flush = async (content: string) => {
    if (!pageId) return;
    setStatus("saving");
    const r: any = await save({ pageId, content }).catch(() => null);
    if (r?.status === "locked") {
      onNote(`${r.by} is editing this page`);
      setEditing(false);
    } else if (r) {
      dirty.current = false;
      setStatus("saved");
    } else setStatus("idle");
  };
  const change = (v: string) => {
    setText(v);
    setStatus("idle");
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => flush(v), SAVE_DELAY_MS);
  };
  const finish = async () => {
    if (timer.current) clearTimeout(timer.current);
    if (dirty.current) await flush(text);
    setEditing(false);
  };

  // The lock is held only while editing; "denied" means someone else is editing.
  useLock(
    editing && canEdit && pageId ? pageId : null,
    ({ id: pageId }) => lockNote({ pageId }),
    ({ id: pageId }) => unlockNote({ pageId }),
    (who) => {
      onNote(`${who} is editing this page`);
      setEditing(false);
    },
  );

  // Save pending text when leaving the screen.
  const latest = useLatest({ text, flush });
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (dirty.current) latest.current.flush(latest.current.text);
    },
    [],
  );

  return {
    text,
    status,
    canEdit,
    editing,
    setEditing,
    change,
    finish,
    saveNow: (v: string) => {
      setText(v);
      flush(v);
    },
  };
}

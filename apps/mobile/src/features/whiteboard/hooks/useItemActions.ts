import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { defStyle, type Pt, type Tool } from "@/features/whiteboard/components/model";
import type { PinKind } from "@/features/whiteboard/components/constants";
import type { EditForm } from "@/features/whiteboard/components/EditSheet";
import type { HistoryEntry } from "@/features/whiteboard/hooks/useHistory";
import type { WbItem } from "@/features/whiteboard/components/types";
import {
  TEXT_PICKER_TYPES,
  embedSize,
  isAudio,
  isPdf,
  isVideo,
  isTextFile,
  isImg,
} from "@/features/whiteboard/components/utils";

/** What item actions need from the board screen. */
export type ItemActionDeps = {
  linkAt: MutableRefObject<Pt | null>;
  dropPoint: MutableRefObject<Pt | null>;
  board?: { _id: string } | null;
  upload: (blob: Blob, mimeType?: string | null, name?: string) => Promise<string>;
  /** Shows a failed upload (for example "storage limit reached"). */
  onError: (e: unknown) => void;
  patchO: (a: { id: string; patch: Record<string, unknown> }) => Promise<unknown>;
  form: EditForm | null;
  setForm: Dispatch<SetStateAction<EditForm | null>>;
  fo?: WbItem | null;
  push: (entry: HistoryEntry) => void;
  create: (isS: boolean, data: Record<string, unknown>) => Promise<{ id: string }>;
  setSel: (v: string | null) => void;
  setTool: Dispatch<SetStateAction<Tool>>;
  setGrp: Dispatch<SetStateAction<any>>;
  setSheet: Dispatch<SetStateAction<null | "size" | "scale" | "color">>;
  setLinkPrompt: Dispatch<SetStateAction<boolean>>;
  dim: MutableRefObject<{ w: number; h: number }>;
  W: (p: Pt) => Pt;
};

/** Actions that create and edit board items (text, tips, code, files, links) and the edit sheet. */
export function useItemActions(deps: ItemActionDeps) {
  const {
    linkAt,
    dropPoint,
    upload,
    onError,
    patchO,
    form,
    setForm,
    fo,
    push,
    create,
    setSel,
    setTool,
    setGrp,
    setSheet,
    dim,
    W,
  } = deps;

  // Widgets keep their own state in text/code, and task links have nothing to edit, so the edit sheet never opens for them.
  const openEdit = (o: any) =>
    o.kind !== "widget" &&
    o.kind !== "task" &&
    setForm({
      id: o._id,
      o,
      text: o.text ?? "",
      code: o.code ?? "",
      s: { ...o.style },
      show: !!o.showContent,
      url: o.url ?? "",
    });
  const save = async () => {
    if (!form) return;
    const o = form.o;
    const name: string = fo?.file?.name ?? "";
    let code = form.code;
    if (o.kind === "pin" && form.show && isTextFile(name) && !code && fo?.fileUrl) {
      code = await (await fetch(fo.fileUrl)).text();
    }
    const after: any = {
      text: form.text,
      code,
      style: form.s,
      showContent: form.show,
      ...(o.kind === "link" ? { url: form.url } : {}),
    };
    const before: any = {
      text: o.text ?? "",
      code: o.code ?? "",
      style: o.style,
      showContent: !!o.showContent,
    };
    if ((o.kind === "pin" || o.kind === "link") && form.show !== !!o.showContent) {
      // switching between file chip and media view resizes the item
      const size = isPdf(name)
        ? { w: 420, h: 560 }
        : isVideo(name)
          ? { w: 480, h: 300 }
          : isImg(name)
            ? { w: 320, h: 240 }
            : o.kind === "link"
              ? embedSize(o.url ?? "")
              : { w: 360, h: 240 };
      Object.assign(after, form.show ? size : { w: 230, h: 46 });
      Object.assign(before, { w: o.w, h: o.h });
    }
    push({ ref: { id: o._id }, op: "upd", before, after });
    patchO({ id: o._id, patch: after });
    setForm(null);
  };
  const attach = async () => {
    if (!form) return;
    const r = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (r.canceled) return;
    const a = r.assets[0],
      blob = await (await fetch(a.uri)).blob();
    const storageId = await upload(blob, a.mimeType, a.name).catch(onError);
    if (!storageId) return;
    await patchO({ id: form.id, patch: { file: { storageId, name: a.name } } });
  };

  const mid = () => dropPoint.current ?? W({ x: dim.current.w / 2, y: dim.current.h / 2 });
  const place = async (data: any, edit: boolean) => {
    const ref = await create(false, data);
    setSel(ref.id);
    setTool("select");
    setGrp(null);
    setSheet(null);
    if (edit)
      setForm({
        id: ref.id,
        o: { ...data, _id: ref.id },
        text: data.text ?? "",
        code: data.code ?? "",
        s: { ...data.style },
        show: false,
      });
  };
  const addText = () => {
    const m = mid();
    place(
      {
        kind: "text",
        x: m.x - 100,
        y: m.y - 20,
        w: 200,
        h: 40,
        text: "Text",
        style: { ...defStyle, stroke: "none", fill: "none", fs: 22 },
      },
      true,
    );
  };
  const addTip = () => {
    const m = mid();
    place(
      {
        kind: "tip",
        x: m.x + 30,
        y: m.y - 60,
        w: -30,
        h: 60,
        text: "Hint",
        style: { ...defStyle, fs: 14 },
      },
      true,
    );
  };
  const addCode = () => {
    const m = mid();
    place(
      {
        kind: "code",
        x: m.x - 150,
        y: m.y - 100,
        w: 300,
        h: 200,
        text: "snippet.txt",
        code: "",
        style: { ...defStyle, fill: "#F9FAFB", sw: 1, fs: 11 },
      },
      true,
    );
  };
  const addLink = (raw: string) => {
    const url = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
    const m = linkAt.current ?? mid();
    linkAt.current = null;
    place(
      {
        kind: "link",
        url,
        x: m.x - 115,
        y: m.y - 23,
        w: 230,
        h: 46,
        showContent: false,
        style: { ...defStyle, fill: "none" },
      },
      false,
    );
  };
  /**
   * Uploads a local file (picked, photographed or recorded) and places it on the board:
   * images, videos and audio open ready to view / play, PDFs open as a viewer, other files start as chips.
   */
  const pinAsset = async (
    a: { uri: string; name: string; mimeType?: string | null },
    at: Pt | null = null,
  ) => {
    const blob = await (await fetch(a.uri)).blob();
    const storageId = await upload(blob, a.mimeType, a.name).catch(onError);
    if (!storageId) return;
    const file = { storageId, name: a.name };
    const m = at ?? mid();
    const audio = isAudio(a.name);
    const pdf = isPdf(a.name);
    const video = isVideo(a.name);
    const img = isImg(a.name);
    const w = audio ? 270 : pdf ? 420 : video || img ? 320 : 230;
    const h = audio ? 84 : pdf ? 560 : video || img ? 240 : 46;
    await place(
      {
        kind: "pin",
        x: m.x - w / 2,
        y: m.y - h / 2,
        w,
        h,
        file,
        showContent: video || pdf || img,
        style: { ...defStyle, fill: "none" },
      },
      false,
    );
  };
  /** Opens the device's file picker (several files at once) and places every chosen file, a little apart. */
  const pickFiles = async (kind: PinKind) => {
    const type =
      kind === "image"
        ? "image/*"
        : kind === "audio"
          ? "audio/*"
          : kind === "video"
            ? "video/*"
            : kind === "text"
              ? TEXT_PICKER_TYPES
              : "*/*";
    const r = await DocumentPicker.getDocumentAsync({ type, multiple: true, copyToCacheDirectory: true });
    if (r.canceled) return;
    const base = mid();
    for (const [i, a] of r.assets.entries())
      await pinAsset(
        { uri: a.uri, name: a.name, mimeType: a.mimeType },
        { x: base.x + i * 28, y: base.y + i * 28 },
      );
  };
  /** Takes a photo or records a video with the phone's camera (a file picker on web) and places it on the board. */
  const capture = async (kind: "image" | "video") => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return onError(new Error("Camera permission is needed."));
    const r = await ImagePicker.launchCameraAsync(
      kind === "video"
        ? { mediaTypes: ["videos"], videoMaxDuration: 120 }
        : { mediaTypes: ["images"], quality: 0.85 },
    );
    if (r.canceled) return;
    const a = r.assets[0];
    const e = (a.fileName ?? a.uri).split(".").pop()?.toLowerCase();
    const fallback = kind === "video" ? "mp4" : "jpg";
    const name =
      a.fileName ??
      `${kind === "video" ? "video" : "photo"}-${Date.now()}.${e && e.length <= 4 ? e : fallback}`;
    await pinAsset({
      uri: a.uri,
      name,
      mimeType: a.mimeType ?? (kind === "video" ? "video/mp4" : "image/jpeg"),
    });
  };
  /** Puts a link to a task of the attached task board on the whiteboard (it shows the task's current title). */
  const addTaskLink = (t: { _id: string; title: string }) => {
    const m = mid();
    place(
      {
        kind: "task",
        taskId: t._id,
        text: t.title,
        x: m.x - 120,
        y: m.y - 26,
        w: 240,
        h: 52,
        style: { ...defStyle, fill: "none" },
      },
      false,
    );
  };
  const loadText = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: TEXT_PICKER_TYPES, copyToCacheDirectory: true });
    if (r.canceled) return;
    const a = r.assets[0],
      t = await (await fetch(a.uri)).text();
    setForm((f: any) => ({ ...f, code: t, text: a.name }));
  };

  const addEmoji = (emoji: string) => {
    const m = mid();
    place(
      {
        kind: "text",
        x: m.x - 40,
        y: m.y - 40,
        w: 80,
        h: 80,
        text: emoji,
        style: { ...defStyle, stroke: "none", fill: "none", fs: 56 },
      },
      false,
    );
  };
  return {
    addEmoji,
    openEdit,
    save,
    attach,
    mid,
    place,
    addText,
    addTip,
    addCode,
    addLink,
    pickFiles,
    capture,
    addTaskLink,
    pinAsset,
    loadText,
  };
}

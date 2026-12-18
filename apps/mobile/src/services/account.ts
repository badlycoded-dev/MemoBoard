import * as DocumentPicker from "expo-document-picker";
import { useMutation } from "convex/react";
import { api } from "@/services/api";
import { useUpload } from "@/services/upload";

/** Picks an image, stores it, and sets it as the user's avatar. */
export function useChangeAvatar() {
  const upload = useUpload();
  const urlOf = useMutation(api.kanban.urlOf);
  const update = useMutation(api.users.update);
  return async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: "image/*", copyToCacheDirectory: true });
    if (r.canceled) return;
    const a = r.assets[0];
    const blob = await (await fetch(a.uri)).blob();
    const url = await urlOf({ storageId: await upload(blob, a.mimeType ?? "image/jpeg") });
    if (url) await update({ image: url });
  };
}

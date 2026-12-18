import { useCallback, useEffect, useRef, useState } from "react";
import { useLatest } from "@/hooks/useLatest";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/services/api";
import { useGuard } from "@/hooks/useGuard";
import { errorText } from "@/services/errors";
import { useUpload } from "@/services/upload";
import { PARTIAL_UPDATES } from "@/services/flags";

/**
 * Data layer of a whiteboard: board, strokes and objects (loaded page by page), presence, and every
 * write. The screen only decides how it looks.
 *
 *  - `addS/rmS/addO/rmO/patchO` are the writes. Viewers can't write, so for them they do nothing.
 *  - `patchO` sends edits one at a time per object with the `updatedAt` the client last saw, so the
 *    server can tell a real conflict (saved as a draft) from our own consecutive edits.
 *  - `note` / `setNote` hold short notices (locked item, draft saved, not allowed).
 */
export function useWhiteboard(publicId: string) {
  const board = useQuery(api.boards.byPublicId, { publicId });
  const args = board ? { boardId: board._id } : "skip";
  // Loaded page by page; the effect keeps pulling pages until the board is complete.
  const strokesQ = usePaginatedQuery(api.strokes.list, args, { initialNumItems: 100 });
  const objsQ = usePaginatedQuery(api.objects.list, args, { initialNumItems: 100 });
  useEffect(() => {
    if (strokesQ.status === "CanLoadMore") strokesQ.loadMore(200);
  }, [strokesQ.status, strokesQ.results.length]);
  useEffect(() => {
    if (objsQ.status === "CanLoadMore") objsQ.loadMore(200);
  }, [objsQ.status, objsQ.results.length]);
  const strokesRaw: any[] = strokesQ.results;
  const objsRaw: any[] = objsQ.results;
  const rawAddS: any = useMutation(api.strokes.add),
    rawRmS: any = useMutation(api.strokes.remove);
  const rawAddO: any = useMutation(api.objects.add),
    rawRmO: any = useMutation(api.objects.remove),
    rawPatch: any = useMutation(api.objects.patch),
    lockO: any = useMutation(api.objects.lock),
    unlockO: any = useMutation(api.objects.unlock),
    setWidgetState = useMutation(api.objects.widgetState),
    widgetOp = useMutation(api.objects.widgetOp);
  const me: any = useQuery(api.users.me);
  const presence: any[] = useQuery(api.presence.list, args) ?? [];
  const [note, setNote] = useState<string | null>(null);
  // Viewers get a read-only board: no toolbar, and every write is a no-op instead of a rejected promise.
  const ro = board?.role === "viewer";
  const roRef = useLatest(ro);
  const blocked = () => roRef.current,
    onErr = (e: unknown) => setNote(errorText(e, "You can't edit this board."));
  const addS = useGuard(rawAddS, blocked, onErr),
    rmS = useGuard(rawRmS, blocked, onErr);
  const addO = useGuard(rawAddO, blocked, onErr),
    rmO = useGuard(rawRmO, blocked, onErr);
  // Edits are sent one at a time per object with the updatedAt the client last saw, so the server
  // can tell a real conflict (saved as a draft) from our own consecutive edits.
  const objsRef = useLatest<any[]>(objsRaw);
  const rawRef = useLatest(rawPatch);
  const seen = useRef(new Map<string, number>());
  const chain = useRef(new Map<string, Promise<any>>());
  const patchO: any = useCallback((a: any) => {
    if (roRef.current) return Promise.resolve(null);
    const next = (chain.current.get(a.id) ?? Promise.resolve())
      .catch(() => {})
      .then(async () => {
        const cached = objsRef.current.find((o) => o._id === a.id)?.updatedAt;
        const mine = seen.current.get(a.id);
        const base = !PARTIAL_UPDATES
          ? undefined
          : mine !== undefined && mine >= (cached ?? 0)
            ? mine
            : cached;
        try {
          const r = await rawRef.current({ ...a, base });
          if (r?.status === "ok") seen.current.set(a.id, r.updatedAt);
          else if (r?.status === "locked") setNote(`${r.by} is editing this item`);
          else if (r?.status === "draft")
            setNote("Someone changed this item first. Your edit was saved as a draft.");
          else if (r?.status === "draft_full") setNote("Draft limit reached (5). Discard a draft first.");
          return r;
        } catch (e) {
          setNote(errorText(e, "You can't edit this board."));
          return null;
        }
      });
    chain.current.set(a.id, next);
    return next;
  }, []);
  const upload = useUpload(board?._id);

  return {
    board,
    strokesRaw,
    objsRaw,
    addS,
    rmS,
    addO,
    rmO,
    patchO,
    lockO,
    unlockO,
    setWidgetState,
    widgetOp,
    upload,
    me,
    presence,
    note,
    setNote,
    ro,
  };
}

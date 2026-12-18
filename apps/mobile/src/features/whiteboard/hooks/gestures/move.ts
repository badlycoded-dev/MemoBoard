import { resized, type Pt } from "@/features/whiteboard/components/model";
import type { WbItem } from "@/features/whiteboard/components/types";
import type { GestureEnv } from "./types";

type Over = Record<string, Partial<WbItem>>;

/** One finger moved to view point `sp`: extends the stroke / cut line, erases, pans, drags or resizes. */
export function gestureMove({ ctx, tools }: GestureEnv, sp: Pt) {
  const { live, pinch, W, setCam, setOver, setDraft } = ctx;
  const L = live.current;
  if (!L || pinch.current) return;
  const p = W(sp);
  if (L.k === "draw") L.pts.push(Math.round(p.x), Math.round(p.y));
  else if (L.k === "erase") tools.erase(p);
  else if (L.k === "cut") L.pts.push(Math.round(p.x), Math.round(p.y));
  else if (L.k === "pan") setCam({ ...L.c, x: L.c.x + sp.x - L.s.x, y: L.c.y + sp.y - L.s.y });
  else if (L.k === "move")
    setOver((v: Over) => ({ ...v, [L.id]: { x: L.o.x + p.x - L.s.x, y: L.o.y + p.y - L.s.y } }));
  else if (L.k === "resize") setOver((v: Over) => ({ ...v, [L.id]: resized(L.o, L.handle, p) }));
  L.p = p;
  setDraft({ ...L });
}

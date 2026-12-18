import { SHAPES, handlesOf, type Pt } from "@/features/whiteboard/components/model";
import type { GestureEnv } from "./types";

/** Finger down at view point `sp`: starts drawing, erasing, moving, resizing or panning, or drops a new item. */
export function gestureDown({ ctx, tools }: GestureEnv, sp: Pt) {
  const { W, board, form, tool, live, top, del, selO, map, cam, setSel, setDraft } = ctx;
  const p = W(sp);
  if (!board || form) return;

  /** Runs a create action at board point `at` instead of the view center. */
  const dropAt = (action: () => void, at: Pt) => {
    ctx.dropPoint.current = at;
    action();
    ctx.dropPoint.current = null;
  };

  if (["pen", "marker", "wood"].includes(tool)) live.current = { k: "draw", pts: [p.x, p.y] };
  else if (tool === "text" || tool === "tip" || tool === "code")
    dropAt(tool === "text" ? ctx.addText : tool === "tip" ? ctx.addTip : ctx.addCode, p);
  else if (tool === "pin") dropAt(() => ctx.addPin(ctx.pinMime.current), p);
  else if (tool === "emoji") {
    ctx.emojiAt.current = p;
    ctx.setEmojiPicker(true);
  } else if (tool === "pipette") tools.pipette(p);
  else if (tool === "eraser2") live.current = { k: "cut", pts: [p.x, p.y] };
  else if (tool === "eraser") {
    live.current = { k: "erase" };
    const o = top(p);
    if (o) del(o, false);
    tools.erase(p);
  } else if (SHAPES.includes(tool)) live.current = { k: "shape", s: p, from: top(p, true)?._id };
  else {
    const o = top(p),
      handle =
        selO && selO.kind !== "tip"
          ? handlesOf(selO, map).find((h) => Math.hypot(p.x - h.x, p.y - h.y) < 22 / cam.k)
          : null;
    if (handle && selO) live.current = { k: "resize", id: selO._id, o: selO, handle: handle.id };
    else if (o) {
      setSel(o._id);
      live.current = { k: "move", id: o._id, o, s: p };
    } else {
      setSel(null);
      live.current = { k: "pan", s: sp, c: cam };
    }
  }
  if (live.current) setDraft({ ...live.current, p });
}

import { Linking } from "react-native";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { defStyle, isArrow, type Pt } from "@/features/whiteboard/components/model";
import { actionAt } from "@/features/whiteboard/components/utils";
import type { WbItem } from "@/features/whiteboard/components/types";
import type { GestureCtx } from "../useGestures";
import type { GestureEnv } from "./types";

type Over = Record<string, Partial<WbItem>>;

/** Runs one of the buttons on chips and viewers (copy / download / open / edit / delete). */
function runAction(ctx: GestureCtx, o: WbItem, act: string) {
  if (act === "delete") ctx.del(o, false);
  else if (act === "edit") ctx.openEdit(o);
  else if (act === "download") Linking.openURL(o.fileUrl as string);
  else if (act === "open") {
    if (o.kind === "task") {
      if (o.taskBoardPublicId) router.push(`/task/${o.taskBoardPublicId}?item=${o.taskId}` as any);
    } else Linking.openURL(o.url as string);
  } else Clipboard.setStringAsync(o.code ?? "");
}

/** Taps on the copy / download / edit / delete buttons of chips and viewers. */
function actionTap(ctx: GestureCtx, o: WbItem, p: Pt) {
  const act = actionAt(o, p);
  if (!act) return false;
  runAction(ctx, o, act);
  return true;
}

/** Finger up: saves the stroke / shape / move / resize that was in progress, or handles a tap. */
export async function gestureUp({ ctx, tools }: GestureEnv) {
  const { pinch, live, setDraft, board, create, tool, c, top, over, lastTap, openEdit, patchO, push } = ctx;
  if (pinch.current) {
    pinch.current = null;
    return;
  }
  const L = live.current;
  live.current = null;
  setDraft(null);
  if (!L || !board || L.k === "pan") return;
  if (L.k === "draw") {
    if (L.pts.length === 2) L.pts.push(L.pts[0], L.pts[1]);
    await create(true, { tool, color: c.color, width: c.width, points: L.pts });
  } else if (L.k === "cut") {
    await tools.cut(L.pts.length === 2 ? [...L.pts, ...L.pts] : L.pts, c.width / 2);
  } else if (L.k === "shape") {
    const p = L.p ?? L.s,
      ar = isArrow(tool);
    let w = p.x - L.s.x,
      h = p.y - L.s.y;
    if (ar && Math.hypot(w, h) < 10) return;
    if (!ar && Math.abs(w) < 8 && Math.abs(h) < 8) {
      w = 120;
      h = 80;
    }
    const to = ar ? top(p, true)?._id : undefined;
    const data: Record<string, unknown> = {
      kind: tool,
      x: ar ? L.s.x : Math.min(L.s.x, L.s.x + w),
      y: ar ? L.s.y : Math.min(L.s.y, L.s.y + h),
      w: ar ? w : Math.abs(w),
      h: ar ? h : Math.abs(h),
      style: { ...defStyle, stroke: c.color, sw: c.width, fill: ar ? "none" : "#FFFFFF" },
      ...(ar && L.from ? { fromId: L.from } : {}),
      ...(to && to !== L.from ? { toId: to } : {}),
    };
    const ref = await create(false, data);
    ctx.setSel(ref.id);
    ctx.setTool("select");
    ctx.setCtl(false);
    ctx.setGrp(null);
    ctx.setSheet(null);
  } else if (L.k === "move" || L.k === "resize") {
    const patch = over[L.id];
    if (!patch) {
      if (L.k === "move" && actionTap(ctx, L.o, L.s)) return;
      // a tap on a task link opens that task on its task board
      if (L.k === "move" && L.o.kind === "task") return runAction(ctx, L.o, "open");
      const now = Date.now();
      if (L.k === "move" && lastTap.current.id === L.id && now - lastTap.current.t < 350) openEdit(L.o);
      lastTap.current = { id: L.id, t: now };
      return;
    }
    push({
      ref: { id: L.id },
      op: "upd",
      before: Object.fromEntries(
        Object.keys(patch).map((k) => [k, (L.o as unknown as Record<string, unknown>)[k] ?? 0]),
      ),
      after: patch,
    });
    await patchO({ id: L.id, patch });
    ctx.setOver((v: Over) => {
      const n = { ...v };
      delete n[L.id];
      return n;
    });
  }
}

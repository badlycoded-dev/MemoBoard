import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { useTouchPan } from "@/hooks/usePan";
import { useLatest } from "@/hooks/useLatest";
import type { Pt, Tool } from "@/features/whiteboard/components/model";
import type { Live, ToolConfig, WbItem, WbStroke } from "@/features/whiteboard/components/types";
import type { Camera, Touch } from "@/features/whiteboard/hooks/useCamera";
import type { HistoryEntry } from "@/features/whiteboard/hooks/useHistory";
import type { EditForm } from "@/features/whiteboard/components/EditSheet";
import type { Gone } from "./useGone";
import { useStrokeTools } from "./useStrokeTools";
import { gestureDown } from "./gestures/down";
import { gestureMove } from "./gestures/move";
import { gestureUp } from "./gestures/up";

type Ref<T> = MutableRefObject<T>;
type Set<T> = Dispatch<SetStateAction<T>>;

/** Everything the gesture handlers need from the board screen. */
export type GestureCtx = {
  W: (p: Pt) => Pt;
  addCode: () => void;
  addPin: (mime?: string) => Promise<void>;
  addS: (a: Record<string, unknown>) => Promise<unknown>;
  addText: () => void;
  addTip: () => void;
  board?: { _id: string } | null;
  c: { color: string; width: number };
  cam: Camera;
  cfg: ToolConfig;
  create: (isS: boolean, data: Record<string, unknown>) => Promise<{ id: string }>;
  del: (o: { _id: string }, isS: boolean) => void;
  dropPoint: Ref<Pt | null>;
  emojiAt: Ref<Pt | null>;
  form: EditForm | null;
  gone: Gone;
  lastTap: Ref<{ id: string; t: number }>;
  live: Ref<Live | null>;
  map: Map<string, WbItem>;
  openEdit: (o: WbItem) => void;
  origin: Ref<Pt>;
  over: Record<string, Partial<WbItem>>;
  patchO: (a: { id: string; patch: Record<string, unknown> }) => Promise<unknown>;
  pinMime: Ref<string>;
  pinch: Ref<unknown>;
  pinchFn: (touches: Touch[]) => void;
  push: (entry: HistoryEntry) => void;
  rmS: (a: { id: string }) => Promise<unknown>;
  selO?: WbItem | null;
  setCam: Set<Camera>;
  setCfg: Set<ToolConfig>;
  setCtl: Set<boolean>;
  setDraft: Set<Live | null>;
  setEmojiPicker: Set<boolean>;
  setGrp: Set<any>;
  setOver: Set<Record<string, Partial<WbItem>>>;
  setPend: Set<any[]>;
  setSel: (v: string | null) => void;
  setSheet: Set<null | "size" | "scale" | "color">;
  setTool: Set<Tool>;
  strokes: WbStroke[];
  tool: Tool;
  top: (p: Pt, noArrow?: boolean) => WbItem | undefined;
};

/**
 * Touch gestures of the board: drawing, erasing, moving, resizing, dropping new items.
 * The touch steps live in `gestures/` (down / move / up); this hook wires them to the touch responder
 * and returns the colour and change helpers the screen uses.
 */
export function useGestures(ctx: GestureCtx) {
  const { cfg, tool, setCfg, push, patchO, origin, pinchFn } = ctx;
  const tools = useStrokeTools(ctx);
  const env = useLatest({ ctx, tools });

  const pan = useTouchPan(
    {
      down: (p) => gestureDown(env.current, p),
      move: (p) => gestureMove(env.current, p),
      pinch: (t) => pinchFn(t),
      up: () => void gestureUp(env.current),
    },
    origin,
  );

  // pen / marker / wood each keep their own color; shapes and other tools share one.
  const OWN = ["pen", "marker", "wood"];
  const setColor = (x: string) =>
    setCfg(
      Object.fromEntries(
        Object.entries(cfg).map(([k, v]) => [
          k,
          k === "eraser" || k === "eraser2" || (OWN.includes(tool) ? k !== tool : OWN.includes(k))
            ? v
            : { ...v, color: x },
        ]),
      ) as ToolConfig,
    );

  /** Records a change of item fields so it can be undone. */
  const change = (o: WbItem, patch: Record<string, unknown>) => {
    const before = Object.fromEntries(
      Object.keys(patch).map((k) => [
        k,
        (o as unknown as Record<string, unknown>)[k] ?? (typeof patch[k] === "boolean" ? false : 0),
      ]),
    );
    push({ ref: { id: o._id }, op: "upd", before, after: patch });
    patchO({ id: o._id, patch });
  };

  return { setColor, change, pan };
}

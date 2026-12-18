import type { GestureCtx } from "../useGestures";
import type { useStrokeTools } from "../useStrokeTools";

/** Eraser, cut and pipette actions made by `useStrokeTools`. */
export type StrokeTools = ReturnType<typeof useStrokeTools>;

/** What each gesture step receives: the board screen's state plus the stroke tools. Read at touch time (never while rendering). */
export type GestureEnv = { ctx: GestureCtx; tools: StrokeTools };

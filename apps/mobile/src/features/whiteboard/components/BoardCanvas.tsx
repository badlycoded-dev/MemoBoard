import { Fragment, type ReactNode } from "react";
import { StyleSheet, View, type PanResponderInstance } from "react-native";
import Svg, { Polygon, G, Path, Rect } from "react-native-svg";
import { BLUE } from "@/theme/theme";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { MediaItem, hasOverlay } from "@/features/whiteboard/components/MediaLayer";
import { isArrow, handlesOf } from "@/features/whiteboard/components/model";
import { Shape } from "@/features/whiteboard/components/Shape";
import { pathOf } from "@/features/whiteboard/components/utils";
import type { Live, ToolConfig, WbItem, WbStroke } from "@/features/whiteboard/components/types";
import type { Tool } from "@/features/whiteboard/components/model";
import type { Camera } from "@/features/whiteboard/hooks/useCamera";

type ItemMap = Map<string, WbItem>;

/** Touch surface + background only. Everything visible is drawn by LayerStack and TopOverlay. */
export function BoardCanvas({ pan, wheel }: { pan: PanResponderInstance; wheel: (e: any) => void }) {
  const T = useBoardTheme();
  return (
    <View
      {...pan.panHandlers}
      {...({ onWheel: wheel } as any)}
      collapsable={false}
      style={{ flex: 1, backgroundColor: T.canvas }}
    />
  );
}

const zOf = (x: { _creationTime?: number }) => x._creationTime ?? Infinity; // pending (not yet saved) items sit on top
const svgProps = {
  pointerEvents: "none",
  width: "100%",
  height: "100%",
  style: StyleSheet.absoluteFill,
} as any;

function useStrokeDrawing() {
  const T = useBoardTheme();
  const line = (s: Pick<WbStroke, "tool" | "color" | "width" | "points">, k: string | number) => (
    <Path
      key={k}
      d={pathOf(s.points)}
      stroke={T.vis(s.color)}
      strokeWidth={s.width}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={s.tool === "wood" ? 0.9 : s.tool === "marker" ? 0.4 : 1}
    />
  );
  const grain = (s: Pick<WbStroke, "tool" | "width" | "points">, k: string | number) =>
    s.tool === "wood" ? (
      <Path
        key={k + "g"}
        d={pathOf(s.points)}
        stroke="#FFFFFF"
        strokeOpacity={0.4}
        strokeWidth={Math.max(1, s.width * 0.45)}
        strokeDasharray="1 6"
        fill="none"
        strokeLinecap="round"
      />
    ) : null;
  return { T, line, grain };
}

type Entry = { s?: WbStroke; o?: WbItem; k: string | number; z: number };

/**
 * Every stroke and item is one layer, ordered by creation time (newest on top). Runs of plain
 * drawings share one SVG; a player / web view gets its own layer made of its frame (SVG) plus its
 * real view, so later items correctly cover it and it covers earlier ones.
 */
export function LayerStack({
  strokes,
  objs,
  map,
  cam,
}: {
  strokes: WbStroke[];
  objs: WbItem[];
  map: ItemMap;
  cam: Camera;
}) {
  const { line, grain } = useStrokeDrawing();
  const items = [
    ...strokes.map((s, i): Entry => ({ s, k: s._id ?? i, z: zOf(s) })),
    ...objs.filter((o) => o.kind !== "tip").map((o): Entry => ({ o, k: o._id, z: zOf(o) })),
  ].sort((a, b) => (a.z === b.z ? 0 : a.z < b.z ? -1 : 1));

  const layers: ReactNode[] = [];
  let run: Entry[] = [];
  const flush = () => {
    if (!run.length) return;
    const group = run;
    run = [];
    layers.push(
      <Svg key={"run-" + group[0].k} {...svgProps}>
        <G transform={`translate(${cam.x} ${cam.y}) scale(${cam.k})`}>
          {group.map((it) =>
            it.s ? [line(it.s, it.k), grain(it.s, it.k)] : it.o && <Shape key={it.k} o={it.o} m={map} />,
          )}
        </G>
      </Svg>,
    );
  };
  for (const it of items) {
    if (it.o && hasOverlay(it.o)) {
      flush();
      layers.push(
        <Fragment key={"media-" + it.k}>
          <Svg {...svgProps}>
            <G transform={`translate(${cam.x} ${cam.y}) scale(${cam.k})`}>
              <Shape o={it.o} m={map} />
            </G>
          </Svg>
          <MediaItem o={it.o} cam={cam} />
        </Fragment>,
      );
    } else run.push(it);
  }
  flush();
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {layers}
    </View>
  );
}

/** Always above every layer: hints, live previews, and the selection outline + handles. */
export function TopOverlay({
  tool,
  draft,
  c,
  objs,
  map,
  ghost,
  sb,
  selO,
  cam,
}: {
  tool: Tool;
  draft: Live | null;
  c: ToolConfig[string];
  objs: WbItem[];
  map: ItemMap;
  ghost?: WbItem | null;
  sb?: { x: number; y: number; w: number; h: number } | null;
  selO?: WbItem | null;
  cam: Camera;
}) {
  const { T, line, grain } = useStrokeDrawing();
  const raw = draft && "pts" in draft ? draft.pts : undefined;
  const pts = raw ? (raw.length === 2 ? [...raw, ...raw] : raw) : [];
  return (
    <Svg {...svgProps}>
      <G transform={`translate(${cam.x} ${cam.y}) scale(${cam.k})`}>
        {objs
          .filter((o) => o.kind === "tip")
          .map((o) => (
            <Shape key={o._id} o={o} m={map} />
          ))}
        {draft?.k === "draw" && [
          line({ tool, color: c.color, width: c.width, points: pts }, "live"),
          grain({ tool, width: c.width, points: pts }, "live"),
        ]}
        {draft?.k === "cut" && (
          <Path
            d={pathOf(pts)}
            stroke={T.canvas}
            strokeWidth={c.width}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {ghost && <Shape o={ghost} m={map} />}
        {sb && selO && (
          <>
            {isArrow(selO.kind) || selO.kind === "tip" ? (
              <Rect
                x={sb.x - 4}
                y={sb.y - 4}
                width={sb.w + 8}
                height={sb.h + 8}
                fill="none"
                stroke={BLUE}
                strokeDasharray="5 4"
              />
            ) : (
              <Polygon
                points={["nw", "ne", "se", "sw"]
                  .map((id) => handlesOf(selO, map).find((h) => h.id === id)!)
                  .map((h) => `${h.x},${h.y}`)
                  .join(" ")}
                fill="none"
                stroke={BLUE}
                strokeDasharray="5 4"
              />
            )}
            {selO.kind !== "tip" &&
              handlesOf(selO, map).map((h) => (
                <Rect
                  key={h.id}
                  x={h.x - 6 / cam.k}
                  y={h.y - 6 / cam.k}
                  width={12 / cam.k}
                  height={12 / cam.k}
                  rx={6 / cam.k}
                  fill={h.id === "rot" ? BLUE : "#fff"}
                  stroke={BLUE}
                  strokeWidth={2 / cam.k}
                />
              ))}
          </>
        )}
      </G>
    </Svg>
  );
}

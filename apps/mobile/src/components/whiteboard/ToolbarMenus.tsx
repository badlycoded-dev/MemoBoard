import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { ColorPicker } from "@/components/ColorPicker";
import { Slider } from "@/components/ui/Slider";
import { useBoardTheme } from "./BoardTheme";
import { OBJECT_TOOLS, PIN_TYPES } from "./constants";
import { ColorSwatches } from "./controls";
import type { Tool } from "./model";
import type { Sheet, ToolbarActions } from "./Toolbar";

type Row = { icon: any; name: string; on: () => void; selected?: boolean };

function MenuRow({ icon, name, on, selected }: Row) {
  const T = useBoardTheme();
  return (
    <Pressable
      onPress={on}
      style={[styles.row, selected !== undefined && { backgroundColor: selected ? T.sel : "transparent" }]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={T.text} style={styles.glyph} />
      <Text style={{ color: T.text }}>{name}</Text>
    </Pressable>
  );
}

/** Attach menu: file types, record audio / video, widgets. */
export function PinMenu({
  style,
  actions,
  close,
}: {
  style: StyleProp<ViewStyle>;
  actions: ToolbarActions;
  close: () => void;
}) {
  const then = (run: () => void) => () => {
    run();
    close();
  };
  return (
    <View style={[style, styles.list]}>
      {PIN_TYPES.map(([key, icon, name, mime]) => (
        <MenuRow key={key} icon={icon} name={name} on={then(() => actions.pickPin(mime))} />
      ))}
      <MenuRow icon="microphone" name="Record audio" on={then(actions.recordAudio)} />
      <MenuRow icon="video-outline" name="Record video" on={then(actions.recordVideo)} />
      <MenuRow icon="widgets-outline" name="Widgets" on={then(actions.openWidgets)} />
    </View>
  );
}

/** Shapes and arrows menu; `children` holds the colour / size buttons. */
export function ObjectMenu({
  style,
  tool,
  choose,
  children,
}: {
  style: StyleProp<ViewStyle>;
  tool: Tool;
  choose: (t: Tool) => void;
  children?: ReactNode;
}) {
  return (
    <View style={[style, styles.list]}>
      {OBJECT_TOOLS.map(([key, icon, name]) => (
        <MenuRow key={key} icon={icon} name={name} on={() => choose(key)} selected={tool === key} />
      ))}
      {children}
    </View>
  );
}

/** Colour picker, zoom slider or thickness slider, depending on `sheet`. */
export function SheetPanel({
  style,
  sheet,
  c,
  zoomPct,
  isEraser,
  hasColor,
  actions,
}: {
  style: StyleProp<ViewStyle>;
  sheet: Sheet;
  c: { color: string; width: number };
  zoomPct: number;
  isEraser: boolean;
  hasColor: boolean;
  actions: ToolbarActions;
}) {
  const T = useBoardTheme();
  return (
    <View style={[style, { padding: 12 }]}>
      {sheet === "color" ? (
        <View style={styles.pickerBox}>
          <ColorPicker value={c.color} onChange={actions.setColor} />
        </View>
      ) : sheet === "scale" ? (
        <>
          <View style={styles.scaleHead}>
            <Text style={[styles.label, { color: T.text }]}>Scale {zoomPct}%</Text>
            <Pressable
              onPress={() => actions.setZoom(100)}
              style={[styles.reset, { backgroundColor: T.sel }]}
            >
              <Text style={{ color: T.text, fontWeight: "700" }}>100%</Text>
            </Pressable>
          </View>
          <Slider v={zoomPct} min={20} max={500} on={actions.setZoom} />
        </>
      ) : (
        <>
          <Text style={[styles.label, { color: T.text }]}>
            {isEraser ? "Eraser size" : "Thickness"} {c.width}
          </Text>
          <Slider v={c.width} min={1} max={isEraser ? 80 : 40} on={actions.setWidth} />
          {hasColor && <ColorSwatches v={c.color} on={actions.setColor} />}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { width: 190 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8, borderRadius: 16 },
  glyph: { fontSize: 18, width: 24, textAlign: "center" },
  pickerBox: { backgroundColor: "#fff", borderRadius: 16, padding: 8 },
  label: { marginBottom: 4 },
  scaleHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  reset: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14 },
});

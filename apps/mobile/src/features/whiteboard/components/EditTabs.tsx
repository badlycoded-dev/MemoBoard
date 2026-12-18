import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { BLUE } from "@/theme/theme";
import { ColorSwatches, Stepper } from "./controls";
import { SymbolRow } from "./EmojiPicker";
import { isArrow } from "./model";
import { styles } from "./editSheetStyles";
import type { EditForm } from "./EditSheet";
import type { ItemStyle } from "./types";

type Set = (patch: Partial<EditForm>) => void;
type SetStyle = (patch: Partial<ItemStyle>) => void;

/** Text, text size, bold and text colour. */
export function TextTab({ form, set, setStyle }: { form: EditForm; set: Set; setStyle: SetStyle }) {
  return (
    <>
      <TextInput
        multiline
        placeholder="Text  (**bold** *italic* __underline__ ~~strike~~ {#e4572e|color})"
        value={form.text}
        onChangeText={(text) => set({ text })}
        style={styles.input}
      />
      <SymbolRow onPick={(sym) => set({ text: form.text + sym })} />
      <Stepper label="Text size" v={form.s.fs} min={10} max={72} set={(fs) => setStyle({ fs })} />
      <Pressable onPress={() => setStyle({ bold: !form.s.bold })} style={styles.row}>
        <MaterialCommunityIcons
          name={form.s.bold ? "checkbox-marked" : "checkbox-blank-outline"}
          size={20}
          color={BLUE}
        />
        <Text style={styles.label}>Bold text</Text>
      </Pressable>
      <Text style={styles.label}>Text color</Text>
      <ColorSwatches v={form.s.tc} on={(tc) => setStyle({ tc })} />
    </>
  );
}

/** Border, radius, line dash and colours. */
export function StyleTab({ form, setStyle }: { form: EditForm; setStyle: SetStyle }) {
  const kind = form.o.kind;
  const line = isArrow(kind);
  const hasRadius = ["rect", "round", "pin", "code", "image"].includes(kind);
  return (
    <>
      <Stepper label="Border" v={form.s.sw} min={0} max={24} set={(sw) => setStyle({ sw })} />
      {hasRadius && (
        <Stepper
          label="Radius"
          v={form.s.r ?? (kind === "round" ? 18 : 0)}
          min={0}
          max={80}
          set={(r) => setStyle({ r })}
        />
      )}
      {line && (
        <View style={styles.tabs}>
          {(["solid", "dashed", "dotted"] as const).map((d) => {
            const on = (form.s.dash ?? "solid") === d;
            return (
              <Pressable
                key={d}
                onPress={() => setStyle({ dash: d })}
                style={[styles.tab, on && styles.tabOn]}
              >
                <Text style={[styles.tabText, on && styles.tabTextOn]}>
                  {d[0].toUpperCase() + d.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Text style={styles.label}>{line ? "Line color" : "Border color"}</Text>
      <ColorSwatches v={form.s.stroke} on={(stroke) => setStyle({ stroke })} />
      {!line && (
        <>
          <Text style={styles.label}>Fill color</Text>
          <ColorSwatches v={form.s.fill} on={(fill) => setStyle({ fill })} />
        </>
      )}
    </>
  );
}

/** Link address, show-content switch, code text and file attach. */
export function ContentTab({
  form,
  set,
  file,
  canShow,
  showCode,
  onAttach,
  onLoadText,
}: {
  form: EditForm;
  set: Set;
  file?: { name: string };
  canShow: boolean;
  showCode: boolean;
  onAttach: () => void;
  onLoadText: () => void;
}) {
  const kind = form.o.kind;
  return (
    <>
      {kind === "link" && (
        <>
          <Text style={styles.label}>Link</Text>
          <TextInput
            value={form.url ?? ""}
            onChangeText={(url) => set({ url })}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.input}
          />
        </>
      )}
      {canShow && (
        <View style={styles.switchRow}>
          <Text style={styles.label}>Show content</Text>
          <Switch value={form.show} onValueChange={(show) => set({ show })} trackColor={{ true: BLUE }} />
        </View>
      )}
      {showCode && (
        <>
          <Text style={styles.label}>Code / text snippet</Text>
          <TextInput
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            value={form.code}
            onChangeText={(code) => set({ code })}
            style={[styles.input, styles.mono]}
          />
        </>
      )}
      {kind === "code" && (
        <Pressable onPress={onLoadText} style={styles.row}>
          <MaterialCommunityIcons name="file-document-outline" size={20} color={BLUE} />
          <Text style={styles.link}>Load text file…</Text>
        </Pressable>
      )}
      {kind !== "link" && (
        <Pressable onPress={onAttach} style={styles.row}>
          <MaterialCommunityIcons name="paperclip" size={20} color={BLUE} />
          <Text style={styles.link}>{file ? `Replace file (${file.name})` : "Attach file"}</Text>
        </Pressable>
      )}
    </>
  );
}

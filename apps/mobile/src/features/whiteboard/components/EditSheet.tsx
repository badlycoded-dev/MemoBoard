import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { ContentTab, StyleTab, TextTab } from "./EditTabs";
import { styles } from "./editSheetStyles";
import type { ItemStyle, WbItem } from "./types";
import { isImg, isPdf, isTextFile, isVideo } from "./utils";

export type EditForm = {
  id: string;
  o: WbItem;
  text: string;
  code: string;
  s: ItemStyle;
  show: boolean;
  url?: string;
};
type Tab = "text" | "style" | "content";

type Props = {
  form: EditForm | null;
  setForm: (form: EditForm | null) => void;
  file?: { name: string };
  onSave: () => void;
  onDelete: () => void;
  onAttach: () => void;
  onLoadText: () => void;
};

/** Bottom sheet that edits one board item: text, style and content live on separate tabs. */
export function EditSheet({ form, setForm, file, onSave, onDelete, onAttach, onLoadText }: Props) {
  const [tab, setTab] = useState<Tab>("text");
  if (!form) return null;

  const kind: string = form.o.kind;
  const canShow =
    kind === "link" ||
    (kind === "pin" &&
      !!file &&
      (isImg(file.name) || isTextFile(file.name) || isVideo(file.name) || isPdf(file.name)));
  const isPinLike = kind === "pin" || kind === "image" || kind === "link";
  const tabs: [Tab, string][] = isPinLike
    ? [["content", "Content"]]
    : [
        ["text", "Text"],
        ["style", "Style"],
        ...(kind === "code" ? ([["content", "Content"]] as [Tab, string][]) : []),
      ];
  const active = tabs.some(([key]) => key === tab) ? tab : tabs[0][0];
  const showCode = kind === "code" || (kind === "pin" && !!file && isTextFile(file.name));
  const set = (patch: Partial<EditForm>) => setForm({ ...form, ...patch });
  const setStyle = (patch: Partial<ItemStyle>) => set({ s: { ...form.s, ...patch } });

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => setForm(null)}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.tabs}>
            {tabs.map(([key, label]) => (
              <Pressable
                key={key}
                onPress={() => setTab(key)}
                style={[styles.tab, active === key && styles.tabOn]}
              >
                <Text style={[styles.tabText, active === key && styles.tabTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>

          <ScrollView style={styles.body}>
            {active === "text" && <TextTab form={form} set={set} setStyle={setStyle} />}

            {active === "style" && <StyleTab form={form} setStyle={setStyle} />}

            {active === "content" && (
              <ContentTab
                form={form}
                set={set}
                file={file}
                canShow={canShow}
                showCode={showCode}
                onAttach={onAttach}
                onLoadText={onLoadText}
              />
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={onDelete} style={styles.row}>
              <MaterialCommunityIcons name="trash-can-outline" size={20} color="#D92D20" />
              <Text style={styles.delete}>Delete</Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => setForm(null)} style={styles.ghost}>
              <Text style={styles.label}>Cancel</Text>
            </Pressable>
            <Pressable onPress={onSave} style={styles.primary}>
              <Text style={styles.primaryText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

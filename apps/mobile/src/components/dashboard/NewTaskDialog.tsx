import { useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";
import { colors } from "@/theme/colors";
import { Chip } from "./parts";

/** Column names for a Multi-list board with 3, 4 or 5 columns. */
export const COLUMN_NAMES: Record<number, string[]> = {
  3: ["Ideas", "Open", "Done"],
  4: ["Ideas", "Open", "In progress", "Done"],
  5: ["Ideas", "Open", "In progress", "Review", "Done"],
};

/** Dialog that asks for the name and mode of a new task board. */
export function NewTaskDialog({
  visible,
  onClose,
  onCreate,
}: {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string, mode: "progress" | "multi", columns?: string[]) => void;
}) {
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"progress" | "multi">("progress");
  const [count, setCount] = useState(4);
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "#0009",
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <Pressable
          style={{
            width: "100%",
            maxWidth: 420,
            backgroundColor: colors.panel,
            borderRadius: 16,
            padding: 20,
            gap: 14,
          }}
        >
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: "800" }}>New task board</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Board name"
            placeholderTextColor={colors.muted}
            style={{
              color: colors.text,
              borderWidth: 1,
              borderColor: colors.line,
              borderRadius: 10,
              padding: 10,
            }}
          />
          <Text style={{ color: colors.muted }}>Mode</Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Chip label="Progress" on={mode === "progress"} press={() => setMode("progress")} />
            <Chip label="Multi-list" on={mode === "multi"} press={() => setMode("multi")} />
          </View>
          <Text style={{ color: colors.muted }}>
            {mode === "progress"
              ? "To do / Doing / Done. Claiming and finishing move tasks along; everything is logged."
              : "Free columns you can add, rename, reorder and delete. Create, claim and finish tasks."}
          </Text>
          {mode === "multi" && (
            <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
              <Text style={{ color: colors.muted }}>Columns</Text>
              {[3, 4, 5].map((n) => (
                <Chip key={n} label={String(n)} on={count === n} press={() => setCount(n)} />
              ))}
            </View>
          )}
          <Pressable
            onPress={() => {
              onCreate(name.trim(), mode, mode === "multi" ? COLUMN_NAMES[count] : undefined);
              setName("");
            }}
            style={{ backgroundColor: colors.accent, padding: 12, borderRadius: 10, alignItems: "center" }}
          >
            <Text style={{ color: colors.onAccent, fontWeight: "800" }}>Create</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

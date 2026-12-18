import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, Text, TextInput, View } from "react-native";
import { lockedByOther, lockerOf } from "@/features/collab/components/LockOverlay";
import { TaskCard } from "@/features/tasks/components/TaskCard";
import type { TaskItem } from "@/features/tasks/hooks/useTaskBoard";
import type { TaskTheme } from "@/theme/taskThemes";

type Props = {
  /** Column id, or "trash" for the trash bin. */
  id: string;
  name: string;
  color?: string;
  list: TaskItem[];
  th: TaskTheme;
  ro: boolean;
  meId?: string;
  presence: any[];
  menu?: () => void;
  /** Show the "+ Add task" box. */
  add?: boolean;
  /** This column is the trash bin. */
  trash?: boolean;
  onOpen: (itemId: string) => void;
  onItemMenu: (it: TaskItem) => void;
  /** Id of the column whose add box is open, and its text. */
  adding: string | null;
  setAdding: (id: string | null) => void;
  draft: string;
  setDraft: (v: string) => void;
  onSubmit: (columnId: string) => void;
};

/** One column of the task board: header, its task cards and the quick-add box. */
export function ColumnBox(props: Props) {
  const { id, name, color, list, th, ro, meId, presence, menu, add, trash } = props;
  const { onOpen, onItemMenu, adding, setAdding, draft, setDraft, onSubmit } = props;
  return (
    <View
      style={{
        width: 300,
        backgroundColor: th.col,
        borderRadius: th.colRadius,
        borderWidth: 1,
        borderColor: th.colBorder,
        padding: 10,
        gap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {trash ? (
          <MaterialCommunityIcons name="trash-can-outline" size={18} color={th.colText} />
        ) : (
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color || th.accent }} />
        )}
        <Text numberOfLines={1} style={{ color: th.colText, fontWeight: "800", fontSize: 16, flex: 1 }}>
          {name}
        </Text>
        <Text style={{ color: th.colText, opacity: 0.7 }}>{list.length}</Text>
        {menu && (
          <Pressable onPress={menu} hitSlop={8}>
            <MaterialCommunityIcons name="dots-horizontal" size={20} color={th.colText} />
          </Pressable>
        )}
      </View>
      {list.length === 0 && (
        <Text style={{ color: th.colText, opacity: 0.5, textAlign: "center", paddingVertical: 8 }}>
          {trash ? "Trash is empty" : "No tasks"}
        </Text>
      )}
      {list.map((it) => (
        <TaskCard
          key={it._id}
          it={it}
          th={th}
          onOpen={() => onOpen(it._id)}
          onMenu={() => !ro && onItemMenu(it)}
          locker={lockedByOther(it, meId) ? lockerOf(it, presence) : null}
        />
      ))}
      {add &&
        (adding === id ? (
          <TextInput
            autoFocus
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => onSubmit(id)}
            onBlur={() => {
              if (!draft.trim()) setAdding(null);
            }}
            placeholder="Task title, Enter to add"
            placeholderTextColor={th.muted}
            style={{ backgroundColor: th.card, color: th.cardText, borderRadius: th.radius, padding: 10 }}
          />
        ) : (
          <Pressable
            onPress={() => {
              setAdding(id);
              setDraft("");
            }}
            style={{
              padding: 8,
              borderRadius: th.radius,
              borderWidth: 1,
              borderStyle: "dashed",
              borderColor: th.colText,
              opacity: 0.8,
            }}
          >
            <Text style={{ color: th.colText, textAlign: "center", fontWeight: "700" }}>+ Add task</Text>
          </Pressable>
        ))}
    </View>
  );
}

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { api } from "@/services/api";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** The task board this whiteboard belongs to. */
  taskBoardId?: string;
  onPick: (task: { _id: string; title: string }) => void;
};

/** Lists the tasks of the attached task board so one of them can be linked on the whiteboard. */
export function TaskPicker({ visible, onClose, taskBoardId, onPick }: Props) {
  const items: any[] | undefined = useQuery(
    api.kanban.itemList,
    visible && taskBoardId ? { boardId: taskBoardId as any } : "skip",
  );
  const tasks = (items ?? []).filter((t) => t.status !== "trashed");
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "#0008",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Pressable
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            padding: 18,
            width: "100%",
            maxWidth: 380,
            maxHeight: "80%",
            gap: 10,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: "#12275C" }}>Link a task</Text>
          {items === undefined && <Text style={{ color: "#667085" }}>Loading…</Text>}
          {items && tasks.length === 0 && (
            <Text style={{ color: "#667085" }}>The task board has no tasks yet.</Text>
          )}
          <ScrollView>
            {tasks.map((t) => (
              <Pressable
                key={t._id}
                onPress={() => {
                  onClose();
                  onPick(t);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: "#EAECF0",
                }}
              >
                <MaterialCommunityIcons
                  name={t.status === "done" ? "check-circle" : "checkbox-blank-circle-outline"}
                  size={20}
                  color={t.status === "done" ? "#2DA44E" : "#667085"}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#12275C", fontWeight: "600" }} numberOfLines={2}>
                    {t.title}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

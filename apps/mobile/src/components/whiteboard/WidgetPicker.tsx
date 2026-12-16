import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Modal, Pressable, Text, View } from "react-native";
import { WIDGETS, WidgetDef } from "./widgets/registry";

/** Small dialog that lists the available widgets; the picked one is placed on the board. */
export function WidgetPicker({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (w: WidgetDef) => void;
}) {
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
            padding: 16,
            width: "100%",
            maxWidth: 360,
            gap: 8,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: "#12275C", marginBottom: 4 }}>
            Add a widget
          </Text>
          {WIDGETS.map((w) => (
            <Pressable
              key={w.kind}
              onPress={() => onPick(w)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: "#D0D5DD",
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: "#DCE4FF",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialCommunityIcons name={w.icon} size={22} color="#2848E0" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#12275C" }}>{w.label}</Text>
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

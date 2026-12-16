import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import type { BoardType } from "@/services/routes";
import { TYPE_META } from "./meta";

/** Three big "create" tiles, one per board kind. */
export function CreateTiles({ onCreate }: { onCreate: (t: BoardType) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 10, marginBottom: 22 }}>
      {(Object.keys(TYPE_META) as BoardType[]).map((t) => {
        const m = TYPE_META[t];
        return (
          <Pressable
            key={t}
            onPress={() => onCreate(t)}
            style={{
              flex: 1,
              backgroundColor: colors.panel,
              borderRadius: 16,
              padding: 12,
              gap: 8,
              borderWidth: 1,
              borderColor: colors.line,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  backgroundColor: m.color,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialCommunityIcons name={m.icon} size={21} color={colors.onAccent} />
              </View>
              <MaterialCommunityIcons name="plus" size={20} color={colors.muted} />
            </View>
            <Text style={{ color: colors.text, fontWeight: "800" }}>{m.label}</Text>
            <Text style={{ color: colors.muted, fontSize: 11 }} numberOfLines={2}>
              {m.hint}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

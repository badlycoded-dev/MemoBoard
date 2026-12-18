import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { ACCESS, TYPE_META, typeOf } from "./meta";
import { Tag } from "./parts";

/** One board on the dashboard: coloured type badge, name, access/role tags and a menu button. */
export function BoardCard({ b, onOpen, onMenu }: { b: any; onOpen: () => void; onMenu: () => void }) {
  const meta = TYPE_META[typeOf(b)];
  const mine = b.role === "owner";
  const [aLabel, aIcon] = ACCESS[b.access] ?? ACCESS[2];
  return (
    <Pressable
      onPress={onOpen}
      style={{
        flex: 1,
        backgroundColor: colors.panel,
        borderRadius: 16,
        padding: 14,
        gap: 12,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: meta.color,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialCommunityIcons name={meta.icon} size={24} color={colors.onAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: 17, fontWeight: "800" }}>
            {b.name}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {meta.label} · {new Date(b.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onMenu();
          }}
          hitSlop={10}
        >
          <MaterialCommunityIcons name="dots-vertical" size={24} color={colors.text} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        {mine ? (
          <Tag icon={aIcon} text={aLabel} color={b.access >= 3 ? "#86EFAC" : colors.muted} />
        ) : (
          <>
            <Tag icon="account-multiple-outline" text={`Shared · ${b.role}`} color="#7DD3FC" />
            <Text style={{ color: colors.muted, fontSize: 12 }}>by {b.ownerName}</Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

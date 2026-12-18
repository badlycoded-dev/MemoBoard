import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { TYPE_META } from "@/features/dashboard/components/meta";
import { Chip } from "@/features/dashboard/components/parts";
import type { BoardType } from "@/services/routes";
import { colors } from "@/theme/colors";

export type Scope = "all" | "mine" | "shared";
const SCOPES: [Scope, string][] = [
  ["all", "All"],
  ["mine", "Mine"],
  ["shared", "Shared with me"],
];

type Props = {
  q: string;
  setQ: (v: string) => void;
  scope: Scope;
  setScope: (v: Scope) => void;
  type: "all" | BoardType;
  setType: (v: "all" | BoardType) => void;
  counts: Record<Scope, number>;
};

/** Search box and the scope / type filter chips above the board grid. */
export function BoardFilters({ q, setQ, scope, setScope, type, setType, counts }: Props) {
  return (
    <>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.panel,
          borderRadius: 14,
          paddingHorizontal: 12,
          marginBottom: 14,
        }}
      >
        <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search boards"
          placeholderTextColor={colors.muted}
          style={{ flex: 1, color: colors.text, paddingVertical: 11 }}
        />
        {!!q && (
          <Pressable onPress={() => setQ("")} hitSlop={8}>
            <MaterialCommunityIcons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, marginBottom: 18 }}
      >
        {SCOPES.map(([k, label]) => (
          <Chip key={k} label={label} on={scope === k} press={() => setScope(k)} count={counts[k]} />
        ))}
        <View style={{ width: 1, backgroundColor: colors.line, marginHorizontal: 4 }} />
        <Chip label="Any type" on={type === "all"} press={() => setType("all")} />
        {(Object.keys(TYPE_META) as BoardType[]).map((t) => (
          <Chip
            key={t}
            label={TYPE_META[t].plural}
            icon={TYPE_META[t].icon}
            on={type === t}
            press={() => setType(t)}
          />
        ))}
      </ScrollView>
    </>
  );
}

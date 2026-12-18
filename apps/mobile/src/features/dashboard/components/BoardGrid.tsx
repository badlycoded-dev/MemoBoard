import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { BoardCard } from "@/features/dashboard/components/BoardCard";
import { colors } from "@/theme/colors";

/** Splits a list into rows of `n` so cards form a grid (1 column on phones, 2–3 on wide screens). */
const rowsOf = <T,>(list: T[], n: number) =>
  Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

type Props = {
  /** `undefined` while loading. */
  boards: any[] | undefined;
  shown: any[];
  /** How many boards the person has before filtering (decides the empty-state text). */
  total: number;
  columns: number;
  onOpen: (b: any) => void;
  onMenu: (b: any) => void;
};

/** The boards that match the filters, in rows of `columns` cards, with loading and empty states. */
export function BoardGrid({ boards, shown, total, columns, onOpen, onMenu }: Props) {
  return (
    <>
      {boards === undefined && <Text style={{ color: colors.muted }}>Loading…</Text>}
      {boards && shown.length === 0 && (
        <View style={{ alignItems: "center", paddingVertical: 36, gap: 8 }}>
          <MaterialCommunityIcons name="folder-open-outline" size={40} color={colors.muted} />
          <Text style={{ color: colors.muted, textAlign: "center" }}>
            {total === 0
              ? "No boards yet. Create one above, or join with an invite."
              : "No boards match these filters."}
          </Text>
        </View>
      )}
      {rowsOf(shown, columns).map((row, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
          {row.map((b) => (
            <BoardCard key={b._id} b={b} onOpen={() => onOpen(b)} onMenu={() => onMenu(b)} />
          ))}
          {row.length < columns &&
            Array.from({ length: columns - row.length }, (_, k) => (
              <View key={`pad${k}`} style={{ flex: 1 }} />
            ))}
        </View>
      ))}
    </>
  );
}

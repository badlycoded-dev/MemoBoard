import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { mdPalette } from "@/features/tasks/components/Markdown";

type Page = { _id: string; title: string };
type Pal = ReturnType<typeof mdPalette>;

type Props = {
  pages: Page[];
  currentId?: string;
  onSelect: (id: string) => void;
  canEdit: boolean;
  onAdd: () => void;
  onRename: () => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
  pal: Pal;
  accent: string;
};

/** The tabs of a notebook's pages, with add / rename / move / delete buttons for editors. */
export function PageTabs({
  pages,
  currentId,
  onSelect,
  canEdit,
  onAdd,
  onRename,
  onMove,
  onRemove,
  pal,
  accent,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const index = pages.findIndex((p) => p._id === currentId);
  const tool = (icon: any, on: () => void, off = false, color = pal.muted) => (
    <Pressable key={icon} onPress={on} disabled={off} hitSlop={8} style={{ opacity: off ? 0.3 : 1 }}>
      <MaterialCommunityIcons name={icon} size={20} color={color} />
    </Pressable>
  );
  return (
    <View style={{ gap: 6, paddingHorizontal: 16, paddingBottom: 6 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, alignItems: "center" }}
      >
        {pages.map((p, i) => {
          const on = p._id === currentId;
          return (
            <Pressable
              key={p._id}
              onPress={() => {
                setConfirming(false);
                onSelect(p._id);
              }}
              style={{
                paddingVertical: 7,
                paddingHorizontal: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: on ? accent : pal.border,
                backgroundColor: on ? accent : pal.surface,
              }}
            >
              <Text
                style={{ color: on ? "#fff" : pal.muted, fontWeight: "700", maxWidth: 160 }}
                numberOfLines={1}
              >
                {`${i + 1}. ${p.title}`}
              </Text>
            </Pressable>
          );
        })}
        {canEdit && (
          <Pressable onPress={onAdd} hitSlop={6}>
            <MaterialCommunityIcons name="plus-circle-outline" size={26} color={accent} />
          </Pressable>
        )}
      </ScrollView>
      {canEdit && index >= 0 && (
        <View style={{ flexDirection: "row", gap: 18, alignItems: "center" }}>
          {tool("rename-box-outline", onRename)}
          {tool("arrow-left-bold-outline", () => onMove(-1), index === 0)}
          {tool("arrow-right-bold-outline", () => onMove(1), index === pages.length - 1)}
          {confirming ? (
            <>
              <Text style={{ color: "#D92D20", fontWeight: "700" }}>Delete this page?</Text>
              {tool(
                "check",
                () => {
                  setConfirming(false);
                  onRemove();
                },
                false,
                "#D92D20",
              )}
              {tool("close", () => setConfirming(false))}
            </>
          ) : (
            tool("trash-can-outline", () => setConfirming(true), pages.length <= 1)
          )}
        </View>
      )}
    </View>
  );
}

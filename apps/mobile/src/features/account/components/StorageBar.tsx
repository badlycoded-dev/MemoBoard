import { Text, View } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@/services/api";
import { formatBytes } from "@/services/format";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";

/** How much of the person's file storage is used (uploads on whiteboards, tasks, notes and the avatar). */
export function StorageBar() {
  const T = useBoardTheme();
  const u = useQuery(api.files.usage);
  if (!u) return null;
  const pct = Math.min(1, u.used / u.max);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: T.border, overflow: "hidden" }}>
        <View
          style={{ width: `${pct * 100}%`, height: 8, backgroundColor: pct > 0.9 ? "#D92D20" : "#2E6BE6" }}
        />
      </View>
      <Text style={{ color: T.text }}>
        {formatBytes(u.used)} of {formatBytes(u.max)} used
      </Text>
      <Text style={{ color: "#98A2B3", fontSize: 12 }}>
        Files uploaded before this counter existed are not included.
      </Text>
    </View>
  );
}

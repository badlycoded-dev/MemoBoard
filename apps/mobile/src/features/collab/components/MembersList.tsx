import { Pressable, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/services/api";
import { Heading } from "@/features/settings/components/shared";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { pill } from "./Pill";

/** Everyone on the board, with role buttons and Remove / Leave. */
export function MembersList({ board, me, owner }: { board: any; me: any; owner: boolean }) {
  const T = useBoardTheme();
  const members: any[] = useQuery(api.members.list, { boardId: board._id }) ?? [];
  const setRole = useMutation(api.members.setRole),
    kick = useMutation(api.members.remove);
  return (
    <>
      <Heading text="People" />
      <View style={{ gap: 8 }}>
        {members.map((m) => (
          <View
            key={m.userId}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              backgroundColor: T.card,
              borderColor: T.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 12,
            }}
          >
            <Text style={{ color: T.text, fontWeight: "700", flex: 1 }} numberOfLines={1}>
              {m.name}
              {m.userId === me?._id ? " (you)" : ""}
            </Text>
            {m.role === "owner" || !owner ? (
              <Text style={{ color: T.text, opacity: 0.7 }}>{m.role}</Text>
            ) : (
              <>
                {pill("Editor", m.role === "editor", () =>
                  setRole({ boardId: board._id, userId: m.userId, role: "editor" }),
                )}
                {pill("Viewer", m.role === "viewer", () =>
                  setRole({ boardId: board._id, userId: m.userId, role: "viewer" }),
                )}
              </>
            )}
            {((owner && m.role !== "owner") || (!owner && m.userId === me?._id)) && (
              <Pressable onPress={() => kick({ boardId: board._id, userId: m.userId })}>
                <Text style={{ color: "#DC2626", fontWeight: "800" }}>{owner ? "Remove" : "Leave"}</Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>
    </>
  );
}

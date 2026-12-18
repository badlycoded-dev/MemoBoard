import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/services/api";
import { boardPath } from "@/services/routes";
import { Heading, SettingsScreen } from "@/features/settings/components/shared";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { InviteByEmail } from "./components/InviteByEmail";
import { InviteLinks } from "./components/InviteLinks";
import { MembersList } from "./components/MembersList";
import { pill } from "./components/Pill";

function Body() {
  const T = useBoardTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const board: any = useQuery(api.boards.byPublicId, { publicId: id });
  const me: any = useQuery(api.users.me);
  const owner = board?.role === "owner";
  const setAccess = useMutation(api.boards.setAccess);
  // The role chosen here is used by both "Invite a person" and "Invite link".
  const [role, setRole] = useState<"editor" | "viewer">("editor");
  if (!board) return <Text style={{ color: T.text }}>Board not found.</Text>;

  return (
    <>
      <Text style={{ color: T.text, fontSize: 20, fontWeight: "800" }}>{board.name}</Text>
      <Text style={{ color: T.text, opacity: 0.6 }}>Your role: {board.role}</Text>

      <MembersList board={board} me={me} owner={owner} />

      {owner && (
        <>
          <Heading text="Who can open this board" />
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {(
              [
                [2, "Members only"],
                [3, "Anyone with the link"],
                [4, "Public"],
              ] as const
            ).map(([a, l]) =>
              pill(l, board.access === a, () => setAccess({ id: board._id, access: a }).catch(() => {})),
            )}
          </View>
          <Text style={{ color: T.text, opacity: 0.6, marginTop: 8 }}>
            {board.access === 2
              ? "Only people you invite can open it."
              : "Signed-in people with the link can view it (read-only). Invite them to let them edit."}
          </Text>
          {board.access >= 3 && (
            <Pressable
              onPress={() =>
                Clipboard.setStringAsync(Linking.createURL(boardPath(board.type, board.publicId)))
              }
              style={{
                marginTop: 10,
                padding: 12,
                borderRadius: 12,
                alignItems: "center",
                borderWidth: 1,
                borderColor: T.border,
              }}
            >
              <Text style={{ color: T.text, fontWeight: "700" }}>Copy view-only link</Text>
            </Pressable>
          )}

          <InviteByEmail board={board} role={role} setRole={setRole} />
          <InviteLinks board={board} role={role} setRole={setRole} />
        </>
      )}
    </>
  );
}
export default function Share() {
  return (
    <SettingsScreen title="Sharing">
      <Body />
    </SettingsScreen>
  );
}

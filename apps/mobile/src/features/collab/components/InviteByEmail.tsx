import { Pressable, Text, TextInput, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/services/api";
import { Heading } from "@/features/settings/components/shared";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { useSettings } from "@/services/settings";
import { pill } from "./Pill";
import { useState } from "react";

/** Finds a person by exact email and invites them with the chosen role; lists invitations still waiting. */
export function InviteByEmail({
  board,
  role,
  setRole,
}: {
  board: any;
  role: "editor" | "viewer";
  setRole: (r: "editor" | "viewer") => void;
}) {
  const T = useBoardTheme();
  const st = useSettings();
  const [email, setEmail] = useState("");
  const [searched, setSearched] = useState("");
  const [inviteErr, setInviteErr] = useState("");
  const found: any = useQuery(
    api.members.findUser,
    searched ? { boardId: board._id, email: searched } : "skip",
  );
  const pending: any[] = useQuery(api.members.boardInvites, { boardId: board._id }) ?? [];
  const inviteUser = useMutation(api.members.inviteUser),
    cancelInvite = useMutation(api.members.cancelInvite);
  return (
    <>
      <Heading text="Invite a person" />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setSearched("");
            setInviteErr("");
          }}
          placeholder="Their email"
          placeholderTextColor="#98A2B3"
          autoCapitalize="none"
          keyboardType="email-address"
          style={{
            flex: 1,
            color: T.text,
            backgroundColor: T.card,
            borderColor: T.border,
            borderWidth: 1,
            borderRadius: 10,
            padding: 10,
          }}
        />
        <Pressable
          onPress={() => setSearched(email.trim().toLowerCase())}
          style={{
            paddingHorizontal: 16,
            borderRadius: 10,
            justifyContent: "center",
            backgroundColor: st.accent,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "800" }}>Find</Text>
        </Pressable>
      </View>
      {!!searched && found === null && (
        <Text style={{ color: T.text, opacity: 0.7, marginTop: 8 }}>
          No user with that email (or they are already on this board).
        </Text>
      )}
      {found && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
          <Text style={{ color: T.text, fontWeight: "700", flex: 1 }} numberOfLines={1}>
            {found.name}
          </Text>
          {pill("Editor", role === "editor", () => setRole("editor"))}
          {pill("Viewer", role === "viewer", () => setRole("viewer"))}
          <Pressable
            onPress={async () => {
              try {
                await inviteUser({ boardId: board._id, userId: found.userId, role });
                setEmail("");
                setSearched("");
              } catch (e: any) {
                setInviteErr(
                  String(e?.message ?? e)
                    .replace(/^.*Error:\s*/, "")
                    .split("\n")[0],
                );
              }
            }}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 14,
              backgroundColor: st.accent,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "800" }}>Invite</Text>
          </Pressable>
        </View>
      )}
      {!!inviteErr && <Text style={{ color: "#F04438", marginTop: 6 }}>{inviteErr}</Text>}
      {pending.map((i) => (
        <View key={i._id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
          <Text style={{ color: T.text, flex: 1 }}>
            {i.name} · invited as {i.role} (pending)
          </Text>
          <Pressable onPress={() => cancelInvite({ id: i._id })}>
            <Text style={{ color: "#DC2626", fontWeight: "800" }}>Cancel</Text>
          </Pressable>
        </View>
      ))}
    </>
  );
}

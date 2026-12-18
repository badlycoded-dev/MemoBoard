import { Pressable, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/services/api";
import { Heading } from "@/features/settings/components/shared";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { useSettings } from "@/services/settings";
import { pill } from "./Pill";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { useState } from "react";

const EXPIRY: [string, number | undefined][] = [
  ["1 day", 24],
  ["7 days", 168],
  ["Never", undefined],
];

/** Creates invite links (role + expiry) and lists the active ones with a Revoke button. */
export function InviteLinks({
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
  const [hours, setHours] = useState<number | undefined>(168);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const invites: any[] = useQuery(api.members.invites, { boardId: board._id }) ?? [];
  const create = useMutation(api.members.createInvite),
    revoke = useMutation(api.members.revokeInvite);
  const make = async () => {
    const token = await create({ boardId: board._id, role, expiresInHours: hours });
    const url = Linking.createURL(`/join/${token}`);
    setLink(url);
    setCopied(false);
    await Clipboard.setStringAsync(url);
    setCopied(true);
  };
  return (
    <>
      <Heading text="Invite link" />
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {pill("Editor", role === "editor", () => setRole("editor"))}
        {pill("Viewer", role === "viewer", () => setRole("viewer"))}
      </View>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        {EXPIRY.map(([l, h]) => pill(`Expires: ${l}`, hours === h, () => setHours(h)))}
      </View>
      <Pressable
        onPress={make}
        style={{
          marginTop: 12,
          padding: 14,
          borderRadius: 12,
          alignItems: "center",
          backgroundColor: st.accent,
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "800" }}>Create and copy link</Text>
      </Pressable>
      {link && (
        <Text selectable style={{ color: T.text, marginTop: 10 }}>
          {copied ? "Copied. " : ""}
          {link}
        </Text>
      )}
      {invites.length > 0 && <Heading text="Active links" />}
      {invites.map((i) => (
        <View key={i._id} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10 }}>
          <Text style={{ color: T.text, flex: 1 }}>
            {i.role} · used {i.uses}
            {i.maxUses ? `/${i.maxUses}` : ""} ·{" "}
            {i.expiresAt ? `until ${new Date(i.expiresAt).toLocaleDateString()}` : "no expiry"}
          </Text>
          <Pressable onPress={() => revoke({ id: i._id })}>
            <Text style={{ color: "#DC2626", fontWeight: "800" }}>Revoke</Text>
          </Pressable>
        </View>
      ))}
    </>
  );
}

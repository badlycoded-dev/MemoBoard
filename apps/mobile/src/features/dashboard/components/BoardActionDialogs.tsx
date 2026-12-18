import { Pressable, Text, TextInput, View } from "react-native";
import { ConfirmDialog, Dialog, HoldToDelete } from "@/features/settings/components/shared";
import { colors } from "@/theme/colors";

type Props = {
  ren: any;
  setRen: (v: any) => void;
  name: string;
  setName: (v: string) => void;
  onSaveName: () => void;
  del: any;
  setDel: (v: any) => void;
  onDelete: (id: string) => void;
  leaving: any;
  setLeaving: (v: any) => void;
  onLeave: () => void;
};

/** Dialogs opened from a board's menu: rename, delete (press and hold) and leave. */
export function BoardActionDialogs(p: Props) {
  const { ren, setRen, name, setName, onSaveName, del, setDel, onDelete, leaving, setLeaving, onLeave } = p;
  const outlineBtn = {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
  } as const;
  return (
    <>
      <Dialog visible={!!ren} onClose={() => setRen(null)}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800" }}>Rename board</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          autoFocus
          onSubmitEditing={onSaveName}
          placeholder="Board title"
          placeholderTextColor={colors.muted}
          style={{
            color: colors.text,
            borderColor: colors.line,
            borderWidth: 1,
            borderRadius: 10,
            padding: 10,
          }}
        />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable onPress={() => setRen(null)} style={outlineBtn}>
            <Text style={{ color: colors.text, fontWeight: "700" }}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={onSaveName}
            style={{ ...outlineBtn, backgroundColor: colors.accent, borderColor: colors.accent }}
          >
            <Text style={{ color: colors.onAccent, fontWeight: "800" }}>Save</Text>
          </Pressable>
        </View>
      </Dialog>
      <Dialog visible={!!del} onClose={() => setDel(null)}>
        {del && (
          <>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800" }}>Delete “{del.name}”?</Text>
            <Text style={{ color: colors.muted }}>
              The board and everything on it will be permanently deleted for everyone.
            </Text>
            <HoldToDelete
              key={del._id}
              onDone={() => {
                const id = del._id;
                setDel(null);
                onDelete(id);
              }}
            />
            <Pressable onPress={() => setDel(null)} style={outlineBtn}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>Cancel</Text>
            </Pressable>
          </>
        )}
      </Dialog>
      <ConfirmDialog
        visible={!!leaving}
        title={`Leave “${leaving?.name ?? ""}”?`}
        body="You will lose access unless you are invited again."
        confirm="Leave"
        onConfirm={onLeave}
        onClose={() => setLeaving(null)}
      />
    </>
  );
}

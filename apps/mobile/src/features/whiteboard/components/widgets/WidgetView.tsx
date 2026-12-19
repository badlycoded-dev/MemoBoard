import { useAudioPlayer } from "expo-audio";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { useContext, useEffect, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/services/api";
import { WidgetContext } from "./WidgetContext";
import { safeUrl, stateOf } from "./registry";

const INK = "#12275C";
const BLUE = "#2848E0";
const MUTED = "#667085";

/** Round icon button used by all widgets. */
const Btn = ({ icon, on, off, label }: { icon?: any; on: () => void; off?: boolean; label?: string }) => (
  <Pressable onPress={on} disabled={off} style={[s.btn, off && { opacity: 0.35 }]}>
    {icon ? (
      <MaterialCommunityIcons name={icon} size={22} color="#fff" />
    ) : (
      <Text style={s.btnText}>{label}</Text>
    )}
  </Pressable>
);

/** Text field that keeps a local draft and saves when focus leaves it. */
function Field({ value, onSave, editable, style, placeholder, multiline }: any) {
  const [v, setV] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setV(value);
  }
  return (
    <TextInput
      value={v}
      onChangeText={setV}
      onEndEditing={() => v !== value && onSave(v)}
      editable={editable}
      placeholder={placeholder}
      multiline={multiline}
      placeholderTextColor={MUTED}
      style={style}
    />
  );
}

/** Draws the content of a widget object. Called from the media overlay layer. */
export function WidgetView({ o }: { o: any }) {
  const { canEdit, save, op, canVote } = useContext(WidgetContext);
  const st = stateOf(o);
  const set = (next: any) => canEdit && save(o._id, next);
  const inc = (by: number) => canEdit && op(o._id, { t: "inc", key: "n", by });
  switch (o.text) {
    case "counter":
      return (
        <View style={s.box}>
          <Text style={s.big}>{st.n ?? 0}</Text>
          <View style={s.row}>
            <Btn icon="minus" off={!canEdit} on={() => inc(-1)} />
            <Btn icon="plus" off={!canEdit} on={() => inc(1)} />
            <Btn icon="restart" off={!canEdit} on={() => set({ ...st, n: 0 })} />
          </View>
        </View>
      );
    case "checklist":
      return (
        <Checklist
          st={st}
          set={set}
          canEdit={canEdit}
          check={(index, done) => op(o._id, { t: "check", index, done })}
          rename={(index, text) => op(o._id, { t: "item", index, text })}
        />
      );
    case "timer":
      return <Timer st={st} set={set} canEdit={canEdit} />;
    case "poll":
      return (
        <Poll
          st={st}
          set={set}
          canEdit={canEdit}
          canVote={canVote}
          vote={(option) => op(o._id, { t: "vote", option })}
        />
      );
    case "links":
      return <Links st={st} set={set} canEdit={canEdit} />;
    case "dice":
      return <Dice st={st} set={set} canEdit={canEdit} />;
    case "clock":
      return <Clock st={st} set={set} canEdit={canEdit} />;
    case "note":
      return (
        <View style={[s.box, { alignItems: "stretch", justifyContent: "flex-start" }]}>
          <Field
            value={st.t ?? ""}
            editable={canEdit}
            multiline
            placeholder="Write something…"
            onSave={(t: string) => set({ ...st, t })}
            style={[s.input, { flex: 1, textAlignVertical: "top", fontSize: 16 }]}
          />
        </View>
      );
    default:
      return (
        <View style={s.box}>
          <Text style={{ color: MUTED }}>Unknown widget</Text>
        </View>
      );
  }
}

type P = { st: any; set: (next: any) => void; canEdit: boolean };

function Checklist({
  st,
  set,
  canEdit,
  check,
  rename,
}: P & { check: (index: number, done: boolean) => void; rename: (index: number, text: string) => void }) {
  const items: { t: string; d: boolean }[] = st.items ?? [];
  const done = items.filter((x) => x.d).length;
  return (
    <View style={[s.box, { alignItems: "stretch", justifyContent: "flex-start", gap: 4 }]}>
      <Text style={s.small}>
        {done}/{items.length} done
      </Text>
      {items.map((it, i) => (
        <View key={i} style={s.row}>
          <Pressable disabled={!canEdit} onPress={() => canEdit && check(i, !it.d)}>
            <MaterialCommunityIcons
              name={it.d ? "checkbox-marked" : "checkbox-blank-outline"}
              size={22}
              color={BLUE}
            />
          </Pressable>
          <Field
            value={it.t}
            editable={canEdit}
            onSave={(t: string) => canEdit && rename(i, t)}
            style={[s.input, it.d && { textDecorationLine: "line-through", color: MUTED }]}
          />
          {canEdit && (
            <Pressable onPress={() => set({ ...st, items: items.filter((_, k) => k !== i) })}>
              <MaterialCommunityIcons name="close" size={18} color={MUTED} />
            </Pressable>
          )}
        </View>
      ))}
      {canEdit && items.length < 12 && (
        <Pressable onPress={() => set({ ...st, items: [...items, { t: "", d: false }] })} style={s.row}>
          <MaterialCommunityIcons name="plus" size={20} color={BLUE} />
          <Text style={{ color: BLUE, fontWeight: "700" }}>Add item</Text>
        </Pressable>
      )}
    </View>
  );
}

const SIDES = [4, 6, 8, 10, 12, 20];

/** Rolls for everyone: the result is saved, so all devices see the same number. */
function Dice({ st, set, canEdit }: P) {
  const sides: number = st.sides ?? 6;
  const roll = () => set({ ...st, v: 1 + Math.floor(Math.random() * sides), rolls: (st.rolls ?? 0) + 1 });
  return (
    <View style={s.box}>
      <Pressable disabled={!canEdit} onPress={roll} style={s.die}>
        <Text style={s.big}>{st.v || "?"}</Text>
      </Pressable>
      <View style={s.row}>
        {SIDES.map((n) => (
          <Pressable key={n} disabled={!canEdit} onPress={() => set({ ...st, sides: n, v: 0 })}>
            <Text style={[s.small, n === sides && { color: BLUE, fontSize: 14 }]}>d{n}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.small}>{canEdit ? "Tap the die to roll" : "Only editors can roll"}</Text>
    </View>
  );
}

/** Shows the time of the device it is on. The format (12 / 24 hour) is shared. */
function Clock({ st, set, canEdit }: P) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const h24 = st.h24 !== false;
  const text = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: !h24 });
  return (
    <View style={s.box}>
      <Text style={s.big}>{text}</Text>
      <Pressable disabled={!canEdit} onPress={() => set({ ...st, h24: !h24 })}>
        <Text style={s.small}>
          {h24 ? "24-hour" : "12-hour"}
          {canEdit ? " (tap to change)" : ""}
        </Text>
      </Pressable>
    </View>
  );
}

const mmss = (sec: number) =>
  `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, "0")}`;

/** Countdown that runs for everyone: the end time is saved, each device counts down to it. */
function Timer({ st, set, canEdit }: P) {
  const running = typeof st.endAt === "number";
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);
  const left = running ? Math.max(0, (st.endAt - now) / 1000) : (st.left ?? st.total);
  const finished = running && left <= 0;
  // Beeps when the countdown reaches zero while the board is open (not for a timer that had already ended).
  const player = useAudioPlayer(require("../../../../../assets/sounds/timer-end.wav"));
  const wasFinished = useRef(finished);
  useEffect(() => {
    if (finished && !wasFinished.current) {
      player.seekTo(0);
      player.play();
    }
    wasFinished.current = finished;
  }, [finished, player]);
  const addMinutes = (m: number) => {
    const total = Math.max(60, (st.total ?? 300) + m * 60);
    set({ total, left: total, endAt: null });
  };
  return (
    <View style={s.box}>
      <Text style={[s.big, finished && { color: "#D92D20" }]}>{mmss(left)}</Text>
      <View style={s.row}>
        {!running && <Btn icon="minus" off={!canEdit} on={() => addMinutes(-1)} />}
        <Btn
          icon={running && !finished ? "pause" : "play"}
          off={!canEdit}
          on={() =>
            running
              ? set({ ...st, endAt: null, left: Math.max(1, Math.round(left)) })
              : set({ ...st, endAt: Date.now() + (finished ? st.total : (st.left ?? st.total)) * 1000 })
          }
        />
        <Btn icon="restart" off={!canEdit} on={() => set({ ...st, endAt: null, left: st.total })} />
        {!running && <Btn icon="plus" off={!canEdit} on={() => addMinutes(1)} />}
      </View>
    </View>
  );
}

/** Link list: tap a title to open it; editors change titles and addresses, add and remove links. */
function Links({ st, set, canEdit }: P) {
  const items: { t: string; u: string }[] = st.items ?? [];
  const patch = (i: number, p: Partial<{ t: string; u: string }>) =>
    set({ ...st, items: items.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <View style={[s.box, { alignItems: "stretch", justifyContent: "flex-start", gap: 4 }]}>
      {items.map((it, i) => {
        const url = safeUrl(it.u);
        return (
          <View key={i} style={s.row}>
            <Pressable disabled={!url} onPress={() => url && Linking.openURL(url)}>
              <MaterialCommunityIcons name="open-in-new" size={20} color={url ? BLUE : MUTED} />
            </Pressable>
            {canEdit ? (
              <View style={{ flex: 1 }}>
                <Field
                  value={it.t}
                  editable
                  onSave={(t: string) => patch(i, { t })}
                  style={s.input}
                  placeholder="Title"
                />
                <Field
                  value={it.u}
                  editable
                  onSave={(u: string) => patch(i, { u })}
                  style={[s.input, { fontSize: 12, color: MUTED }]}
                  placeholder="Address"
                />
              </View>
            ) : (
              <Text style={{ color: url ? BLUE : MUTED, flex: 1, fontWeight: "700" }} numberOfLines={1}>
                {it.t || it.u}
              </Text>
            )}
            {canEdit && (
              <Pressable onPress={() => set({ ...st, items: items.filter((_, k) => k !== i) })}>
                <MaterialCommunityIcons name="close" size={18} color={MUTED} />
              </Pressable>
            )}
          </View>
        );
      })}
      {canEdit && items.length < 10 && (
        <Pressable onPress={() => set({ ...st, items: [...items, { t: "", u: "" }] })} style={s.row}>
          <MaterialCommunityIcons name="plus" size={20} color={BLUE} />
          <Text style={{ color: BLUE, fontWeight: "700" }}>Add link</Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * Poll: tap an option to vote, tap again to withdraw. One vote per person.
 * Editors can close the poll (`closed`: no more votes) and hide the results until a person has voted (`hide`).
 */
function Poll({ st, set, canEdit, canVote, vote }: P & { canVote: boolean; vote: (option: number) => void }) {
  const me: any = useQuery(api.users.me);
  const opts: { t: string; v: string[] }[] = st.opts ?? [];
  const total = opts.reduce((n, x) => n + x.v.length, 0) || 1;
  const open = canVote && !st.closed;
  const voted = !!me && opts.some((x) => x.v.includes(me._id));
  const showResults = canEdit || !st.hide || st.closed || voted;
  const toggle = (i: number) => me && open && vote(i);
  return (
    <View style={[s.box, { alignItems: "stretch", justifyContent: "flex-start", gap: 6 }]}>
      <Field
        value={st.q ?? ""}
        editable={canEdit}
        onSave={(q: string) => set({ ...st, q })}
        style={[s.input, { fontWeight: "800" }]}
      />
      {opts.map((x, i) => {
        const mine = !!me && x.v.includes(me._id);
        return (
          <Pressable
            key={i}
            disabled={!open}
            onPress={() => toggle(i)}
            style={[s.opt, mine && { borderColor: BLUE }]}
          >
            {showResults && (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { width: `${(x.v.length / total) * 100}%`, backgroundColor: "#DCE4FF", borderRadius: 8 },
                ]}
              />
            )}
            <Text style={{ color: INK, flex: 1 }} numberOfLines={1}>
              {x.t}
            </Text>
            {showResults && <Text style={{ color: INK, fontWeight: "700" }}>{x.v.length}</Text>}
          </Pressable>
        );
      })}
      {canEdit && (
        <View style={s.row}>
          <Pressable onPress={() => set({ ...st, closed: !st.closed })} style={s.row}>
            <MaterialCommunityIcons
              name={st.closed ? "lock-open-outline" : "lock-outline"}
              size={18}
              color={BLUE}
            />
            <Text style={{ color: BLUE, fontWeight: "700" }}>{st.closed ? "Reopen" : "Close"}</Text>
          </Pressable>
          <Pressable onPress={() => set({ ...st, hide: !st.hide })} style={s.row}>
            <MaterialCommunityIcons
              name={st.hide ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={BLUE}
            />
            <Text style={{ color: BLUE, fontWeight: "700" }}>{st.hide ? "Hidden" : "Visible"}</Text>
          </Pressable>
        </View>
      )}
      {canEdit && opts.length < 6 && !st.closed && (
        <Pressable
          onPress={() => set({ ...st, opts: [...opts, { t: `Option ${opts.length + 1}`, v: [] }] })}
          style={s.row}
        >
          <MaterialCommunityIcons name="plus" size={20} color={BLUE} />
          <Text style={{ color: BLUE, fontWeight: "700" }}>Add option</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 8,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  big: { fontSize: 44, fontWeight: "800", color: INK },
  small: { fontSize: 12, color: MUTED, fontWeight: "700" },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  die: {
    width: 84,
    height: 84,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: "#fff", fontWeight: "800" },
  input: { flex: 1, color: INK, paddingVertical: 2, paddingHorizontal: 0, fontSize: 14 },
  opt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: "#D0D5DD",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    overflow: "hidden",
  },
});

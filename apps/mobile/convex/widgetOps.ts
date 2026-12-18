/**
 * Atomic widget changes. They run inside one mutation on the saved state, so two people tapping "+1" or voting at the same
 * moment both count (the whole-state `widgetState` write is last-write-wins and would lose one of them).
 * Pure functions: they take the saved state and return the new one.
 */
export type WidgetOp =
  | { t: "inc"; key: string; by: number }
  | { t: "vote"; option: number }
  | { t: "check"; index: number; done: boolean }
  | { t: "item"; index: number; text: string };

type State = Record<string, any>;

/** Adds `by` to a number field (a missing one counts as 0). */
export function applyInc(state: State, key: string, by: number): State {
  const now = typeof state[key] === "number" ? state[key] : 0;
  return { ...state, [key]: now + by };
}

/** Toggles `uid`'s vote on poll option `option`. One vote per person: voting for another option moves it. A closed poll (`closed: true`) takes no votes. */
export function applyVote(state: State, option: number, uid: string): State {
  if (state.closed) return state;
  const opts: { t: string; v: string[] }[] = Array.isArray(state.opts) ? state.opts : [];
  if (!Number.isInteger(option) || option < 0 || option >= opts.length) return state;
  return {
    ...state,
    opts: opts.map((x, k) => {
      const others = (x.v ?? []).filter((u) => u !== uid);
      return k !== option
        ? { ...x, v: others }
        : { ...x, v: (x.v ?? []).includes(uid) ? others : [...others, uid] };
    }),
  };
}

type Item = { t: string; d: boolean };
const itemsOf = (state: State): Item[] => (Array.isArray(state.items) ? state.items : []);

/** Sets checklist item `index` to done / not done (the value, not a toggle: two people ticking the same box agree). */
export function applyCheck(state: State, index: number, done: boolean): State {
  const items = itemsOf(state);
  if (!Number.isInteger(index) || index < 0 || index >= items.length) return state;
  return { ...state, items: items.map((x, k) => (k === index ? { ...x, d: done } : x)) };
}

/** Changes the text of checklist item `index`, leaving the other items as they are. */
export function applyItemText(state: State, index: number, text: string): State {
  const items = itemsOf(state);
  if (!Number.isInteger(index) || index < 0 || index >= items.length) return state;
  return { ...state, items: items.map((x, k) => (k === index ? { ...x, t: text.slice(0, 200) } : x)) };
}

export function applyOp(state: State, op: WidgetOp, uid: string): State {
  switch (op.t) {
    case "inc":
      return applyInc(state, op.key, op.by);
    case "vote":
      return applyVote(state, op.option, uid);
    case "check":
      return applyCheck(state, op.index, op.done);
    case "item":
      return applyItemText(state, op.index, op.text);
  }
}

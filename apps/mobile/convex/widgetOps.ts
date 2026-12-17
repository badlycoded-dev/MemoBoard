/**
 * Atomic widget changes. They run inside one mutation on the saved state, so two people tapping "+1" or voting at the same
 * moment both count (the whole-state `widgetState` write is last-write-wins and would lose one of them).
 * Pure functions: they take the saved state and return the new one.
 */
export type WidgetOp = { t: "inc"; key: string; by: number } | { t: "vote"; option: number };

type State = Record<string, any>;

/** Adds `by` to a number field (a missing one counts as 0). */
export function applyInc(state: State, key: string, by: number): State {
  const now = typeof state[key] === "number" ? state[key] : 0;
  return { ...state, [key]: now + by };
}

/** Toggles `uid`'s vote on poll option `option`. One vote per person: voting for another option moves it. */
export function applyVote(state: State, option: number, uid: string): State {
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

export function applyOp(state: State, op: WidgetOp, uid: string): State {
  return op.t === "inc" ? applyInc(state, op.key, op.by) : applyVote(state, op.option, uid);
}

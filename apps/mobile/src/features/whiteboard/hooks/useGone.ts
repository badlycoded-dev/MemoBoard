import { useCallback, useRef, useState } from "react";

/**
 * Ids of items/strokes deleted locally but maybe still in the server list for a moment.
 * `ids` is state for drawing; `has` / `add` are for event handlers (they see changes at once).
 */
export function useGone() {
  const ref = useRef(new Set<string>());
  const [ids, setIds] = useState<ReadonlySet<string>>(() => new Set());
  const add = useCallback((id: string) => {
    ref.current.add(id);
    setIds(new Set(ref.current));
  }, []);
  const has = useCallback((id: string) => ref.current.has(id), []);
  return { ids, add, has };
}

export type Gone = ReturnType<typeof useGone>;

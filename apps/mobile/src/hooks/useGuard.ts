import { useMemo } from "react";
import { useLatest } from "./useLatest";

/** Stable wrapper around a mutation: does nothing while `blocked()` (e.g. viewer role) and turns
 *  rejections into onError() instead of uncaught promise errors. */
export function useGuard(fn: any, blocked: () => boolean, onError: (e: unknown) => void) {
  const f = useLatest(fn),
    b = useLatest(blocked),
    e = useLatest(onError);
  return useMemo(
    () =>
      (...a: any[]) =>
        b.current()
          ? Promise.resolve(null)
          : Promise.resolve(f.current(...a)).catch((err) => {
              e.current(err);
              return null;
            }),
    [b, e, f],
  );
}

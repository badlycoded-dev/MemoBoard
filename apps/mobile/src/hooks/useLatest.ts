import { useLayoutEffect, useRef } from "react";

/** A ref that always holds the latest `value` (updated right after each render), for callbacks that must stay stable. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

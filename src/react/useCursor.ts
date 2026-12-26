import { useContext, useEffect, useId, useState } from "react";
import { CursorContext } from "./context";
import { cursorKeys, normalizeCursor, type CursorInput } from "./normalize";

let mountCount = 0;

/** Sets the Global Cursor while the calling component is mounted. */
export function useCursor(input: CursorInput): void {
  const registry = useContext(CursorContext);
  if (registry === null) {
    throw new Error("useCursor must be used within a <CursorProvider>");
  }

  const id = useId();
  // Taken at first render: parents render before their children, so the deeper
  // (and later mounted) caller gets the higher number.
  const [order] = useState(() => ++mountCount);
  const [renderKey, styleKey] = cursorKeys(input);

  useEffect(() => () => registry.removeGlobal(id), [registry, id]);

  useEffect(() => {
    registry.setGlobal(id, normalizeCursor(input), order);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- renderKey + styleKey stand in for the input object
  }, [registry, id, order, renderKey, styleKey]);
}

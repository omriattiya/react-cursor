import {
  useContext,
  useEffect,
  useId,
  useState,
  type ComponentPropsWithoutRef,
  type MouseEvent,
} from "react";
import type { ClickEffectConfig, PresetCursor } from "../core/types";
import { CursorContext, ZoneDepthContext } from "./context";
import { cursorKeys, normalizeCursor, type CursorInput } from "./normalize";
import { useHasCursor } from "./useHasCursor";
import { useZoneStyle, ZONE_ATTRIBUTE } from "./zoneStyles";

export interface CursorZoneProps extends ComponentPropsWithoutRef<"div"> {
  cursor: CursorInput;
  /** Press feedback while this zone is hovered. Omit to inherit; `false` disables. */
  clickEffect?: false | ClickEffectConfig;
}

/** A region whose cursor overrides the Global Cursor while hovered. */
export function CursorZone({
  cursor,
  clickEffect,
  onMouseEnter,
  onMouseLeave,
  ...rest
}: CursorZoneProps) {
  const registry = useContext(CursorContext);
  if (registry === null) {
    throw new Error("CursorZone must be used within a <CursorProvider>");
  }

  const id = useId();
  const depth = useContext(ZoneDepthContext) + 1;
  const hasCursor = useHasCursor();
  const [hovered, setHovered] = useState(false);
  const style = normalizeCursor(cursor);
  const isNative = style.native !== undefined;
  const nativeValue = isNative
    ? String(style.native)
    : hasCursor
      ? (style as PresetCursor).hideNativeCursor === false
        ? "auto"
        : "none"
      : undefined;
  const styleAttribute = useZoneStyle(depth, nativeValue);
  const [renderKey, styleKey] = cursorKeys(cursor);
  const clickKey = JSON.stringify(clickEffect);

  // Keeps a hovered zone current when its props change under the pointer.
  useEffect(() => {
    registry.updateZone(id, style, clickEffect);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the keys stand in for the objects
  }, [registry, id, renderKey, styleKey, clickKey]);

  // If the zone unmounts while hovered, the mouseleave never fires; clean up here.
  useEffect(() => () => registry.leaveZone(id), [registry, id]);

  return (
    <ZoneDepthContext.Provider value={depth}>
      <div
        {...rest}
        // A custom cursor hides the native one only once this zone is entered,
        // so it never disappears before its replacement is drawn.
        {...{ [ZONE_ATTRIBUTE]: isNative || hovered ? styleAttribute : undefined }}
        onMouseEnter={(e: MouseEvent<HTMLDivElement>) => {
          setHovered(true);
          registry.enterZone(id, style, clickEffect);
          onMouseEnter?.(e);
        }}
        onMouseLeave={(e: MouseEvent<HTMLDivElement>) => {
          setHovered(false);
          registry.leaveZone(id);
          onMouseLeave?.(e);
        }}
      />
    </ZoneDepthContext.Provider>
  );
}

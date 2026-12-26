import { useEffect, useMemo, useState, type ReactNode } from "react";
import { resolveClickEffect, resolveCursor } from "../core/resolve";
import type { ClickEffectConfig, CursorStyle, PresetCursor, RenderCursor } from "../core/types";
import { ClickEffectLayer } from "./ClickEffectLayer";
import { CursorContext, type CursorRegistry } from "./context";
import { CustomCursorLayer } from "./CustomCursorLayer";
import { useHasCursor } from "./useHasCursor";

interface Entry {
  id: string;
  style: CursorStyle;
  clickEffect?: false | ClickEffectConfig;
}

type GlobalEntry = Entry & { order: number };

export interface CursorProviderProps {
  children?: ReactNode;
  /**
   * Optional press feedback at the pointer coordinates. Independent of the
   * active Cursor (including Native Cursor). Pass `false` or omit to disable.
   * Hovered `CursorZone`s can override this.
   */
  clickEffect?: false | ClickEffectConfig;
}

export function CursorProvider({ children, clickEffect }: CursorProviderProps) {
  const [globals, setGlobals] = useState<GlobalEntry[]>([]);
  const [hoveredZones, setHoveredZones] = useState<Entry[]>([]);

  const registry = useMemo<CursorRegistry>(
    () => ({
      setGlobal(id, style, order) {
        setGlobals((prev) =>
          [...prev.filter((e) => e.id !== id), { id, style, order }].sort(
            (a, b) => a.order - b.order,
          ),
        );
      },
      removeGlobal(id) {
        setGlobals((prev) => prev.filter((e) => e.id !== id));
      },
      enterZone(id, style, clickEffect) {
        setHoveredZones((prev) => [
          ...prev.filter((e) => e.id !== id),
          { id, style, clickEffect },
        ]);
      },
      updateZone(id, style, clickEffect) {
        setHoveredZones((prev) =>
          prev.some((e) => e.id === id)
            ? prev.map((e) => (e.id === id ? { id, style, clickEffect } : e))
            : prev,
        );
      },
      leaveZone(id) {
        setHoveredZones((prev) => prev.filter((e) => e.id !== id));
      },
    }),
    [],
  );

  const active = resolveCursor(
    globals.at(-1)?.style,
    hoveredZones.map((z) => z.style),
  );
  const activeClickEffect = resolveClickEffect(
    clickEffect,
    hoveredZones.map((z) => z.clickEffect),
  );

  const hasCursor = useHasCursor();
  const isCustom = active.native === undefined && hasCursor;

  // Only the Global Cursor is applied to the whole document; zones style their
  // own subtree. `null` leaves the page's own cursors (links, inputs) alone.
  const globalStyle = globals.at(-1)?.style;
  let pageCursor: string | null = null;
  if (globalStyle !== undefined) {
    if (globalStyle.native !== undefined) {
      if (globalStyle.native !== "auto") pageCursor = String(globalStyle.native);
    } else if (hasCursor && (globalStyle as PresetCursor | RenderCursor).hideNativeCursor !== false) {
      pageCursor = "none";
    }
  }

  useEffect(() => {
    if (pageCursor === null) return;
    const root = document.documentElement;
    const previous = root.style.cursor;
    root.style.cursor = pageCursor;

    // Inheritance alone isn't enough: buttons, links, etc. get their own
    // cursor from the UA stylesheet, so apply the value everywhere.
    const styleEl = document.createElement("style");
    styleEl.textContent = `html, html * { cursor: ${pageCursor} !important; }`;
    document.head.appendChild(styleEl);
    return () => {
      styleEl.remove();
      root.style.cursor = previous;
    };
  }, [pageCursor]);

  return (
    <CursorContext.Provider value={registry}>
      {children}
      {isCustom && <CustomCursorLayer style={active as PresetCursor | RenderCursor} />}
      <ClickEffectLayer config={activeClickEffect} />
    </CursorContext.Provider>
  );
}

import { useState, type PointerEvent } from "react";
import { PresetVisual, type CursorInput } from "@omriattiya/react-cursor";

/**
 * Touch devices have no custom cursor, so this draws its look where the finger drags.
 * With a mouse the whole page is the preview and this is not rendered.
 */
export function TouchPreview({ input }: { input: CursorInput }) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const style = typeof input === "string" ? null : input;

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setPoint({ x: event.clientX - box.left, y: event.clientY - box.top });
  }

  return (
    <section
      className="preview-stage"
      aria-label="Cursor preview"
      onPointerDown={follow}
      onPointerMove={follow}
    >
      <p className="preview-hint">
        {style
          ? "Drag your finger here to see the shape. Motion needs a mouse."
          : "Native CSS cursors need a mouse."}
      </p>

      {style && (
        <span
          className="preview-ghost"
          aria-hidden="true"
          style={point ? { left: point.x, top: point.y } : undefined}
        >
          {"preset" in style && style.preset ? <PresetVisual style={style} /> : style.render}
        </span>
      )}
    </section>
  );
}

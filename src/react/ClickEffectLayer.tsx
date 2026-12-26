import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { ClickEffectConfig } from "../core/types";
import { useReducedMotion } from "./useReducedMotion";
import { useTopLayer } from "./useTopLayer";

const MAX_INSTANCES = 10;
const DEFAULT_DURATION_MS = 450;
const DEFAULT_COLOR = "#000";
const DEFAULT_SIZE = 48;
const RAY_COUNT = 10;

const KEYFRAMES_ID = "react-cursor-click-keyframes-v3";

/** Expand → hold → shrink. No opacity fade — color alpha alone controls transparency. */
const KEYFRAMES = `
@keyframes react-cursor-click-ripple {
  0% { transform: translate(-50%, -50%) scale(0.2); }
  40% { transform: translate(-50%, -50%) scale(1); }
  100% { transform: translate(-50%, -50%) scale(0); }
}
@keyframes react-cursor-click-ray {
  0% { transform: scaleY(0); }
  22% { transform: scaleY(1); }
  55% { transform: scaleY(1); }
  100% { transform: scaleY(0); }
}
`;

function ensureKeyframes() {
  if (typeof document === "undefined") return;
  if (document.getElementById(KEYFRAMES_ID)) return;
  const style = document.createElement("style");
  style.id = KEYFRAMES_ID;
  style.textContent = KEYFRAMES;
  document.head.appendChild(style);
}

interface Instance {
  id: number;
  x: number;
  y: number;
  duration: number;
  color: string;
  size: number;
  variant: ClickEffectConfig["variant"];
}

const layerStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  pointerEvents: "none",
  zIndex: 2147483647,
  overflow: "hidden",
  // Undo the browser's default popover box.
  width: "100%",
  height: "100%",
  maxWidth: "none",
  maxHeight: "none",
  margin: 0,
  padding: 0,
  border: 0,
  background: "transparent",
};

function RippleVisual({
  x,
  y,
  color,
  size,
  duration,
}: {
  x: number;
  y: number;
  color: string;
  size: number;
  duration: number;
}) {
  return (
    <span
      data-react-cursor-click="ripple"
      style={{
        position: "fixed",
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: "50%",
        border: `2px solid ${color}`,
        boxSizing: "border-box",
        animation: `react-cursor-click-ripple ${duration}ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards`,
        pointerEvents: "none",
      }}
    />
  );
}

function RaysVisual({
  x,
  y,
  color,
  size,
  duration,
}: {
  x: number;
  y: number;
  color: string;
  size: number;
  duration: number;
}) {
  // Short firework sparks — about a third of the configured size.
  const rayLength = Math.max(10, size * 0.32);
  const rayWidth = Math.max(1, size / 36);

  return (
    <span
      data-react-cursor-click="rays"
      style={{
        position: "fixed",
        left: x,
        top: y,
        width: 0,
        height: 0,
        pointerEvents: "none",
      }}
    >
      {Array.from({ length: RAY_COUNT }, (_, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 0,
            height: 0,
            transform: `rotate(${(360 / RAY_COUNT) * i}deg)`,
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: rayWidth,
              height: rayLength,
              marginLeft: -rayWidth / 2,
              marginTop: -rayLength,
              borderRadius: rayWidth / 2,
              background: color,
              // Grow/shrink from the click point so tips retract inward.
              transformOrigin: "50% 100%",
              animation: `react-cursor-click-ray ${duration}ms linear forwards`,
              pointerEvents: "none",
            }}
          />
        </span>
      ))}
    </span>
  );
}

export function ClickEffectLayer({ config }: { config: false | ClickEffectConfig | undefined }) {
  const topLayerRef = useTopLayer();
  const reducedMotion = useReducedMotion();
  const [instances, setInstances] = useState<Instance[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const layerId = useId();
  const configRef = useRef(config);
  configRef.current = config;

  const enabled = Boolean(config);
  useEffect(() => {
    if (enabled) ensureKeyframes();
  }, [enabled]);

  useEffect(() => {
    if (reducedMotion) {
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
      setInstances([]);
      return;
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;

      const current = configRef.current;
      if (!current) return;
      const duration = current.duration ?? DEFAULT_DURATION_MS;
      const id = ++nextId.current;
      const point: Instance = {
        id,
        x: event.clientX,
        y: event.clientY,
        duration,
        color: current.color ?? DEFAULT_COLOR,
        size: current.size ?? DEFAULT_SIZE,
        variant: current.variant,
      };
      setInstances((prev) => {
        const next = [...prev, point];
        if (next.length <= MAX_INSTANCES) return next;
        const dropped = next.slice(0, next.length - MAX_INSTANCES);
        for (const item of dropped) {
          const timer = timers.current.get(item.id);
          if (timer !== undefined) {
            clearTimeout(timer);
            timers.current.delete(item.id);
          }
        }
        return next.slice(-MAX_INSTANCES);
      });

      const timer = setTimeout(() => {
        timers.current.delete(id);
        setInstances((prev) => prev.filter((item) => item.id !== id));
      }, duration);
      timers.current.set(id, timer);
    };

    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
    };
  }, [reducedMotion]);

  // Stays up after the config goes away until in-flight effects finish.
  if (reducedMotion || (!config && instances.length === 0)) return null;

  return (
    <div
      ref={topLayerRef}
      aria-hidden
      data-react-cursor-overlay=""
      data-react-cursor-click-layer={layerId}
      style={layerStyle}
    >
      {instances.map((item) =>
        item.variant === "ripple" ? (
          <RippleVisual
            key={item.id}
            x={item.x}
            y={item.y}
            color={item.color}
            size={item.size}
            duration={item.duration}
          />
        ) : (
          <RaysVisual
            key={item.id}
            x={item.x}
            y={item.y}
            color={item.color}
            size={item.size}
            duration={item.duration}
          />
        ),
      )}
    </div>
  );
}

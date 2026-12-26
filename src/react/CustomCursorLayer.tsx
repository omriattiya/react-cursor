import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { nextPosition, type Point } from "../core/position";
import { recordTrailPoint, sampleTrail, type TrailPathPoint } from "../core/trail";
import type { PresetCursor, RenderCursor } from "../core/types";
import { smoothVelocity, velocityTransform } from "../core/velocity";
import { PresetVisual } from "./PresetVisual";
import { useReducedMotion } from "./useReducedMotion";
import { useTopLayer } from "./useTopLayer";

type CustomCursorStyle = PresetCursor | RenderCursor;

const OFFSCREEN: Point = { x: -9999, y: -9999 };

const layerStyle: CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  pointerEvents: "none",
  zIndex: 2147483647,
  transform: `translate3d(${OFFSCREEN.x}px, ${OFFSCREEN.y}px, 0)`,
};

/** How far (px) a trail segment may sit from its rest position and still count as settled. */
const TRAIL_SETTLE = 0.5;

/** Duration (ms) of the trail's fade-out once the idle fade delay has elapsed. */
const TRAIL_FADE_MS = 300;

/** Duration (ms) of the cursor fade when the pointer leaves or re-enters the page. */
const PAGE_FADE_MS = 180;

const insidePage = (e: { clientX: number; clientY: number }) =>
  e.clientX >= 0 &&
  e.clientY >= 0 &&
  e.clientX <= window.innerWidth &&
  e.clientY <= window.innerHeight;

/** Opacity of trail segment `i` out of `count` (deeper = fainter). */
const trailOpacity = (i: number, count: number) => 1 - (i + 1) / (count + 1);

// An empty box at the viewport origin (the browser's default popover box
// undone); the cursor and trail are positioned fixed inside it.
const rootStyle: CSSProperties = {
  position: "fixed",
  inset: "0 auto auto 0",
  width: 0,
  height: 0,
  margin: 0,
  padding: 0,
  border: 0,
  background: "transparent",
  overflow: "visible",
  pointerEvents: "none",
  zIndex: 2147483647,
};

export function CustomCursorLayer({ style }: { style: CustomCursorStyle }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<(HTMLDivElement | null)[]>([]);
  const trailVisualRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reducedMotion = useReducedMotion();
  const topLayerRef = useTopLayer();
  const attachRoot = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      return topLayerRef(node);
    },
    [topLayerRef],
  );
  const smoothing = reducedMotion ? 0 : (style.smoothing ?? 0.75);
  // Velocity stretch is preset-only — custom render cursors own their own motion.
  const velocity =
    reducedMotion || "render" in style ? undefined : (style as PresetCursor).velocity;
  // The effect below depends on these values, not on the config objects, so a
  // re-registered but identical style doesn't restart the animation.
  const stretchAmount = velocity === undefined ? undefined : (velocity.stretch ?? 1);
  const trail = reducedMotion ? undefined : style.trail;
  const trailCount = trail === undefined ? 0 : (trail.count ?? 3);
  const trailDelay = trail?.delay ?? 100;
  const fadeDelay = trail?.fadeDelay ?? 200;
  // Survive effect re-runs (slider-driven smoothing/trail/velocity changes)
  // so the cursor doesn't jump offscreen or snap while the pointer is down.
  const currentRef = useRef<Point>(OFFSCREEN);
  const targetRef = useRef<Point>(OFFSCREEN);
  const leftPageRef = useRef(false);

  useEffect(() => {
    const root = rootRef.current;
    const el = ref.current;
    const visual = visualRef.current;
    if (el === null || root === null) return;

    const pageFadeMs = reducedMotion ? 0 : PAGE_FADE_MS;
    root.style.transition = pageFadeMs === 0 ? "" : `opacity ${pageFadeMs}ms ease-out`;
    if (leftPageRef.current) root.style.opacity = "0";

    let current = currentRef.current;
    let target = targetRef.current;
    let leftPage = leftPageRef.current;

    const hide = () => {
      leftPage = true;
      leftPageRef.current = true;
      root.style.opacity = "0";
    };

    const show = () => {
      leftPage = false;
      leftPageRef.current = false;
      root.style.opacity = "1";
    };

    let effectVelocity: Point = { x: 0, y: 0 };
    const trailVelocities = Array.from({ length: trailCount }, (): Point => ({ x: 0, y: 0 }));
    let lastTrailPos: Point[] = [];
    let trailPath: TrailPathPoint[] = [];
    let lastTime: number | null = null;
    let frame: number | null = null;
    let movedSinceTick = false;
    let strokeStart: number | null = null;
    const revealed = Array.from({ length: trailCount }, () => false);
    const faded = Array.from({ length: trailCount }, () => false);
    const stoppedAt: (number | null)[] = Array.from({ length: trailCount }, () => null);
    // Faded segments leave the render tree so their preset animations stop.
    const removeTimers: (ReturnType<typeof setTimeout> | undefined)[] = [];
    const setShown = (i: number, shown: boolean) => {
      clearTimeout(removeTimers[i]);
      const node = trailRefs.current[i];
      if (node) node.style.display = shown ? "" : "none";
    };

    const resetTrail = () => {
      trailPath = [];
      lastTrailPos = [];
      strokeStart = null;
      revealed.fill(false);
      faded.fill(false);
      stoppedAt.fill(null);
      for (let i = 0; i < trailCount; i++) {
        trailVelocities[i] = { x: 0, y: 0 };
        setShown(i, false);
      }
    };
    resetTrail();

    const tick = (now: number) => {
      frame = null;
      const dt = lastTime === null ? 1 / 60 : Math.max((now - lastTime) / 1000, 1 / 1000);
      lastTime = now;

      const previous = current;
      current = nextPosition({ current, target, smoothing, dt });
      currentRef.current = current;
      el.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`;

      const stretchCss = (vel: Point) => {
        const t = velocityTransform({ velocity: vel, stretch: stretchAmount! });
        return {
          css: `rotate(${t.angle}rad) scale(${t.scaleX}, ${t.scaleY}) rotate(${-t.angle}rad)`,
          active: Math.abs(t.scaleX - 1) > 0.001,
        };
      };

      let effectActive = false;
      if (stretchAmount !== undefined && visual !== null) {
        // Raw per-frame velocity is noisy (settle snaps, event jitter); smooth it
        // so the stretch axis doesn't whip around
        effectVelocity = smoothVelocity(
          effectVelocity,
          { x: (current.x - previous.x) / dt, y: (current.y - previous.y) / dt },
          dt,
        );
        // The counter-rotation keeps the visual upright: only the stretch axis
        // aligns to the movement direction, the shape itself never spins
        const stretch = stretchCss(effectVelocity);
        visual.style.transform = stretch.css;
        effectActive = stretch.active;
      }

      let trailMoving = false;
      if (trailCount > 0) {
        const delay = trailDelay;
        const opts = { count: trailCount, delay };
        trailPath = recordTrailPoint(trailPath, current, now, opts);
        const sampled = sampleTrail(trailPath, now, opts);
        const onHead = sampled.map(
          (seg) => Math.hypot(seg.x - current.x, seg.y - current.y) <= TRAIL_SETTLE,
        );
        trailMoving = onHead.some((atRest) => !atRest);
        sampled.forEach((seg, i) => {
          const node = trailRefs.current[i];
          if (node) node.style.transform = `translate3d(${seg.x}px, ${seg.y}px, 0)`;

          if (stretchAmount !== undefined) {
            const prev = lastTrailPos[i] ?? seg;
            trailVelocities[i] = smoothVelocity(
              trailVelocities[i]!,
              { x: (seg.x - prev.x) / dt, y: (seg.y - prev.y) / dt },
              dt,
            );
            const stretch = stretchCss(trailVelocities[i]!);
            const visualNode = trailVisualRefs.current[i];
            if (visualNode) visualNode.style.transform = stretch.css;
            if (stretch.active) effectActive = true;
          }
        });
        lastTrailPos = sampled;

        const headMoving = movedSinceTick || current.x !== target.x || current.y !== target.y;
        const fullyFaded = revealed.some(Boolean) && revealed.every((on, i) => !on || faded[i]);

        if (headMoving) {
          if (fullyFaded) {
            // Trail had fully dissolved: peel a fresh one off the cursor.
            for (const node of trailRefs.current) {
              if (node) {
                node.style.transition = "";
                node.style.opacity = "0";
              }
            }
            revealed.fill(false);
            faded.fill(false);
            stoppedAt.fill(null);
            strokeStart = now;
          } else {
            // Pause-and-go: keep the snake on its path. Never hide a tail that
            // is still out, even if some segments had started fading.
            faded.fill(false);
            stoppedAt.fill(null);
            for (const node of trailRefs.current) {
              if (node) node.style.transition = "";
            }
            if (strokeStart === null) strokeStart = now;
          }
          for (let i = 0; i < trailCount; i++) {
            if (now - strokeStart! >= (i + 1) * delay) {
              revealed[i] = true;
            }
            const node = trailRefs.current[i];
            if (node) {
              node.style.opacity = revealed[i] ? String(trailOpacity(i, trailCount)) : "0";
            }
            setShown(i, revealed[i]!);
          }
          movedSinceTick = false;
        } else {
          // Mouse stopped: a segment starts its fadeDelay only once it has
          // arrived on the cursor — not when its per-frame step gets small.
          if (!trailMoving) {
            trailPath = [{ x: current.x, y: current.y, t: now }];
          }
          for (let i = 0; i < trailCount; i++) {
            if (!onHead[i]) {
              stoppedAt[i] = null;
            } else if (stoppedAt[i] === null) {
              stoppedAt[i] = now;
            }
            if (
              revealed[i] &&
              !faded[i] &&
              stoppedAt[i] !== null &&
              now - stoppedAt[i]! >= fadeDelay
            ) {
              const node = trailRefs.current[i];
              if (node) {
                node.style.transition = `opacity ${TRAIL_FADE_MS}ms ease-out`;
                node.style.opacity = "0";
              }
              removeTimers[i] = setTimeout(() => setShown(i, false), TRAIL_FADE_MS);
              faded[i] = true;
            }
          }
          movedSinceTick = false;
        }
      }

      const awaitingFade = revealed.some((on, i) => on && !faded[i]);

      // Keep ticking until the position rests, effects relax, the tail settles,
      // and (if a trail is shown) its post-settle fade has finished
      if (current.x !== target.x || current.y !== target.y || effectActive || trailMoving || awaitingFade) {
        frame = requestAnimationFrame(tick);
      } else {
        lastTime = null;
      }
    };

    const onMove = (e: MouseEvent) => {
      if (!insidePage(e)) {
        hide();
        return;
      }
      // Jump instead of lerping across the screen on first movement or re-entry
      if (current === OFFSCREEN || leftPage) {
        current = { x: e.clientX, y: e.clientY };
        effectVelocity = { x: 0, y: 0 };
        resetTrail();
        el.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`;
        show();
      }
      target = { x: e.clientX, y: e.clientY };
      currentRef.current = current;
      targetRef.current = target;
      movedSinceTick = true;
      if (frame === null) {
        frame = requestAnimationFrame(tick);
      }
    };

    // Capture phase: pointer capture / stopPropagation (sliders) still reach us.
    // mousemove remains for environments that don't dispatch pointer events.
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("mousemove", onMove, true);
    document.documentElement.addEventListener("pointerleave", hide);
    document.documentElement.addEventListener("mouseleave", hide);
    if (current.x !== target.x || current.y !== target.y) {
      frame = requestAnimationFrame(tick);
    }
    return () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("mousemove", onMove, true);
      document.documentElement.removeEventListener("pointerleave", hide);
      document.documentElement.removeEventListener("mouseleave", hide);
      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
      for (const timer of removeTimers) clearTimeout(timer);
    };
  }, [smoothing, stretchAmount, trailCount, trailDelay, fadeDelay, reducedMotion]);

  const visualNode =
    "render" in style && style.render !== undefined ? style.render : <PresetVisual style={style as PresetCursor} />;

  return (
    <div ref={attachRoot} data-react-cursor-root="" data-react-cursor-overlay="" aria-hidden style={rootStyle}>
      <div ref={ref} data-react-cursor="" aria-hidden style={layerStyle}>
        <div ref={visualRef} data-react-cursor-visual="">
          {visualNode}
        </div>
      </div>
      {Array.from({ length: trailCount }, (_, i) => {
        // Deeper segments are fainter, and (unless shrink is off) smaller
        const depth = trailOpacity(i, trailCount);
        const scale = trail?.shrink === false ? 1 : depth;
        return (
          <div
            key={i}
            ref={(node) => {
              trailRefs.current[i] = node;
            }}
            data-react-cursor-trail=""
            aria-hidden
            style={{ ...layerStyle, zIndex: 2147483646, opacity: depth }}
          >
            <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
              <div
                ref={(node) => {
                  trailVisualRefs.current[i] = node;
                }}
                data-react-cursor-trail-visual=""
              >
                {visualNode}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}


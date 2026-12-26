import type {
  ClickEffectConfig,
  CursorInput,
  PresetName,
} from "@omriattiya/react-cursor";

/** What the library uses when an option is omitted, so snippets only show changes. */
const PRESET_DEFAULTS: Record<PresetName, { size: number; color?: string }> = {
  dot: { size: 10, color: "#000" },
  ring: { size: 32, color: "#000" },
  spotlight: { size: 200, color: "rgba(255,255,255,0.15)" },
  emoji: { size: 24 },
  image: { size: 32 },
  text: { size: 14, color: "#000" },
  pulse: { size: 32, color: "#000" },
  arrow: { size: 24, color: "#000" },
  hand: { size: 28, color: "#000" },
  crosshair: { size: 28, color: "#000" },
  wand: { size: 28, color: "#c084fc" },
  comet: { size: 28, color: "#a78bfa" },
};

const SPARKLE = `const sparkle = (
  <span
    style={{
      display: "block",
      transform: "translate(-50%, -50%) rotate(45deg)",
      width: 22,
      height: 22,
      background: "linear-gradient(135deg, #ff7a59, #f0b429)",
    }}
  />
);`;

function literal(value: unknown): string {
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  const entries = Object.entries(value).map(([k, v]) => `${k}: ${literal(v)}`);
  return entries.length ? `{ ${entries.join(", ")} }` : "{}";
}

/** Object entries for a custom cursor, minus anything that matches the library default. */
function cursorEntries(input: Exclude<NonNullable<CursorInput>, string>): [string, string][] {
  const entries: [string, string][] = [];
  if ("render" in input && input.render !== undefined) entries.push(["render", "sparkle"]);
  if ("preset" in input && input.preset) {
    const defaults = PRESET_DEFAULTS[input.preset];
    entries.push(["preset", literal(input.preset)]);
    if (input.size !== undefined && input.size !== defaults.size) {
      entries.push(["size", literal(input.size)]);
    }
    if (input.color !== undefined && input.color !== defaults.color) {
      entries.push(["color", literal(input.color)]);
    }
    if (input.content !== undefined) entries.push(["content", literal(input.content)]);
    const stretch = input.velocity?.stretch;
    if (stretch !== undefined && stretch > 1) {
      entries.push(["velocity", literal({ stretch: Number(stretch.toFixed(1)) })]);
    }
  }
  if ("smoothing" in input && input.smoothing !== undefined && input.smoothing !== 0.75) {
    entries.push(["smoothing", literal(input.smoothing)]);
  }
  if ("trail" in input && input.trail) {
    const { count, delay, fadeDelay, shrink } = input.trail;
    entries.push([
      "trail",
      literal({
        // count is always shown: an empty `trail: {}` reads like a mistake
        count: count ?? 3,
        ...(delay !== undefined && delay !== 100 ? { delay } : {}),
        ...(fadeDelay !== undefined && fadeDelay !== 200 ? { fadeDelay } : {}),
        ...(shrink === false ? { shrink } : {}),
      }),
    ]);
  }
  if ("hideNativeCursor" in input && input.hideNativeCursor === false) {
    entries.push(["hideNativeCursor", "false"]);
  }
  return entries;
}

const isRender = (input: CursorInput) => typeof input === "object" && "render" in input;

export function buildAppSnippet(input: CursorInput, clickEffect: false | ClickEffectConfig): string {
  const hook =
    typeof input !== "object"
      ? [`  useCursor(${JSON.stringify(input)});`]
      : [
          "  useCursor({",
          ...cursorEntries(input).map(([k, v]) => `    ${k}: ${v},`),
          "  });",
        ];

  let provider = ["    <CursorProvider>"];
  if (clickEffect) {
    const { variant, color, size, duration } = clickEffect;
    provider = [
      "    <CursorProvider",
      "      clickEffect={{",
      `        variant: ${literal(variant)},`,
      ...(color !== undefined && color !== "#000" ? [`        color: ${literal(color)},`] : []),
      ...(size !== undefined && size !== 48 ? [`        size: ${size},`] : []),
      ...(duration !== undefined && duration !== 450 ? [`        duration: ${duration},`] : []),
      "      }}",
      "    >",
    ];
  }

  return [
    `import { CursorProvider, useCursor } from "@omriattiya/react-cursor";`,
    "",
    ...(isRender(input) ? [SPARKLE, ""] : []),
    "function Cursor() {",
    ...hook,
    "  return null;",
    "}",
    "",
    "export function App() {",
    "  return (",
    ...provider,
    "      <Cursor />",
    "      {/* your app */}",
    "    </CursorProvider>",
    "  );",
    "}",
  ].join("\n");
}

export function buildZoneSnippet(input: CursorInput): string {
  const cursor =
    typeof input !== "object"
      ? [`    <CursorZone cursor=${JSON.stringify(input)}>`]
      : [
          "    <CursorZone",
          "      cursor={{",
          ...cursorEntries(input).map(([k, v]) => `        ${k}: ${v},`),
          "      }}",
          "    >",
        ];

  return [
    `import { CursorZone } from "@omriattiya/react-cursor";`,
    "",
    ...(isRender(input) ? [SPARKLE, ""] : []),
    "// Use inside <CursorProvider>. This cursor applies only while hovering.",
    "export function Card() {",
    "  return (",
    ...cursor,
    "      Hover me",
    "    </CursorZone>",
    "  );",
    "}",
  ].join("\n");
}

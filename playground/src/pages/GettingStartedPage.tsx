import { ExternalLink } from "lucide-react";
import { useCursor } from "@omriattiya/react-cursor";
import { GITHUB_URL, NPM_URL, type Theme } from "../App";
import { CodeBlock } from "../components/CodeBlock";
import { DocsNav, type DocsGroup } from "../components/DocsNav";

const NPM_INSTALL = "npm install @omriattiya/react-cursor";
const PNPM_INSTALL = "pnpm add @omriattiya/react-cursor";

const SETUP = `import { CursorProvider } from "@omriattiya/react-cursor";

export function App() {
  return (
    <CursorProvider>
      <YourApp />
    </CursorProvider>
  );
}`;

const CLICK_EFFECT = `import { CursorProvider } from "@omriattiya/react-cursor";

export function App() {
  return (
    <CursorProvider
      clickEffect={{
        variant: "ripple", // or "rays"
        color: "rgba(255, 122, 89, 0.75)",  // optional — any CSS color incl. alpha; default #000
        size: 48,          // optional — max radius / ray length
        duration: 450,     // optional — animation ms
      }}
    >
      <YourApp />
    </CursorProvider>
  );
}`;

const GLOBAL = `import { useCursor } from "@omriattiya/react-cursor";

function Page() {
  // A ring that follows the mouse everywhere
  useCursor({ preset: "ring", color: "#ff7a59", smoothing: 0.2 });

  return <main>...</main>;
}`;

const ZONES = `import { CursorZone } from "@omriattiya/react-cursor";

<CursorZone
  cursor={{ preset: "hand", color: "#111827" }}
  clickEffect={{ variant: "ripple", color: "rgba(255, 122, 89, 0.75)" }}
>
  <button>Home</button>
</CursorZone>

// Zones nest — the innermost hovered zone wins
<CursorZone cursor={{ preset: "ring" }}>
  <CursorZone cursor="not-allowed">
    <DisabledArea />
  </CursorZone>
</CursorZone>`;

const MOTION = `// Stretch along the movement path as speed grows
useCursor({
  preset: "comet",
  color: "#a78bfa",
  velocity: { stretch: 1.8 },
  trail: { count: 5, delay: 100 }, // segments stretch along the path too
});`;

const RENDER = `useCursor({
  render: (
    <div
      style={{
        transform: "translate(-50%, -50%)",
        width: 24,
        height: 24,
        borderRadius: "50%",
        background: "hotpink",
        mixBlendMode: "difference",
      }}
    />
  ),
  smoothing: 0.15,
  trail: { count: 4, delay: 80 },
});`;

const DOCS_GROUPS: DocsGroup[] = [
  {
    title: "Quick start",
    links: [
      { id: "install", label: "Install" },
      { id: "provider", label: "Provider" },
      { id: "first-cursor", label: "First cursor" },
    ],
  },
  {
    title: "Guides",
    links: [
      { id: "zones", label: "Zones" },
      { id: "motion", label: "Motion and trails" },
      { id: "custom", label: "Custom render" },
      { id: "click-effects", label: "Click effects" },
    ],
  },
  {
    title: "Reference",
    links: [
      { id: "presets", label: "Presets" },
      { id: "api", label: "API" },
      { id: "accessibility", label: "Accessibility and SSR" },
    ],
  },
];

type ApiTable = { name: string; summary: string; rows: [string, string, string][] };

const API_TABLES: ApiTable[] = [
  {
    name: "<CursorProvider>",
    summary: "Wraps your app, owns cursor state and draws the custom cursor.",
    rows: [
      ["children", "ReactNode", "Your app."],
      ["clickEffect", "false | ClickEffectConfig", "Press feedback. Omit or false to disable."],
    ],
  },
  {
    name: "useCursor(input)",
    summary: "Sets the page-wide cursor while the component is mounted. Last mounted caller wins.",
    rows: [
      ["input", "CursorInput", "A CSS cursor string, or a { native }, { preset } or { render } object."],
    ],
  },
  {
    name: "<CursorZone>",
    summary: "A div whose cursor applies while hovered. Accepts all div props.",
    rows: [
      ["cursor", "CursorInput", "Cursor for this area. The innermost hovered zone wins."],
      ["clickEffect", "false | ClickEffectConfig", "Omit to inherit; false disables while hovered."],
    ],
  },
  {
    name: "useHasCursor()",
    summary: "Returns true with a mouse or trackpad, false on touch-only devices and during SSR.",
    rows: [],
  },
  {
    name: "Cursor options",
    summary: "Fields of a preset or render cursor.",
    rows: [
      ["size, color, content", "number, string, string", "Preset look. Defaults are in the table above."],
      ["smoothing", "number", "Default 0.75. 0 or 1 = no lag; smaller values in between lag more."],
      ["trail", "{ count, delay, fadeDelay, shrink }", "Defaults: 3, 100 ms, 200 ms, true."],
      ["velocity", "{ stretch }", "Speed stretch. Presets only."],
      ["hideNativeCursor", "boolean", "Default true."],
    ],
  },
];

const TYPES = `import type {
  CursorInput,
  CursorStyle,
  NativeCursor,
  PresetCursor,
  RenderCursor,
  PresetName,
  NativeCursorValue,
  VelocityEffectConfig,
  TrailConfig,
  ClickEffectConfig,
  ClickEffectVariant,
} from "@omriattiya/react-cursor";`;

export function GettingStartedPage({ theme }: { theme: Theme }) {
  // Ember, not the library default black, which disappears on the dark theme.
  useCursor({ preset: "ring", color: "#ff7a59" });

  return (
    <main className="page page-docs">
      <DocsNav groups={DOCS_GROUPS} />
      <div className="docs-content">
        <header className="hero">
          <h1>Getting Started</h1>
          <p>
            One API for native CSS cursors and custom-rendered cursors in React. Declare what the
            cursor should look like — the library handles mouse tracking, zone hovering, priority
            resolution, touch-device detection, and reduced-motion support.
          </p>
        </header>

        <section id="install" className="card">
          <h2>1. Install</h2>
          <p>
            Requires React 19 or later (<code>react</code> and <code>react-dom</code> are peer
            dependencies).
          </p>
          <div className="install-blocks">
            <CodeBlock code={NPM_INSTALL} label="npm" language="bash" theme={theme} />
            <CodeBlock code={PNPM_INSTALL} label="pnpm" language="bash" theme={theme} />
          </div>
        </section>

        <section id="provider" className="card">
          <h2>2. Add the provider</h2>
          <p>
            A single <code>CursorProvider</code> owns all cursor state and renders the custom cursor
            element when one is active.
          </p>
          <CodeBlock code={SETUP} theme={theme} />
        </section>

        <section id="first-cursor" className="card">
          <h2>3. Set your first cursor</h2>
          <p>
            <code>useCursor</code> applies a page-wide cursor while the calling component is mounted,
            and cleans up on unmount. Pass a CSS cursor string, a preset, or a custom render.
          </p>
          <CodeBlock code={GLOBAL} theme={theme} />
        </section>

        <section id="zones" className="card">
          <h2>Zones: a cursor for one area</h2>
          <p>
            <code>CursorZone</code> swaps in its cursor while hovered, then falls back to the
            enclosing zone, the global cursor, or the browser default. Pass{" "}
            <code>clickEffect</code> on a zone to override the Provider — <code>ripple</code> is the
            ring click. Omit it to inherit; <code>false</code> disables while hovered.
          </p>
          <CodeBlock code={ZONES} theme={theme} />
        </section>

        <section id="motion" className="card">
          <h2>Motion: velocity and trails</h2>
          <p>
            Presets accept speed-based <code>velocity</code> stretch. Trail segments stretch along
            their own path too. Both presets and custom{" "}
            <code>render</code> cursors accept a <code>trail</code> of segments that snakes behind the
            cursor and fades away per segment once that segment stops.
          </p>
          <CodeBlock code={MOTION} theme={theme} />
        </section>

        <section id="custom" className="card">
          <h2>Custom render</h2>
          <p>
            Pass any React element via <code>render</code>. It's placed in a fixed, pointer-events-none
            layer that tracks the mouse. Trails work here too; velocity stretch does not (own your
            motion inside the element).
          </p>
          <CodeBlock code={RENDER} theme={theme} />
        </section>

        <section id="click-effects" className="card">
          <h2>Click effects</h2>
          <p>
            Pass <code>clickEffect</code> on the Provider for press feedback at the pointer —{" "}
            <code>ripple</code> (ring) or <code>rays</code>. Independent of the active cursor
            (including native). Zones can override it. Disabled under{" "}
            <code>prefers-reduced-motion</code>.
          </p>
          <CodeBlock code={CLICK_EFFECT} theme={theme} />
        </section>

        <section id="presets" className="card">
          <h2>Built-in presets</h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Preset table">
            <table className="presets-table">
              <thead>
                <tr>
                  <th>Preset</th>
                  <th>Renders</th>
                  <th>
                    <code>size</code>
                  </th>
                  <th>
                    <code>color</code>
                  </th>
                  <th>
                    <code>content</code>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <code>dot</code>
                  </td>
                  <td>Filled circle</td>
                  <td>10</td>
                  <td>#000</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>ring</code>
                  </td>
                  <td>2px outlined circle</td>
                  <td>32</td>
                  <td>#000</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>spotlight</code>
                  </td>
                  <td>Soft radial gradient</td>
                  <td>200</td>
                  <td>rgba(255,255,255,0.15)</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>emoji</code>
                  </td>
                  <td>An emoji</td>
                  <td>24</td>
                  <td>—</td>
                  <td>The emoji string</td>
                </tr>
                <tr>
                  <td>
                    <code>text</code>
                  </td>
                  <td>A text label</td>
                  <td>14</td>
                  <td>#000</td>
                  <td>The label string</td>
                </tr>
                <tr>
                  <td>
                    <code>image</code>
                  </td>
                  <td>An image</td>
                  <td>32</td>
                  <td>—</td>
                  <td>The image URL</td>
                </tr>
                <tr>
                  <td>
                    <code>pulse</code>
                  </td>
                  <td>Dot with animated ripple ring</td>
                  <td>32</td>
                  <td>#000</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>arrow</code>
                  </td>
                  <td>Classic OS arrow (tip hotspot)</td>
                  <td>24</td>
                  <td>#000</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>hand</code>
                  </td>
                  <td>Pointing hand (fingertip hotspot)</td>
                  <td>28</td>
                  <td>#000</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>crosshair</code>
                  </td>
                  <td>Game-style FPS reticle</td>
                  <td>28</td>
                  <td>#000</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>wand</code>
                  </td>
                  <td>Magic wand with twinkling star tip</td>
                  <td>28</td>
                  <td>#c084fc</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td>
                    <code>comet</code>
                  </td>
                  <td>Bright core with soft bloom</td>
                  <td>28</td>
                  <td>#a78bfa</td>
                  <td>—</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            All presets also accept <code>smoothing</code> (0 or 1 = no lag; between them, smaller values lag more; default 0.75) and{" "}
            <code>hideNativeCursor</code> (defaults to <code>true</code>).
          </p>
        </section>

        <section id="api" className="card">
          <h2>API reference</h2>
          {API_TABLES.map((table) => (
            <div key={table.name} className="api-block">
              <h3>
                <code>{table.name}</code>
              </h3>
              <p>{table.summary}</p>
              <dl className="api-list">
                {table.rows.map(([term, type, text]) => (
                  <div key={term}>
                    <dt>
                      <code>{term}</code> <span>{type}</span>
                    </dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <p>Exported types:</p>
          <CodeBlock code={TYPES} label="types" theme={theme} />
        </section>

        <section id="accessibility" className="card">
          <h2>Accessibility, touch, and SSR</h2>
          <ul className="feature-list">
            <li>
              Custom cursors are disabled on touch-only devices — check with{" "}
              <code>useHasCursor()</code>.
            </li>
            <li>
              When <code>prefers-reduced-motion</code> is active, smoothing snaps, velocity effects are
              skipped, trails are not rendered, and click effects are disabled.
            </li>
            <li>
              The cursor fades out when the pointer leaves the page (instantly when{" "}
              <code>prefers-reduced-motion</code> is on) and fades back in on return.
            </li>
            <li>
              The cursor layer is <code>aria-hidden</code> and never intercepts clicks.
            </li>
            <li>
              SSR-safe: nothing touches <code>window</code> during render.
            </li>
          </ul>
        </section>

        <section className="card links-card">
          <h2>Learn more</h2>
          <div className="link-row">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="link-button">
              Full docs on GitHub
              <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
            </a>
            <a href={NPM_URL} target="_blank" rel="noreferrer" className="link-button">
              Package on npm
              <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}

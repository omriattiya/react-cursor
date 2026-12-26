import { act, fireEvent, render, screen } from "@testing-library/react";
import { CursorProvider, CursorZone, useCursor, type CursorInput } from "../index";

function Cursor({ style }: { style: CursorInput }) {
  useCursor(style);
  return null;
}

const bodyCursor = () => getComputedStyle(document.body).cursor;

const advanceFrames = (count: number) =>
  act(() => {
    for (let i = 0; i < count; i++) vi.advanceTimersToNextFrame();
  });

test("a provider with no cursor leaves the page's own cursors alone", () => {
  render(
    <CursorProvider>
      <button style={{ cursor: "pointer" }}>link</button>
    </CursorProvider>,
  );

  expect(getComputedStyle(screen.getByText("link")).cursor).toBe("pointer");
});

test("entering a zone adds no stylesheet, so nothing outside it restyles", () => {
  render(
    <CursorProvider>
      <CursorZone cursor="crosshair" data-testid="zone" />
    </CursorProvider>,
  );
  const sheets = [...document.head.querySelectorAll("style")];

  fireEvent.mouseEnter(screen.getByTestId("zone"));

  expect([...document.head.querySelectorAll("style")]).toEqual(sheets);
});

test("a hovered zone follows its cursor prop", () => {
  const tree = (cursor: string) => (
    <CursorProvider>
      <CursorZone cursor={cursor} data-testid="zone" />
    </CursorProvider>
  );
  const { rerender } = render(tree("crosshair"));
  fireEvent.mouseEnter(screen.getByTestId("zone"));

  rerender(tree("not-allowed"));

  expect(getComputedStyle(screen.getByTestId("zone")).cursor).toBe("not-allowed");
});

test("a child's cursor beats its parent's when both mount together", () => {
  function Parent() {
    useCursor("wait");
    return <Cursor style="help" />;
  }
  render(
    <CursorProvider>
      <Parent />
    </CursorProvider>,
  );

  expect(bodyCursor()).toBe("help");
});

test("updating an older cursor doesn't move it above a newer one", () => {
  const tree = (older: string) => (
    <CursorProvider>
      <Cursor style={older} />
      <Cursor style="help" />
    </CursorProvider>
  );
  const { rerender } = render(tree("wait"));

  rerender(tree("move"));

  expect(bodyCursor()).toBe("help");
});

describe("trail", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout", "clearTimeout"],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const segments = () => [...document.querySelectorAll<HTMLElement>("[data-react-cursor-trail]")];
  const stroke = () => {
    for (let x = 100; x <= 400; x += 10) {
      fireEvent.mouseMove(window, { clientX: x, clientY: 100 });
      advanceFrames(1);
    }
  };
  const tree = (smoothing: number) => (
    <CursorProvider>
      <Cursor style={{ preset: "dot", smoothing, trail: {} }} />
    </CursorProvider>
  );

  test("is not shown at the old position after the pointer re-enters", () => {
    render(tree(0.75));
    stroke();

    fireEvent.mouseLeave(document.documentElement);
    fireEvent.mouseMove(window, { clientX: 900, clientY: 100 });

    for (const el of segments()) expect(el.style.display).toBe("none");
  });

  test("doesn't stay on screen when a setting changes before it fades", () => {
    const { rerender } = render(tree(0.75));
    stroke();
    advanceFrames(2);

    rerender(tree(0.5));

    for (const el of segments()) expect(el.style.display).toBe("none");
  });

  test("removes faded segments from rendering", () => {
    render(tree(0.75));
    stroke();

    advanceFrames(90);

    for (const el of segments()) expect(el.style.display).toBe("none");
  });
});

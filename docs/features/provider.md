# Provider

`CursorProvider` owns cursor state, renders the custom cursor layer, and optionally a Click Effect layer.

Use one provider around the app or subtree that needs managed cursors.

```tsx
import { CursorProvider } from "@omriattiya/react-cursor";

export function App() {
  return (
    <CursorProvider clickEffect={{ variant: "ripple" }}>
      <YourApp />
    </CursorProvider>
  );
}
```

## Type

```ts
interface CursorProviderProps {
  children?: React.ReactNode;
  clickEffect?: false | ClickEffectConfig;
}
```

## Notes

- `useCursor` and `CursorZone` must be used under this provider.
- A Global native cursor is applied to the document; a zone's is applied to the zone and its content.
- With no Global Cursor (or `"auto"`), the page keeps its own cursors on links, inputs and so on.
- Custom cursors render in a fixed, click-through layer, kept in the browser's top layer so it stays above modal dialogs and popovers.
- `clickEffect` on the Provider is the default (see [Click Effect](./click-effect.md)); omit or pass `false` to disable. `CursorZone` can override it while hovered.

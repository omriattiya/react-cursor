import { useEffect, useState } from "react";
import clsx from "clsx";

export type DocsGroup = { title: string; links: { id: string; label: string }[] };

export function DocsNav({ groups }: { groups: DocsGroup[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(groups[0]?.links[0]?.id);

  useEffect(() => {
    // The browser tries the URL hash before React has rendered the section.
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();

    const scroller = document.querySelector<HTMLElement>(".app-main");
    if (!scroller) return;
    const ids = groups.flatMap((group) => group.links.map((link) => link.id));

    function update() {
      const line = scroller!.getBoundingClientRect().top + 120;
      const atEnd = scroller!.scrollTop + scroller!.clientHeight >= scroller!.scrollHeight - 2;
      const passed = ids.filter((id) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top <= line;
      });
      setActive(atEnd ? ids.at(-1) : (passed.at(-1) ?? ids[0]));
    }

    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, [groups]);

  return (
    <nav className="docs-nav" aria-label="On this page">
      <button
        type="button"
        className="docs-nav-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        On this page
      </button>
      <div className={clsx("docs-nav-list", open && "is-open")}>
        {groups.map((group) => (
          <div key={group.title}>
            <p className="docs-nav-title">{group.title}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    aria-current={active === link.id ? "location" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

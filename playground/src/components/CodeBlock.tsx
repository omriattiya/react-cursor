import { memo, useState } from "react";
import { Highlight, themes, type Language } from "prism-react-renderer";
import { Check, Copy } from "lucide-react";
import clsx from "clsx";
import type { Theme } from "../App";

// themes.github is too faint on parchment; darken its token colors to 4.5:1.
const AA_COLORS: Record<string, string> = {
  "#999988": "#63634f",
  "#e3116c": "#b30d55",
  "#36acaa": "#0f6665",
  "#00a4db": "#00617f",
  "#d73a49": "#b31d28",
};
const lightTheme = {
  ...themes.github,
  styles: themes.github.styles.map(({ types, style }) => ({
    types,
    style: { ...style, color: style.color && (AA_COLORS[style.color] ?? style.color) },
  })),
};

// oneDark's comment grey is 3.3:1 on the inset surface.
const darkTheme = {
  ...themes.oneDark,
  styles: themes.oneDark.styles.map(({ types, style }) => ({
    types,
    style: types.includes("comment") ? { ...style, color: "#8b93a1" } : style,
  })),
};

type CodeBlockProps = {
  code: string;
  label?: string;
  language?: Language;
  theme?: Theme;
  className?: string;
};

export const CodeBlock = memo(function CodeBlock({
  code,
  label,
  language = "tsx",
  theme = "dark",
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const prismTheme = theme === "light" ? lightTheme : darkTheme;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className={clsx("code-block-wrap", className)}>
      <div className="code-block-toolbar">
        {label ? <span className="code-block-label">{label}</span> : <span />}
        <button
          type="button"
          className={clsx("code-block-copy", copied && "copied")}
          onClick={handleCopy}
          title={copied ? "Copied!" : "Copy"}
          aria-label={copied ? "Copied" : "Copy code"}
        >
          <span className="copy-icon-stack" aria-hidden="true">
            <Copy
              size={16}
              strokeWidth={2}
              className={clsx("copy-icon", !copied && "is-visible")}
            />
            <Check
              size={16}
              strokeWidth={2.25}
              className={clsx("copy-icon is-check", copied && "is-visible")}
            />
          </span>
          <span className={clsx("copy-label", copied && "is-visible")}>Copied</span>
        </button>
      </div>
      <Highlight theme={prismTheme} code={code.trimEnd()} language={language}>
        {({ className: preClass, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className={clsx("code-block", preClass)}
            style={{ ...style, background: "transparent" }}
            tabIndex={0}
            aria-label={label ? `${label} code` : "Code"}
          >
            <code>
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))}
            </code>
          </pre>
        )}
      </Highlight>
    </div>
  );
});

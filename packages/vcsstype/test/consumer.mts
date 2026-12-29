import type * as CSS from "csstype";
import type { CSSProperties, ComponentProps } from "react";
import type {
  CSSPropertiesWithMultiValues,
  CSSObject,
} from "vemotion-serialize";
import type { SxProps, CSSPseudoSelectorProps } from "vmui-system";

const heading: CSSProperties = {
  fontWeight: 700,
  whiteSpace: "nowrap",
  fontSize: "1rem",
  textAlign: "left",
  border: "1px solid #ccc",
  padding: "6px 12px",
  verticalAlign: "middle",
};
const score: ComponentProps<"td">["style"] = {
  ...heading,
  textAlign: "center",
  minHeight: 0,
  opacity: 0.75,
};
const tile: ComponentProps<"div">["style"] = {
  display: "grid",
  gridTemplateColumns: "1fr 2fr",
  gridColumn: 2,
  gap: 8,
  aspectRatio: "4 / 3",
  transform: "rotate(12deg)",
  transformOrigin: "0 0 0",
  pointerEvents: "none",
  zIndex: 4,
};
const icon: ComponentProps<"svg">["style"] = {
  strokeWidth: 2,
  fill: "none",
  strokeLinecap: "round",
};
const motion: CSS.Properties<number, number> = {
  marginBlockStart: 2,
  borderInlineEndWidth: 3,
  transitionDelay: 150,
  animationDuration: 1000,
};
const hyphen: CSS.PropertiesHyphenFallback = {
  "background-color": ["#123", "var(--accent)"],
  "-webkit-user-select": "none",
  "border-top-left-radius": "4px",
  "-ms-user-select": "text",
};
const stack: CSSPropertiesWithMultiValues = {
  display: ["flex", "grid"],
  color: ["black", "var(--ink)"] as const,
};
const card: CSSObject = {
  padding: 4,
  ":hover": { color: "crimson" },
  "&[aria-selected]": { fontWeight: 600 },
};
const title: CSS.AtRule.FontFace = {
  fontFamily: "Example",
  fontDisplay: "swap",
  src: "local(Example)",
};
const style: CSSPseudoSelectorProps<{ ink: string }> = {
  ":focus-visible": (theme) => ({ color: theme.ink }),
  "::before": { content: '"*"' },
};
const nav: SxProps<{ accent: string }> = (theme) => ({
  color: theme.accent,
  px: 1,
  "&:hover": { opacity: 0.8 },
});
const variable: CSSProperties & { "--category-color": string } = {
  "--category-color": "red",
  backgroundColor: "var(--category-color)",
};

// @ts-expect-error No arbitrary keys in React styles.
const typo: CSSProperties = { backgrounColor: "red" };
// @ts-expect-error Only CSS placement keywords are allowed.
const badPosition: CSSProperties = { position: "sideways" };
// @ts-expect-error A React style is a single value, not an Emotion fallback list.
const badArray: CSSProperties = { color: ["red", "blue"] };
// @ts-expect-error Default lengths need units for nonzero numbers.
const badUnit: CSS.Properties = { padding: 8 };
// @ts-expect-error Width and time parameters are independent.
const badTime: CSS.Properties<number> = { animationDuration: 150 };
// @ts-expect-error Typos in selectors are not accepted by the pseudo map.
const badKey: CSS.Pseudos = ":focussed";
// @ts-expect-error A fallback cannot mix in non-color data.
const invalidFallback: CSS.PropertiesFallback = { color: ["red", false] };
// @ts-expect-error Hyphenated properties do not accept camel case.
const badSpelling: CSS.PropertiesHyphen = { marginTop: 0 };

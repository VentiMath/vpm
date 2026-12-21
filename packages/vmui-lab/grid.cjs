"use strict";
const React = require("react");
const { slots, root } = require("./shared.cjs");
const { observe } = require("./layout.cjs");
const api = slots("Masonry");

function responsive(theme, styles, name, input, format) {
  if (input == null) return;
  if (typeof input !== "object") {
    styles[name] = format(input);
    return;
  }
  const bp = theme.breakpoints;
  bp.keys.forEach((key, index) => {
    const value = Array.isArray(input) ? input[index] : input[key];
    if (value == null) return;
    (styles[bp.up(key)] ??= {})[name] = format(value);
  });
}
const Grid = root("Masonry", "div", ({ theme, ownerState: s }) => {
  const styles = {
    display: "flex",
    flexFlow: "column wrap",
    alignContent: "flex-start",
    width: "100%",
    "--vmui-columns": "4",
    "--vmui-gap": theme.spacing(1),
    margin: "calc(var(--vmui-gap) / -2)",
    "& > :not(style):not([data-class='line-break'])": {
      width: "calc(100% / var(--vmui-columns) - var(--vmui-gap))",
      margin: "calc(var(--vmui-gap) / 2)",
    },
  };
  const count = (value) => {
    const n = Number(value);
    return Number.isSafeInteger(n) && n > 0 ? String(n) : "1";
  };
  const space = (value) => theme.spacing(Number(value));
  if (s.initial) {
    styles.height = s.defaultHeight;
    styles["--vmui-columns"] = count(s.defaultColumns);
    styles["--vmui-gap"] = space(s.defaultSpacing);
    for (let i = 0; i < s.initial; i++) {
      styles["& > :nth-child(" + s.defaultColumns + "n+" + (i + 1) + ")"] = {
        order: i + 1,
      };
    }
  } else {
    responsive(theme, styles, "--vmui-columns", s.columns, count);
    responsive(theme, styles, "--vmui-gap", s.spacing, space);
  }
  return styles;
});
// Each server column generates one CSS rule and a spacer. Bound that work before allocating.
const validDefaults = (n) => Number.isSafeInteger(n) && n > 0 && n <= 1024;
const useLayout =
  typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;
const Masonry = React.forwardRef(function Masonry(input, ref) {
  const p = api.defaults(input);
  const {
    children,
    classes,
    className,
    component = "div",
    columns = 4,
    spacing = 1,
    defaultColumns,
    defaultHeight,
    defaultSpacing,
    sequential = false,
    style,
    ...rest
  } = p;
  const node = React.useRef(null);
  React.useImperativeHandle(ref, () => node.current, [component]);
  const [size, setSize] = React.useState(null);
  useLayout(
    () =>
      observe(node.current, sequential, (height, breaks) => {
        setSize((previous) =>
          previous?.height === height && previous.breaks === breaks
            ? previous
            : { height, breaks },
        );
      }),
    [component, sequential],
  );
  const initial =
    !size &&
    defaultHeight != null &&
    defaultSpacing != null &&
    validDefaults(defaultColumns)
      ? defaultColumns
      : 0;
  const breaks = size?.breaks ?? Math.max(0, initial - 1);
  const height = size?.height;
  return React.createElement(
    Grid,
    {
      ...rest,
      as: component,
      ref: node,
      ownerState: { ...p, columns, spacing, initial, sequential, labSlots: [] },
      style: height == null ? style : { height, ...style },
      className: api.classes(p),
    },
    children,
    Array.from({ length: breaks }, (_, i) =>
      React.createElement("span", {
        key: i,
        "data-class": "line-break",
        style: {
          flexBasis: "100%",
          width: 0,
          margin: 0,
          padding: 0,
          order: i + 1,
        },
      }),
    ),
  );
});
module.exports = { Masonry, ...api.exports };

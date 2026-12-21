"use strict";
const { createElement: h, forwardRef, isValidElement } = require("react");

// Build reusable children once, before any instance has a color or a size.
function shape(part, key) {
  if (typeof part === "string") return h("path", { key, d: part });
  if (part.length === 3) {
    const [cx, cy, r] = part;
    return h("circle", { key, cx, cy, r });
  }
  const [x, y, width, height, rx] = part;
  return h("rect", { key, x, y, width, height, rx });
}

function hasTitle(child) {
  if (Array.isArray(child)) return child.some(hasTitle);
  return (
    isValidElement(child) && (child.type === "title" || child.type === "desc")
  );
}

function decorative(props, children) {
  if (props.role != null || props.title != null || hasTitle(children))
    return false;
  for (const key in props) {
    if (key.startsWith("aria-") && props[key] != null) return false;
  }
  return true;
}

function scale(width, size) {
  // Absolute scaling is only meaningful when the viewport has a known size.
  const units = Number(size);
  const scaled = (Number(width) * 24) / units;
  return units > 0 && Number.isFinite(units) && Number.isFinite(scaled)
    ? scaled
    : width;
}

module.exports = function draw(displayName, tokens, ...parts) {
  const classes = "lucide lucide-" + tokens.replaceAll(" ", " lucide-");
  const geometry = parts.map(shape);
  const Icon = forwardRef(function Glyph(
    {
      size = 24,
      color = "currentColor",
      strokeWidth = 2,
      absoluteStrokeWidth = false,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const names = className
      ? [...new Set((classes + " " + className).trim().split(/\s+/))].join(" ")
      : classes;
    return h(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        ref,
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: color,
        strokeWidth: absoluteStrokeWidth
          ? scale(strokeWidth, props.width ?? size)
          : strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: names,
        "aria-hidden": decorative(props, children) ? true : undefined,
        ...props,
      },
      geometry,
      children,
    );
  });
  Icon.displayName = displayName;
  return Icon;
};

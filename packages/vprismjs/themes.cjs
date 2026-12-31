"use strict";
// Strings are opt-in for the reader's existing style element. Keep imports
// free of document access so server rendering and print windows work too.
function sheet(
  background,
  foreground,
  muted,
  keyword,
  string,
  property,
  number,
) {
  const block = ':is(pre,code)[class*="language-"]';
  return `${block} { background-color: ${background}; color: ${foreground}; }
${block} .token { color: ${foreground}; }
${block} .token:is(.comment,.prolog,.doctype,.cdata) { color: ${muted}; }
${block} .token:is(.keyword,.boolean,.atrule,.tag,.deleted) { color: ${keyword}; }
${block} .token:is(.string,.attr-value,.inserted,.char,.regex) { color: ${string}; }
${block} .token:is(.property,.attr-name,.function,.class-name,.selector) { color: ${property}; }
${block} .token:is(.number,.constant,.symbol,.variable) { color: ${number}; }
@media (forced-colors: active) {
  ${block}, ${block} .token { background-color: Canvas; color: CanvasText; }
}`;
}

exports.lightTheme = sheet(
  "#fbfcff",
  "#17243b",
  "#52637a",
  "#863794",
  "#12644c",
  "#1f519f",
  "#9c3d15",
);
exports.darkTheme = sheet(
  "#151d2b",
  "#e7edf7",
  "#a5b3ca",
  "#e2abff",
  "#6ce4b4",
  "#8dc3ff",
  "#ffbc87",
);

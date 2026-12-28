import {
  getModuleName,
  buildDynamicImport,
  wrapInterop,
  type HelperPath,
} from "vbabel-helper-module-transforms";
const name: string | null = getModuleName(
  { filename: "page.js" },
  { moduleIds: true },
);
buildDynamicImport(
  { type: "ImportExpression", source: { type: "StringLiteral", value: "app" } },
  true,
  false,
  (s) => s,
);
declare const p: HelperPath;
// @ts-expect-error unsupported mode
wrapInterop(p, { type: "Identifier" }, "wildcard");

import React = require("./index");
export import JSX = React.JSX;
export const Fragment: typeof React.Fragment;
export function jsxDEV(
  type: React.JSX.ElementType,
  props: unknown,
  key: React.Key | undefined,
  isStaticChildren: boolean,
  source?: { fileName: string; lineNumber: number; columnNumber?: number },
  self?: unknown,
): React.ReactElement;

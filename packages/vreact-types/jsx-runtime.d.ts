import React = require("./index");
export import JSX = React.JSX;
export const Fragment: typeof React.Fragment;
export function jsx(
  type: React.JSX.ElementType,
  props: unknown,
  key?: React.Key,
): React.ReactElement;
export const jsxs: typeof jsx;

import react, { type Options } from "vvitejs-plugin-react";
import "vvitejs-plugin-react/preamble";
const options: Options = {
  jsxImportSource: "vemotion-react",
  refreshExclude: [/vendor/, "**/*.test.tsx"],
};
const plugins: { name: string; enforce?: "pre" | "post" }[] = react(options);
const script: string = react.preambleCode;

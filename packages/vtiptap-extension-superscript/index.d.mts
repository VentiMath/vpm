// Generated from scripts/tiptap-marks-conformance/generate.cjs
import type { Mark } from "@tiptap/core";
export interface SuperscriptExtensionOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    superscript: {
      setSuperscript: () => ReturnType;
      toggleSuperscript: () => ReturnType;
      unsetSuperscript: () => ReturnType;
    };
  }
}
export declare const Superscript: Mark<SuperscriptExtensionOptions>;
export default Superscript;

// Generated from scripts/tiptap-marks-conformance/generate.cjs
import type { Mark } from "@tiptap/core";
export interface SubscriptExtensionOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    subscript: {
      setSubscript: () => ReturnType;
      toggleSubscript: () => ReturnType;
      unsetSubscript: () => ReturnType;
    };
  }
}
export declare const Subscript: Mark<SubscriptExtensionOptions>;
export default Subscript;

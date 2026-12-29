import type { Mark } from "@tiptap/core";
export interface UnderlineOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    underline: {
      setUnderline: () => ReturnType;
      toggleUnderline: () => ReturnType;
      unsetUnderline: () => ReturnType;
    };
  }
}
export declare const Underline: Mark<UnderlineOptions>;
export default Underline;

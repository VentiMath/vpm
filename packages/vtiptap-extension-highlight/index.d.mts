import type { Mark } from "@tiptap/core";
export interface HighlightOptions {
  multicolor: boolean;
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    highlight: {
      setHighlight: (attributes?: { color: string }) => ReturnType;
      toggleHighlight: (attributes?: { color: string }) => ReturnType;
      unsetHighlight: () => ReturnType;
    };
  }
}
export declare const inputRegex: RegExp;
export declare const pasteRegex: RegExp;
export declare const Highlight: Mark<HighlightOptions>;
export default Highlight;

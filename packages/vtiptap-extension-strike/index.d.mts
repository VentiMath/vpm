import type { Mark } from "@tiptap/core";
export interface StrikeOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    strike: {
      setStrike: () => ReturnType;
      toggleStrike: () => ReturnType;
      unsetStrike: () => ReturnType;
    };
  }
}
export declare const Strike: Mark<StrikeOptions>;
export default Strike;
export declare const inputRegex: RegExp;
export declare const pasteRegex: RegExp;

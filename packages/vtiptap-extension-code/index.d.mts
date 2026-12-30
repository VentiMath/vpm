import type { Mark, InputRuleMatch, PasteRuleMatch } from "@tiptap/core";
export interface CodeOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    code: {
      setCode: () => ReturnType;
      toggleCode: () => ReturnType;
      unsetCode: () => ReturnType;
    };
  }
}
export declare const Code: Mark<CodeOptions>;
export default Code;
export declare const inputRegex: RegExp;
export declare const pasteRegex: RegExp;
export declare function inputRegexMatch(text: string): InputRuleMatch | null;
export declare function pasteRegexMatch(text: string): PasteRuleMatch[];

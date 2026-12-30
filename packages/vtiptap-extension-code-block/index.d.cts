import type { Node } from "@tiptap/core";
export interface CodeBlockOptions {
  HTMLAttributes: Record<string, unknown>;
  languageClassPrefix: string | null | undefined;
  defaultLanguage: string | null | undefined;
  exitOnArrowDown: boolean | null | undefined;
  exitOnArrowUp: boolean | null | undefined;
  exitOnTripleEnter: boolean | null | undefined;
  enableTabIndentation: boolean | null | undefined;
  tabSize: number | null | undefined;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    codeBlock: {
      setCodeBlock: (attributes?: { language: string }) => ReturnType;
      toggleCodeBlock: (attributes?: { language: string }) => ReturnType;
    };
  }
}
export declare const CodeBlock: Node<CodeBlockOptions>;
export declare const backtickInputRegex: RegExp;
export declare const tildeInputRegex: RegExp;
export default CodeBlock;

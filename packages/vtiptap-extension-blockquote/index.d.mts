import type { Node } from "@tiptap/core";
export interface BlockquoteOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockQuote: {
      setBlockquote: () => ReturnType;
      toggleBlockquote: () => ReturnType;
      unsetBlockquote: () => ReturnType;
    };
  }
}
export declare const Blockquote: Node<BlockquoteOptions>;
export declare const inputRegex: RegExp;
export default Blockquote;

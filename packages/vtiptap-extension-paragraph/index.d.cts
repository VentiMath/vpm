import type { Node } from "@tiptap/core";
export interface ParagraphOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    paragraph: { setParagraph: () => ReturnType };
  }
}
export declare const Paragraph: Node<ParagraphOptions>;
export default Paragraph;

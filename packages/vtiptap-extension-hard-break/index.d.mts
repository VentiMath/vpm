import type { Node } from "@tiptap/core";
export interface HardBreakOptions {
  keepMarks: boolean;
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    hardBreak: { setHardBreak: () => ReturnType };
  }
}
export declare const HardBreak: Node<HardBreakOptions>;
export default HardBreak;

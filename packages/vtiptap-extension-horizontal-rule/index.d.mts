import type { Node } from "@tiptap/core";
export interface HorizontalRuleOptions {
  HTMLAttributes: Record<string, unknown>;
  nextNodeType: string;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    horizontalRule: { setHorizontalRule: () => ReturnType };
  }
}
export declare const HorizontalRule: Node<HorizontalRuleOptions>;
export default HorizontalRule;

import type { Node } from "@tiptap/core";
export type Level = 1 | 2 | 3 | 4 | 5 | 6;
export interface HeadingOptions {
  levels: Level[];
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    heading: {
      setHeading: (attrs: { level: Level }) => ReturnType;
      toggleHeading: (attrs: { level: Level }) => ReturnType;
    };
  }
}
export declare const Heading: Node<HeadingOptions>;
export default Heading;

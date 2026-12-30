import type { Extension } from "@tiptap/core";
export interface TextAlignOptions {
  types: string[];
  alignments: string[];
  defaultAlignment: string | null;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    textAlign: {
      setTextAlign: (alignment: string) => ReturnType;
      unsetTextAlign: () => ReturnType;
      toggleTextAlign: (alignment: string) => ReturnType;
    };
  }
}
export declare const TextAlign: Extension<TextAlignOptions>;
export default TextAlign;

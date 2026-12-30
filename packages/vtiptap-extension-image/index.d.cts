import type { Node } from "@tiptap/core";
export interface ImageOptions {
  inline: boolean;
  allowBase64: boolean;
  HTMLAttributes: Record<string, unknown>;
  resize?: false;
}
export interface SetImageOptions {
  src: string;
  alt?: string;
  title?: string;
  width?: number;
  height?: number;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    image: { setImage: (attrs: SetImageOptions) => ReturnType };
  }
}
export declare const Image: Node<ImageOptions>;
export declare const inputRegex: RegExp;
export default Image;

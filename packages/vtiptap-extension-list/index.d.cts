import type { Node, Extension, JSONContent } from "@tiptap/core";
export interface BulletListOptions {
  itemTypeName: string;
  HTMLAttributes: Record<string, unknown>;
  keepMarks: boolean;
  keepAttributes: boolean;
}
export type OrderedListOptions = BulletListOptions;
export interface ListItemOptions {
  HTMLAttributes: Record<string, unknown>;
  bulletListTypeName: string;
  orderedListTypeName: string;
}
export interface ListKeymapOptions {
  listTypes: Array<{ itemName: string; wrapperNames: string[] }>;
}
export declare const BulletList: Node<BulletListOptions>,
  OrderedList: Node<OrderedListOptions>,
  ListItem: Node<ListItemOptions>,
  ListKeymap: Extension<ListKeymapOptions>;
export declare const orderedListInputRegex: RegExp,
  bulletListInputRegex: RegExp;
export declare function parsePlainTextOrderedListPaste(
  text: string,
): JSONContent | null;
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    bulletList: { toggleBulletList: () => ReturnType };
    orderedList: { toggleOrderedList: () => ReturnType };
  }
}

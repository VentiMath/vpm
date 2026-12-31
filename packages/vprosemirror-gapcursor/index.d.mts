import {
  Selection,
  type Plugin,
  type SelectionBookmark,
} from "@tiptap/pm/state";
import type { ResolvedPos, Node, Slice } from "@tiptap/pm/model";
import type { Mappable } from "@tiptap/pm/transform";
export declare class GapCursor extends Selection {
  constructor(position: ResolvedPos);
  map(doc: Node, mapping: Mappable): Selection;
  content(): Slice;
  eq(other: Selection): boolean;
  toJSON(): { type: "gapcursor"; pos: number };
  getBookmark(): SelectionBookmark;
  static valid(position: ResolvedPos): boolean;
  static fromJSON(doc: Node, json: unknown): GapCursor;
  static findGapCursorFrom(
    position: ResolvedPos,
    direction: number,
    move?: boolean,
  ): ResolvedPos | null;
}
export declare function gapCursor(): Plugin;

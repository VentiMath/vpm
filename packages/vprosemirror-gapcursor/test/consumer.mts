import { GapCursor, gapCursor } from "vprosemirror-gapcursor";
import type { ResolvedPos } from "@tiptap/pm/model";
import type { Selection, Plugin } from "@tiptap/pm/state";
function cursor(at: ResolvedPos): Selection | null {
  const candidate = GapCursor.findGapCursorFrom(at, 1);
  return candidate && new GapCursor(candidate);
}
const plugin: Plugin = gapCursor();

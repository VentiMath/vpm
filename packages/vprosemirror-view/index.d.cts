import type { Node as DocumentNode, Mark } from "vprosemirror-model";
import type { Mapping } from "vprosemirror-transform";

export type WidgetConstructor =
  | globalThis.Node
  | ((view: EditorView, getPos: () => number | undefined) => globalThis.Node);
export interface DecorationAttrs {
  nodeName?: string;
  class?: string;
  style?: string;
  [attribute: string]: string | undefined;
}
export interface WidgetSpec {
  side?: number;
  relaxedSide?: boolean;
  marks?: readonly Mark[];
  stopEvent?: (event: Event) => boolean;
  ignoreSelection?: boolean;
  key?: string;
  destroy?: (node: globalThis.Node) => void;
  [key: string]: any;
}
export interface InlineSpec {
  inclusiveStart?: boolean;
  inclusiveEnd?: boolean;
  [key: string]: any;
}
export declare class Decoration {
  private constructor();
  readonly from: number;
  readonly to: number;
  readonly spec: any;
  static widget(
    pos: number,
    toDOM: WidgetConstructor,
    spec?: WidgetSpec,
  ): Decoration;
  static inline(
    from: number,
    to: number,
    attrs: DecorationAttrs,
    spec?: InlineSpec,
  ): Decoration;
  static node(
    from: number,
    to: number,
    attrs: DecorationAttrs,
    spec?: any,
  ): Decoration;
}
export interface DecorationSource {
  map(mapping: Mapping, doc: DocumentNode): DecorationSource;
  forChild(offset: number, child: DocumentNode): DecorationSource;
  forEachSet(callback: (set: DecorationSet) => void): void;
}
export declare class DecorationSet implements DecorationSource {
  private constructor();
  /** Unlike upstream, input arrays are retained unchanged. */
  static create(
    doc: DocumentNode,
    decorations: readonly Decoration[],
  ): DecorationSet;
  static readonly empty: DecorationSet;
  find(
    start?: number,
    end?: number,
    predicate?: (spec: any) => boolean,
  ): Decoration[];
  map(
    mapping: Mapping,
    doc: DocumentNode,
    options?: { onRemove?: (spec: any) => void },
  ): DecorationSet;
  add(doc: DocumentNode, decorations: readonly Decoration[]): DecorationSet;
  remove(decorations: readonly Decoration[]): DecorationSet;
  forChild(offset: number, child: DocumentNode): DecorationSource;
  forEachSet(callback: (set: DecorationSet) => void): void;
}
import type {
  EditorState,
  Plugin,
  Selection,
  Transaction,
} from "vprosemirror-state";
import type {
  ResolvedPos,
  Slice,
  DOMParser,
  DOMSerializer,
} from "vprosemirror-model";
export type ViewMutationRecord =
  | MutationRecord
  | { type: "selection"; target: globalThis.Node };
export interface NodeView {
  dom: globalThis.Node;
  contentDOM?: HTMLElement | null;
  update?(
    node: DocumentNode,
    decorations: readonly Decoration[],
    inner: DecorationSource,
  ): boolean;
  destroy?(): void;
  selectNode?(): void;
  deselectNode?(): void;
  stopEvent?(event: Event): boolean;
  ignoreMutation?(mutation: ViewMutationRecord): boolean;
}
export type NodeViewConstructor = (
  node: DocumentNode,
  view: EditorView,
  getPos: () => number | undefined,
  decorations: readonly Decoration[],
  inner: DecorationSource,
) => NodeView;
type Handler<T, E> = (this: T, view: EditorView, event: E) => boolean | void;
type Attrs = Record<string, string>;
export interface EditorProps<T = unknown> {
  editable?: (this: T, state: EditorState) => boolean;
  attributes?: Attrs | ((this: T, state: EditorState) => Attrs);
  decorations?: (
    this: T,
    state: EditorState,
  ) => DecorationSource | null | undefined;
  nodeViews?: Record<string, NodeViewConstructor>;
  handleDOMEvents?: {
    [K in keyof HTMLElementEventMap]?: Handler<T, HTMLElementEventMap[K]>;
  };
  handleKeyDown?: Handler<T, KeyboardEvent>;
  handleKeyPress?: Handler<T, KeyboardEvent>;
  handleClick?(
    this: T,
    view: EditorView,
    pos: number,
    event: MouseEvent,
  ): boolean | void;
  handleDoubleClick?(
    this: T,
    view: EditorView,
    pos: number,
    event: MouseEvent,
  ): boolean | void;
  handlePaste?(
    this: T,
    view: EditorView,
    event: ClipboardEvent,
    slice: Slice,
  ): boolean | void;
  handleDrop?(
    this: T,
    view: EditorView,
    event: DragEvent,
    slice: Slice,
    moved: boolean,
  ): boolean | void;
  handleTextInput?(
    this: T,
    view: EditorView,
    from: number,
    to: number,
    text: string,
    insert: () => Transaction,
  ): boolean | void;
  handleScrollToSelection?(this: T, view: EditorView): boolean | void;
  createSelectionBetween?(
    this: T,
    view: EditorView,
    a: ResolvedPos,
    b: ResolvedPos,
  ): Selection | null;
  domParser?: DOMParser;
  clipboardParser?: DOMParser;
  clipboardSerializer?: DOMSerializer;
  clipboardTextParser?(
    text: string,
    context: ResolvedPos,
    plain: boolean,
    view: EditorView,
  ): Slice;
  clipboardTextSerializer?(slice: Slice, view: EditorView): string;
  transformPastedHTML?(html: string, view: EditorView): string;
  transformPastedText?(text: string, plain: boolean, view: EditorView): string;
  transformPasted?(slice: Slice, view: EditorView, plain: boolean): Slice;
  transformCopied?(slice: Slice, view: EditorView): Slice;
}
export interface DirectEditorProps extends EditorProps {
  state: EditorState;
  plugins?: readonly Plugin[];
  dispatchTransaction?(this: EditorView, tr: Transaction): void;
}
export declare class EditorView {
  constructor(
    place:
      | globalThis.Node
      | ((element: HTMLElement) => void)
      | { mount: HTMLElement }
      | null,
    props: DirectEditorProps,
  );
  readonly dom: HTMLElement;
  readonly root: Document | ShadowRoot;
  readonly props: DirectEditorProps;
  readonly state: EditorState;
  readonly isDestroyed: boolean;
  readonly editable: boolean;
  readonly composing: boolean;
  dragging: null | { slice: Slice; move: boolean };
  update(props: DirectEditorProps): void;
  setProps(props: Partial<DirectEditorProps>): void;
  updateState(state: EditorState): void;
  updateRoot(): void;
  dispatch(tr: Transaction): void;
  dispatchEvent(event: Event): void;
  hasFocus(): boolean;
  focus(): void;
  destroy(): void;
  someProp<K extends keyof EditorProps>(name: K): EditorProps[K];
  someProp<K extends keyof EditorProps, R>(
    name: K,
    fn: (prop: NonNullable<EditorProps[K]>) => R,
  ): R | undefined;
  posAtDOM(node: globalThis.Node, offset: number, bias?: number): number;
  domAtPos(
    pos: number,
    side?: number,
  ): { node: globalThis.Node; offset: number };
  nodeDOM(pos: number): globalThis.Node | null;
  posAtCoords(point: {
    left: number;
    top: number;
  }): { pos: number; inside: number } | null;
  coordsAtPos(
    pos: number,
    side?: number,
  ): { left: number; right: number; top: number; bottom: number };
  endOfTextblock(
    direction: "up" | "down" | "left" | "right" | "backward" | "forward",
    state?: EditorState,
  ): boolean;
  pasteHTML(html: string, event?: ClipboardEvent): boolean;
  pasteText(text: string, event?: ClipboardEvent): boolean;
  serializeForClipboard(slice: Slice): {
    dom: HTMLElement;
    text: string;
    slice: Slice;
  };
}

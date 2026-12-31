import type {
  Node as PMNode,
  Schema,
  ResolvedPos,
  MarkType,
  DOMOutputSpec,
  TagParseRule,
  StyleParseRule,
  Attrs,
} from "@tiptap/pm/model";
import type {
  EditorState,
  Plugin,
  Transaction,
  NodeSelection,
  Selection,
} from "@tiptap/pm/state";
import type {
  EditorView,
  NodeView,
  Decoration,
  DecorationSource,
  EditorProps,
} from "@tiptap/pm/view";
export interface JSONContent {
  type?: string;
  attrs?: Record<string, any>;
  text?: string;
  content?: JSONContent[];
  marks?: { type: string; attrs?: Attrs }[];
}
export type Content = string | JSONContent | JSONContent[] | PMNode;
export type InputRuleMatch = {
  text: string;
  index: number;
  replaceWith?: string;
  data?: unknown;
};
export type PasteRuleMatch = InputRuleMatch;
export class InputRule {
  constructor(options: {
    find: RegExp;
    handler: (
      arg: CommandProps & { range: Range; match: RegExpMatchArray },
    ) => void | null;
  });
}
export type Range = { from: number; to: number };
export type ParentConfig<T> = { [K in keyof T]?: T[K] };
export interface CommandProps {
  editor: Editor;
  state: EditorState;
  tr: Transaction;
  view: EditorView;
  commands: SingleCommands;
  chain: () => ChainedCommands;
  can: () => CanCommands;
  dispatch?: (tr: Transaction) => void;
}
export type Command = (props: CommandProps) => boolean;
export interface Commands<ReturnType> {
  base: {
    focus(
      position?: number | boolean | "start" | "end" | null,
      options?: { scrollIntoView?: boolean },
    ): ReturnType;
    blur(): ReturnType;
    setContent(content: Content, opts?: { emitUpdate?: boolean }): ReturnType;
    clearContent(emitUpdate?: boolean): ReturnType;
    insertContent(
      content: Content,
      opts?: { updateSelection?: boolean },
    ): ReturnType;
    insertContentAt(
      position: number | Range,
      content: Content,
      opts?: { updateSelection?: boolean },
    ): ReturnType;
    deleteRange(range: Range): ReturnType;
    deleteSelection(): ReturnType;
    setMeta(key: string, value: unknown): ReturnType;
    setTextSelection(pos: number | Range): ReturnType;
    setNodeSelection(pos: number): ReturnType;
    selectAll(): ReturnType;
    setMark(name: string, attrs?: Attrs): ReturnType;
    toggleMark(
      name: string,
      attrs?: Attrs,
      opts?: { extendEmptyMarkRange?: boolean },
    ): ReturnType;
    unsetMark(
      name: string,
      opts?: { extendEmptyMarkRange?: boolean },
    ): ReturnType;
    extendMarkRange(name: string, attrs?: Attrs): ReturnType;
    toggleNode(type: string, alternate: string, attrs?: Attrs): ReturnType;
    toggleWrap(type: string, attrs?: Attrs): ReturnType;
    toggleList(
      type: string,
      item: string,
      keepMarks?: boolean,
      attrs?: Attrs,
    ): ReturnType;
    setNode(type: string, attrs?: Attrs): ReturnType;
    updateAttributes(type: string, attrs: Attrs): ReturnType;
    resetAttributes(type: string, keys: string | string[]): ReturnType;
    splitListItem(type: string): ReturnType;
    sinkListItem(type: string): ReturnType;
    liftListItem(type: string): ReturnType;
    wrapIn(type: string, attrs?: Attrs): ReturnType;
    lift(type?: string): ReturnType;
    command(fn: Command): ReturnType;
    undoInputRule(): ReturnType;
    exitCode(): ReturnType;
  };
}
type Together<T> = (T extends unknown ? (x: T) => void : never) extends (
  x: infer R,
) => void
  ? R
  : never;
export type SingleCommands = Together<
  Commands<boolean>[keyof Commands<boolean>]
>;
export type ChainedCommands = {
  [K in keyof SingleCommands]: SingleCommands[K] extends (
    ...args: infer P
  ) => unknown
    ? (...args: P) => ChainedCommands
    : never;
} & { run(): boolean };
export type CanCommands = SingleCommands & { chain(): ChainedCommands };
export interface NodeViewProps {
  node: PMNode;
  view: EditorView;
  editor: Editor;
  extension: Node<any>;
  selected: boolean;
  getPos: () => number | undefined;
  updateAttributes: (attrs: Attrs) => void;
  deleteNode: () => void;
  decorations: readonly Decoration[];
  innerDecorations: DecorationSource;
  HTMLAttributes: Attrs;
}
export type NodeViewRenderer = (
  props: Omit<NodeViewProps, "selected" | "updateAttributes" | "deleteNode">,
) => NodeView;
type Config<O, S> = {
  name: string;
  group?: string;
  content?: string;
  inline?: boolean;
  atom?: boolean;
  draggable?: boolean;
  selectable?: boolean;
  inclusive?: boolean;
  topNode?: boolean;
  priority?: number;
  addOptions?(): Partial<O>;
  addStorage?(): S;
  addAttributes?(): Record<string, Record<string, unknown>>;
  addCommands?(): Record<string, (...args: any[]) => Command>;
  addKeyboardShortcuts?(): Record<string, (p: { editor: Editor }) => boolean>;
  addProseMirrorPlugins?(): Plugin[];
  addExtensions?(): Extension<any, any>[];
  addNodeView?(): NodeViewRenderer;
  parseHTML?(): Array<TagParseRule | StyleParseRule>;
  renderHTML?(arg: { node: PMNode; HTMLAttributes: Attrs }): DOMOutputSpec;
} & ThisType<{
  editor: Editor;
  name: string;
  storage: S;
  options: O;
  parent?: (...args: any[]) => any;
}>;
export interface NodeConfig<Options = any, Storage = any>
  extends Config<Options, Storage> {}
export class Extension<Options = any, Storage = any> {
  static create<O = any, S = any>(config: Config<O, S>): Extension<O, S>;
  readonly name: string;
  readonly type: string;
  readonly options: Options;
  readonly storage: Storage;
  configure(options?: Partial<Options>): this;
  extend<O = Options, S = Storage>(
    config: Partial<Config<O, S>> &
      ThisType<{
        editor: Editor;
        name: string;
        storage: S;
        options: O;
        parent?: (...args: any[]) => any;
      }>,
  ): this;
}
export class Mark<O = any, S = any> extends Extension<O, S> {}
export class Node<O = any, S = any> extends Extension<O, S> {}
type EventData = { editor: Editor };
type Events = {
  transaction: EventData & {
    transaction: Transaction;
    appendedTransactions: Transaction[];
  };
  selectionUpdate: EventData & { transaction: Transaction };
  update: EventData & { transaction: Transaction };
  focus: EventData & { event: FocusEvent };
  blur: EventData & { event: FocusEvent };
  create: EventData;
  destroy: EventData;
  mount: EventData;
  unmount: EventData;
};
export type EditorOptions = {
  element: HTMLElement | null;
  content: Content;
  editable: boolean;
  extensions: Extension<any, any>[];
  injectCSS?: boolean;
  autofocus?: boolean | "start" | "end" | number;
  editorProps?: EditorProps;
  enableInputRules?: boolean;
  enablePasteRules?: boolean;
} & { [K in keyof Events as `on${Capitalize<K>}`]?: (args: Events[K]) => void };
export class Editor {
  constructor(options?: Partial<EditorOptions>);
  readonly schema: Schema;
  readonly options: EditorOptions;
  readonly view: EditorView;
  readonly state: EditorState;
  readonly extensionManager: {
    extensions: Extension<any, any>[];
    splittableMarks: string[];
  };
  readonly isActive: (typeOrAttrs: string | Attrs, attrs?: Attrs) => boolean;
  readonly isFocused: boolean;
  readonly isInitialized: boolean;
  readonly isEditable: boolean;
  readonly isEmpty: boolean;
  readonly isDestroyed: boolean;
  readonly commands: SingleCommands;
  getText(options?: { blockSeparator?: string }): string;
  getAttributes(name: string): Record<string, any>;
  getJSON(): JSONContent;
  getHTML(): string;
  can(): CanCommands;
  chain(): ChainedCommands;
  on<K extends keyof Events>(name: K, cb: (data: Events[K]) => void): this;
  off<K extends keyof Events>(name: K, cb?: (data: Events[K]) => void): this;
  mount(el: HTMLElement): void;
  unmount(): void;
  destroy(): void;
  setEditable(value: boolean, emitUpdate?: boolean): void;
}
export function getSchema(extensions: Extension[]): Schema;
export function mergeAttributes(...attrs: Attrs[]): Record<string, any>;
export function isNodeSelection(
  s: Selection | undefined | null,
): s is NodeSelection;
export function getMarkRange(
  pos: ResolvedPos,
  type: MarkType,
  attrs?: Attrs,
): Range | undefined;
export function isActive(
  state: EditorState,
  name: string | null,
  attrs?: Attrs,
): boolean;
export function callOrReturn<T>(v: T | (() => T)): T;
export function getExtensionField(
  ext: Extension,
  key: string,
  context: object,
): unknown;
type RuleOptions = {
  find: RegExp | ((text: string) => InputRuleMatch | PasteRuleMatch[] | null);
  type?: unknown;
  getAttributes?: unknown;
  replace?: string;
};
export function markInputRule(opts: RuleOptions): InputRule;
export {
  markInputRule as textInputRule,
  markInputRule as textblockTypeInputRule,
  markInputRule as wrappingInputRule,
  markInputRule as nodeInputRule,
  markInputRule as markPasteRule,
};

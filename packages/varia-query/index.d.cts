export type ARIARole =
  | "command"
  | "composite"
  | "input"
  | "landmark"
  | "range"
  | "roletype"
  | "section"
  | "sectionhead"
  | "select"
  | "structure"
  | "widget"
  | "window"
  | "alert"
  | "alertdialog"
  | "application"
  | "article"
  | "banner"
  | "blockquote"
  | "button"
  | "caption"
  | "cell"
  | "checkbox"
  | "code"
  | "columnheader"
  | "combobox"
  | "complementary"
  | "contentinfo"
  | "definition"
  | "deletion"
  | "dialog"
  | "directory"
  | "document"
  | "emphasis"
  | "feed"
  | "figure"
  | "form"
  | "generic"
  | "grid"
  | "gridcell"
  | "group"
  | "heading"
  | "img"
  | "insertion"
  | "link"
  | "list"
  | "listbox"
  | "listitem"
  | "log"
  | "main"
  | "mark"
  | "marquee"
  | "math"
  | "menu"
  | "menubar"
  | "menuitem"
  | "menuitemcheckbox"
  | "menuitemradio"
  | "meter"
  | "navigation"
  | "none"
  | "note"
  | "option"
  | "paragraph"
  | "presentation"
  | "progressbar"
  | "radio"
  | "radiogroup"
  | "region"
  | "row"
  | "rowgroup"
  | "rowheader"
  | "scrollbar"
  | "search"
  | "searchbox"
  | "separator"
  | "slider"
  | "spinbutton"
  | "status"
  | "strong"
  | "subscript"
  | "superscript"
  | "switch"
  | "tab"
  | "table"
  | "tablist"
  | "tabpanel"
  | "term"
  | "textbox"
  | "time"
  | "timer"
  | "toolbar"
  | "tooltip"
  | "tree"
  | "treegrid"
  | "treeitem"
  | "graphics-document"
  | "graphics-object"
  | "graphics-symbol"
  | `doc-${
      | "abstract"
      | "acknowledgments"
      | "afterword"
      | "appendix"
      | "backlink"
      | "biblioentry"
      | "bibliography"
      | "biblioref"
      | "chapter"
      | "colophon"
      | "conclusion"
      | "cover"
      | "credit"
      | "credits"
      | "dedication"
      | "endnote"
      | "endnotes"
      | "epigraph"
      | "epilogue"
      | "errata"
      | "example"
      | "footnote"
      | "foreword"
      | "glossary"
      | "glossref"
      | "index"
      | "introduction"
      | "noteref"
      | "notice"
      | "pagebreak"
      | "pagefooter"
      | "pageheader"
      | "pagelist"
      | "part"
      | "preface"
      | "prologue"
      | "pullquote"
      | "qna"
      | "subtitle"
      | "tip"
      | "toc"}`;

export interface Attribute {
  readonly name: string;
  readonly value?: string;
  readonly constraints?: readonly string[];
}
export interface ElementConcept {
  readonly name: string;
  readonly attributes?: readonly Attribute[];
  readonly constraints?: readonly string[];
}
export interface Role {
  readonly abstract: boolean;
  readonly props: Readonly<Partial<Record<`aria-${string}`, string | null>>>;
}
export interface QueryIndex<K, V, Input = K> extends Iterable<[K, V]> {
  get(key: Input): V | undefined;
  has(key: Input): boolean;
  keys(): K[];
  values(): V[];
  entries(): [K, V][];
  forEach(
    callback: (value: V, key: K, entries: [K, V][]) => void,
    receiver?: unknown,
  ): void;
}
export declare const roles: QueryIndex<ARIARole, Role, string>;
export declare const roleElements: QueryIndex<
  ARIARole,
  readonly ElementConcept[],
  string
>;
export declare const elementRoles: QueryIndex<
  ElementConcept,
  readonly ARIARole[]
>;

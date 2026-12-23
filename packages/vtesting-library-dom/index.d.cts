export type Matcher =
  | string
  | number
  | RegExp
  | ((content: string, element: Element | null) => boolean);
export type Container = Element | Document | DocumentFragment;
export interface NormalizerOptions {
  trim?: boolean;
  collapseWhitespace?: boolean;
}
export interface MatcherOptions extends NormalizerOptions {
  exact?: boolean;
  normalizer?: (s: string) => string;
  selector?: string;
  ignore?: string | boolean;
}
export interface ByRoleOptions {
  name?: Matcher;
  description?: Matcher;
  hidden?: boolean;
  queryFallbacks?: boolean;
  level?: number;
  selected?: boolean;
  checked?: boolean;
  expanded?: boolean;
  pressed?: boolean;
  busy?: boolean;
  current?: boolean | string;
  value?: { now?: number; min?: number; max?: number; text?: Matcher };
}
export interface waitForOptions {
  container?: Container;
  timeout?: number;
  interval?: number;
  onTimeout?: (error: Error) => Error;
  mutationObserverOptions?: MutationObserverInit;
}
export type WaitForOptions = waitForOptions;
export interface Config {
  asyncUtilTimeout: number;
  testIdAttribute: string;
  defaultHidden: boolean;
  defaultIgnore: string;
  showOriginalStackTrace: boolean;
  throwSuggestions: boolean;
  computedStyleSupportsPseudoElements: boolean;
  asyncWrapper: <T>(callback: () => Promise<T>) => Promise<T>;
  eventWrapper: <T>(callback: () => T) => T;
  unstable_advanceTimersWrapper: <T>(callback: () => T) => T;
  getElementError: (message: string | null, container: Container) => Error;
}
export declare function getConfig(): Config;
export declare function configure(
  input: Partial<Config> | ((existing: Config) => Partial<Config>),
): void;
type Kind =
  | "Role"
  | "Text"
  | "LabelText"
  | "DisplayValue"
  | "Title"
  | "AltText"
  | "TestId"
  | "PlaceholderText";
type Prefix = "get" | "find" | "query";
type QueryName = `${Prefix}${"" | "All"}By${Kind}`;
type Params<K extends QueryName> = K extends `${string}ByRole`
  ? [role: string, options?: ByRoleOptions]
  : [matcher: Matcher, options?: MatcherOptions];
type Args<K extends QueryName> = K extends `find${string}`
  ? [...Params<K>, wait?: waitForOptions]
  : Params<K>;
type Value<K extends QueryName, E> = K extends `${string}AllBy${string}`
  ? E[]
  : K extends `queryBy${string}`
    ? E | null
    : E;
type Result<K extends QueryName, E> = K extends `find${string}`
  ? Promise<Value<K, E>>
  : Value<K, E>;
type SingleQuery<K extends QueryName> = {
  <E extends HTMLElement = HTMLElement>(
    container: Container,
    ...args: Args<K>
  ): Result<K, NoInfer<E>>;
  readonly __queryKey?: K;
};
type BoundQuery<K extends QueryName> = <E extends HTMLElement = HTMLElement>(
  ...args: Args<K>
) => Result<K, NoInfer<E>>;
export type Queries = Record<string, (container: any, ...args: any[]) => any>;
export type BoundFunction<T> = T extends {
  readonly __queryKey?: infer K extends QueryName;
}
  ? BoundQuery<K>
  : T extends (root: any, ...args: infer P) => infer R
    ? (...args: P) => R
    : never;
export type BoundFunctions<T extends Queries> = {
  [K in keyof T]: BoundFunction<T[K]>;
};
export declare const queries: { [K in QueryName]: SingleQuery<K> };
export declare function getQueriesForElement<
  Q extends Queries = typeof queries,
>(root: Container, helpers?: Q, bindings?: object): BoundFunctions<Q>;
export { getQueriesForElement as within };
export declare function waitFor<T>(
  check: () => T | Promise<T>,
  options?: waitForOptions,
): Promise<T>;
export declare function waitForElementToBeRemoved(
  input: Element | Element[] | (() => Element | Element[] | null | undefined),
  options?: waitForOptions,
): Promise<void>;
export declare namespace prettyFormat {
  interface OptionsReceived {
    highlight?: boolean;
    filterNode?: (node: Node) => boolean;
  }
}
export declare function prettyDOM(
  root?: Container,
  limit?: number,
  options?: prettyFormat.OptionsReceived,
): string;
export declare function logDOM(...args: Parameters<typeof prettyDOM>): void;
export declare const screen: BoundFunctions<typeof queries> & {
  debug: (
    node?: Container | Container[],
    limit?: number,
    options?: prettyFormat.OptionsReceived,
  ) => void;
};
export declare function getNodeText(el: Element): string;
export declare function getDefaultNormalizer(
  options?: NormalizerOptions,
): (s: string) => string;
export declare function isInaccessible(el: Element): boolean;
export declare function getRoles(
  root: Container,
  options?: { hidden?: boolean },
): Record<string, Element[]>;
export declare function logRoles(
  root: Container,
  options?: { hidden?: boolean },
): void;
type EventMethods<R> = {
  [K in EventName]: (node: EventTarget, init?: object) => R;
};
export declare const fireEvent: EventMethods<boolean> &
  ((node: EventTarget, event: Event) => boolean);
export declare const createEvent: EventMethods<Event> &
  ((
    name: string,
    node: EventTarget,
    init?: object,
    options?: { EventType?: string; defaultInit?: object },
  ) => Event);

type EventName =
  | "click"
  | "dblClick"
  | "contextMenu"
  | "mouseDown"
  | "mouseUp"
  | "mouseMove"
  | "mouseOver"
  | "mouseOut"
  | "mouseEnter"
  | "mouseLeave"
  | "pointerDown"
  | "pointerUp"
  | "pointerMove"
  | "pointerOver"
  | "pointerOut"
  | "pointerEnter"
  | "pointerLeave"
  | "pointerCancel"
  | "gotPointerCapture"
  | "lostPointerCapture"
  | "focus"
  | "blur"
  | "focusIn"
  | "focusOut"
  | "change"
  | "submit"
  | "reset"
  | "invalid"
  | "input"
  | "keyDown"
  | "keyUp"
  | "keyPress"
  | "compositionStart"
  | "compositionEnd"
  | "compositionUpdate"
  | "touchStart"
  | "touchEnd"
  | "touchMove"
  | "touchCancel"
  | "cut"
  | "copy"
  | "paste"
  | "drag"
  | "dragStart"
  | "dragEnter"
  | "dragOver"
  | "dragExit"
  | "drop"
  | "dragEnd"
  | "dragLeave"
  | "wheel"
  | "scroll"
  | "resize"
  | "load"
  | "error"
  | "abort"
  | "animationStart"
  | "animationEnd"
  | "animationIteration"
  | "transitionEnd"
  | "select"
  | "doubleClick";
export declare const queryByRole: SingleQuery<"queryByRole">;
export declare const getByRole: SingleQuery<"getByRole">;
export declare const findByRole: SingleQuery<"findByRole">;
export declare const queryAllByRole: SingleQuery<"queryAllByRole">;
export declare const getAllByRole: SingleQuery<"getAllByRole">;
export declare const findAllByRole: SingleQuery<"findAllByRole">;
export declare const queryByText: SingleQuery<"queryByText">;
export declare const getByText: SingleQuery<"getByText">;
export declare const findByText: SingleQuery<"findByText">;
export declare const queryAllByText: SingleQuery<"queryAllByText">;
export declare const getAllByText: SingleQuery<"getAllByText">;
export declare const findAllByText: SingleQuery<"findAllByText">;
export declare const queryByLabelText: SingleQuery<"queryByLabelText">;
export declare const getByLabelText: SingleQuery<"getByLabelText">;
export declare const findByLabelText: SingleQuery<"findByLabelText">;
export declare const queryAllByLabelText: SingleQuery<"queryAllByLabelText">;
export declare const getAllByLabelText: SingleQuery<"getAllByLabelText">;
export declare const findAllByLabelText: SingleQuery<"findAllByLabelText">;
export declare const queryByDisplayValue: SingleQuery<"queryByDisplayValue">;
export declare const getByDisplayValue: SingleQuery<"getByDisplayValue">;
export declare const findByDisplayValue: SingleQuery<"findByDisplayValue">;
export declare const queryAllByDisplayValue: SingleQuery<"queryAllByDisplayValue">;
export declare const getAllByDisplayValue: SingleQuery<"getAllByDisplayValue">;
export declare const findAllByDisplayValue: SingleQuery<"findAllByDisplayValue">;
export declare const queryByTestId: SingleQuery<"queryByTestId">;
export declare const getByTestId: SingleQuery<"getByTestId">;
export declare const findByTestId: SingleQuery<"findByTestId">;
export declare const queryAllByTestId: SingleQuery<"queryAllByTestId">;
export declare const getAllByTestId: SingleQuery<"getAllByTestId">;
export declare const findAllByTestId: SingleQuery<"findAllByTestId">;
export declare const queryByPlaceholderText: SingleQuery<"queryByPlaceholderText">;
export declare const getByPlaceholderText: SingleQuery<"getByPlaceholderText">;
export declare const findByPlaceholderText: SingleQuery<"findByPlaceholderText">;
export declare const queryAllByPlaceholderText: SingleQuery<"queryAllByPlaceholderText">;
export declare const getAllByPlaceholderText: SingleQuery<"getAllByPlaceholderText">;
export declare const findAllByPlaceholderText: SingleQuery<"findAllByPlaceholderText">;
export declare const queryByTitle: SingleQuery<"queryByTitle">;
export declare const getByTitle: SingleQuery<"getByTitle">;
export declare const findByTitle: SingleQuery<"findByTitle">;
export declare const queryAllByTitle: SingleQuery<"queryAllByTitle">;
export declare const getAllByTitle: SingleQuery<"getAllByTitle">;
export declare const findAllByTitle: SingleQuery<"findAllByTitle">;
export declare const queryByAltText: SingleQuery<"queryByAltText">;
export declare const getByAltText: SingleQuery<"getByAltText">;
export declare const findByAltText: SingleQuery<"findByAltText">;
export declare const queryAllByAltText: SingleQuery<"queryAllByAltText">;
export declare const getAllByAltText: SingleQuery<"getAllByAltText">;
export declare const findAllByAltText: SingleQuery<"findAllByAltText">;

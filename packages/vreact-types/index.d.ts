import type * as CSS from "vcsstype";

export = React;
export as namespace React;

declare const noResult: unique symbol;
declare namespace React {
  // A rendered element carries its own props. A node is anything a component
  // can return, including the non-rendering branches of conditional JSX.
  type Key = number | string | bigint;
  interface Attributes {
    key?: Key | null;
  }
  type JSXElementConstructor<P> =
    | ((props: P) => ReactNode)
    | (new (props: P, context?: unknown) => Component<P, any>);
  interface ReactElement<
    P = unknown,
    T extends string | JSXElementConstructor<any> =
      | string
      | JSXElementConstructor<any>,
  > {
    type: T;
    props: P;
    key: string | null;
  }
  type HTMLAttributeReferrerPolicy = ReferrerPolicy;
  interface FunctionComponentElement<P> extends ReactElement<
    P,
    FunctionComponent<P>
  > {
    ref?: P extends { ref?: infer R } ? R : never;
  }
  interface ReactPortal extends ReactElement {
    children: ReactNode;
  }
  type Immediate =
    | ReactElement
    | string
    | number
    | bigint
    | boolean
    | null
    | undefined
    | Iterable<ReactNode>;
  type ReactNode = Immediate | Promise<Immediate>;
  type PropsWithChildren<P = unknown> = P & { children?: ReactNode };
  type PropsWithoutRef<P> = P extends unknown
    ? "ref" extends keyof P
      ? Omit<P, "ref">
      : P
    : never;
  type PropsWithRef<P> = P;
  type ComponentType<P = {}> = FunctionComponent<P> | ComponentClass<P>;
  type ElementType<
    P = any,
    Tag extends keyof JSX.IntrinsicElements = keyof JSX.IntrinsicElements,
  > =
    | ComponentType<P>
    | { [K in Tag]: P extends JSX.IntrinsicElements[K] ? K : never }[Tag];
  type ComponentProps<
    T extends keyof JSX.IntrinsicElements | JSXElementConstructor<any>,
  > =
    T extends JSXElementConstructor<infer P>
      ? P
      : T extends keyof JSX.IntrinsicElements
        ? JSX.IntrinsicElements[T]
        : {};
  type ComponentPropsWithRef<C extends ElementType> = C extends new (
    ...args: any[]
  ) => infer I
    ? PropsWithoutRef<ComponentProps<C>> & RefAttributes<I>
    : ComponentProps<C>;
  type ComponentPropsWithoutRef<C extends ElementType> = PropsWithoutRef<
    ComponentProps<C>
  >;
  type ComponentRef<C extends ElementType> =
    ComponentPropsWithRef<C> extends RefAttributes<infer T> ? T : never;
  type ElementRef<C extends ElementType> = ComponentRef<C>;
  type CustomComponentPropsWithRef<C extends ComponentType<any>> =
    ComponentPropsWithRef<C>;
  interface RefObject<T> {
    current: T;
  }
  interface MutableRefObject<T> extends RefObject<T> {}
  // Cleanup functions cannot return values, including implicit assignments.
  type Nothing = void | { [noResult]: never };
  type Cleanup = () => Nothing;
  type RefCallback<T> = { attach(node: T | null): Nothing | Cleanup }["attach"];
  type Ref<T> = RefObject<T | null> | RefCallback<T> | null;
  type ForwardedRef<T> =
    | ((instance: T | null) => void)
    | RefObject<T | null>
    | null;
  type LegacyRef<T> = Ref<T>;
  interface RefAttributes<T> extends Attributes {
    ref?: Ref<T>;
  }
  interface ClassAttributes<T> extends RefAttributes<T> {}
  interface FunctionComponent<P = {}> {
    (props: P): ReactNode;
    displayName?: string;
    propTypes?: unknown;
  }
  type FC<P = {}> = FunctionComponent<P>;
  interface ComponentClass<P = {}, S = ComponentState> {
    new (props: P, context?: any): Component<P, S>;
    displayName?: string;
    defaultProps?: Partial<P>;
    contextType?: Context<any>;
    propTypes?: unknown;
  }
  type ComponentState = any;
  interface ErrorInfo {
    componentStack?: string | null;
    digest?: string;
  }
  interface ComponentLifecycle<P, S, Snapshot = any> {
    componentDidMount?(): void;
    componentWillUnmount?(): void;
    componentDidCatch?(error: Error, info: ErrorInfo): void;
    componentDidUpdate?(
      prevProps: Readonly<P>,
      prevState: Readonly<S>,
      snapshot?: Snapshot,
    ): void;
    shouldComponentUpdate?(
      props: Readonly<P>,
      state: Readonly<S>,
      context: any,
    ): boolean;
    getSnapshotBeforeUpdate?(
      props: Readonly<P>,
      state: Readonly<S>,
    ): Snapshot | null;
  }
  interface Component<
    P = {},
    S = {},
    Snapshot = any,
  > extends ComponentLifecycle<P, S, Snapshot> {}
  class Component<P = {}, S = {}, Snapshot = any> {
    constructor(props: P, context?: any);
    static contextType?: Context<any>;
    context: unknown;
    readonly props: Readonly<P>;
    state: Readonly<S>;
    setState<K extends keyof S>(
      patch:
        | Pick<S, K>
        | S
        | null
        | ((state: Readonly<S>, props: Readonly<P>) => Pick<S, K> | S | null),
      callback?: () => void,
    ): void;
    forceUpdate(callback?: () => void): void;
    render(): ReactNode;
  }
  class PureComponent<P = {}, S = {}, Snapshot = any> extends Component<
    P,
    S,
    Snapshot
  > {}
  interface ExoticComponent<P = {}> {
    (props: P): ReactNode;
    readonly $$typeof: symbol;
  }
  interface NamedExoticComponent<P = {}> extends ExoticComponent<P> {
    displayName?: string;
  }
  interface ForwardRefExoticComponent<P> extends NamedExoticComponent<P> {
    propTypes?: unknown;
  }
  interface ForwardRefRenderFunction<T, P = {}> {
    (props: P, ref: ForwardedRef<T>): ReactNode;
    displayName?: string;
    defaultProps?: never;
  }
  function forwardRef<T, P = {}>(
    render: ForwardRefRenderFunction<T, PropsWithoutRef<P>>,
  ): ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<T>>;
  type MemoExoticComponent<C extends ComponentType<any>> = NamedExoticComponent<
    CustomComponentPropsWithRef<C>
  > & { readonly type: C };
  interface LazyExoticComponent<
    C extends ComponentType<any>,
  > extends ExoticComponent<CustomComponentPropsWithRef<C>> {
    readonly _result: C;
  }
  function lazy<C extends ComponentType<any>>(
    load: () => Promise<{ default: C }>,
  ): LazyExoticComponent<C>;
  function memo<P extends object>(
    component: FunctionComponent<P>,
    equal?: (previous: Readonly<P>, next: Readonly<P>) => boolean,
  ): NamedExoticComponent<P>;
  function memo<C extends ComponentType<any>>(
    component: C,
    equal?: (
      previous: Readonly<ComponentProps<C>>,
      next: Readonly<ComponentProps<C>>,
    ) => boolean,
  ): MemoExoticComponent<C>;
  function createElement<P extends object>(
    component: ComponentType<P>,
    props?: (Attributes & NoInfer<P>) | null,
    ...children: ReactNode[]
  ): ReactElement<P>;
  function createElement<C extends keyof JSX.IntrinsicElements>(
    tag: C,
    props?: JSX.IntrinsicElements[C] | null,
    ...children: ReactNode[]
  ): ReactElement<JSX.IntrinsicElements[C], C>;
  function createElement<P extends object>(
    tag: string,
    props?: (Attributes & P) | null,
    ...children: ReactNode[]
  ): ReactElement<P>;
  function cloneElement<P>(
    element: ReactElement<P>,
    props?: (Partial<P> & Attributes) | null,
    ...children: ReactNode[]
  ): ReactElement<P>;
  function isValidElement<P = unknown>(
    value: unknown,
  ): value is ReactElement<P>;
  type NonEmpty<T> = Exclude<T, boolean | null | undefined>;
  const Children: {
    only<C>(children: C): C extends readonly unknown[] ? never : C;
    count(children: ReactNode): number;
    toArray(children: ReactNode): NonEmpty<ReactNode>[];
    map<C, T>(
      children: C | readonly C[],
      fn: (item: C, index: number) => T,
      context?: unknown,
    ): C extends null | undefined ? C : NonEmpty<T>[];
    forEach<C>(
      children: C | readonly C[],
      fn: (item: C, index: number) => void,
      context?: unknown,
    ): void;
  };
  interface SuspenseProps {
    children?: ReactNode;
    fallback?: ReactNode;
    name?: string;
  }
  const Fragment: ExoticComponent<PropsWithChildren>;
  const StrictMode: ExoticComponent<PropsWithChildren>;
  const Suspense: ExoticComponent<SuspenseProps>;
  const Activity: ExoticComponent<
    PropsWithChildren<{ mode?: "visible" | "hidden"; name?: string }>
  >;
  type ProfilerOnRenderCallback = (
    id: string,
    phase: "mount" | "update" | "nested-update",
    actualDuration: number,
    baseDuration: number,
    startTime: number,
    commitTime: number,
  ) => void;
  const Profiler: ExoticComponent<
    PropsWithChildren<{ id: string; onRender: ProfilerOnRenderCallback }>
  >;
  const version: string;

  interface ProviderProps<T> {
    value: T;
    children?: ReactNode;
  }
  interface ConsumerProps<T> {
    children: (value: T) => ReactNode;
  }
  type Provider<T> = ExoticComponent<ProviderProps<T>>;
  type Consumer<T> = ExoticComponent<ConsumerProps<T>>;
  interface Context<T> extends Provider<T> {
    Provider: Provider<T>;
    Consumer: Consumer<T>;
    displayName?: string;
  }
  type ContextType<C extends Context<any>> =
    C extends Context<infer T> ? T : never;
  function createContext<T>(initial: T): Context<T>;
  function useContext<T>(ctx: Context<T>): T;
  function use<T>(resource: Context<T> | PromiseLike<T>): T;
  type DependencyList = readonly unknown[];
  type SetStateAction<T> = T | ((previous: T) => T);
  type Dispatch<A> = (value: A) => void;
  type DispatchWithoutAction = () => void;
  type Reducer<S, A> = (state: S, action: A) => S;
  type ReducerState<R extends Reducer<any, any>> = Parameters<R>[0];
  type EffectCallback = () => void | Cleanup;
  type TransitionFunction = () => Nothing | Promise<Nothing>;
  type TransitionStartFunction = (work: TransitionFunction) => void;
  function useState<S>(
    initial: S | (() => S),
  ): [S, Dispatch<SetStateAction<S>>];
  function useState<S = undefined>(): [
    S | undefined,
    Dispatch<SetStateAction<S | undefined>>,
  ];
  function useReducer<S, A extends [] | [unknown]>(
    reduce: (state: S, ...args: A) => S,
    initial: S,
  ): [S, (...args: A) => void];
  function useReducer<S, I, A extends [] | [unknown]>(
    reduce: (state: S, ...args: A) => S,
    seed: I,
    initialize: (seed: I) => S,
  ): [S, (...args: A) => void];
  function useRef<T>(initial: T): RefObject<T>;
  function useRef<T>(initial: T | null): RefObject<T | null>;
  function useRef<T>(initial: T | undefined): RefObject<T | undefined>;
  function useMemo<T>(calculate: () => T, deps: DependencyList): T;
  function useCallback<F extends Function>(
    callback: F,
    deps: DependencyList,
  ): F;
  function useEffect(effect: EffectCallback, deps?: DependencyList): void;
  function useLayoutEffect(effect: EffectCallback, deps?: DependencyList): void;
  function useInsertionEffect(
    effect: EffectCallback,
    deps?: DependencyList,
  ): void;
  function useEffectEvent<F extends (...args: any[]) => any>(callback: F): F;
  function useId(): string;
  function useImperativeHandle<T, I extends T>(
    ref: Ref<T> | undefined,
    factory: () => I,
    deps?: DependencyList,
  ): void;
  function useDebugValue<T>(value: T, format?: (value: T) => unknown): void;
  function useDeferredValue<T>(value: T, initial?: T): T;
  function startTransition(work: TransitionFunction): void;
  function useTransition(): [boolean, TransitionStartFunction];
  function useSyncExternalStore<T>(
    subscribe: (changed: () => void) => () => void,
    snapshot: () => T,
    serverSnapshot?: () => T,
  ): T;
  function useOptimistic<T>(value: T): [T, Dispatch<SetStateAction<T>>];
  function useOptimistic<T, A>(
    value: T,
    reduce: (state: T, action: A) => T,
  ): [T, Dispatch<A>];
  function useActionState<S, A extends [] | [unknown]>(
    action: (state: Awaited<S>, ...args: A) => S | Promise<S>,
    initial: Awaited<S>,
    permalink?: string,
  ): [Awaited<S>, (...args: A) => void, boolean];
  function createRef<T>(): RefObject<T | null>;
  function act<T>(work: () => T | Promise<T>): Promise<Awaited<T>>;
  function cache<F extends Function>(fn: F): F;

  // Keep the listener element distinct from the (possibly nested) target.
  interface BaseSyntheticEvent<E = object, C = any, T = any> {
    nativeEvent: E;
    currentTarget: C;
    target: T;
    bubbles: boolean;
    cancelable: boolean;
    defaultPrevented: boolean;
    eventPhase: number;
    isTrusted: boolean;
    timeStamp: number;
    type: string;
    preventDefault(): void;
    stopPropagation(): void;
    isDefaultPrevented(): boolean;
    isPropagationStopped(): boolean;
    persist(): void;
  }
  interface SyntheticEvent<T = Element, E = Event> extends BaseSyntheticEvent<
    E,
    EventTarget & T,
    EventTarget
  > {}
  interface ChangeEvent<T = Element> extends SyntheticEvent<T> {
    target: T & EventTarget;
  }
  interface InvalidEvent<T = Element> extends ChangeEvent<T> {}
  interface FormEvent<T = Element> extends SyntheticEvent<T> {}
  interface InputEvent<T = Element> extends SyntheticEvent<
    T,
    globalThis.InputEvent
  > {
    data: string;
  }
  interface ClipboardEvent<T = Element> extends SyntheticEvent<
    T,
    globalThis.ClipboardEvent
  > {
    clipboardData: DataTransfer;
  }
  interface CompositionEvent<T = Element> extends SyntheticEvent<
    T,
    globalThis.CompositionEvent
  > {
    data: string;
  }
  interface UIEvent<T = Element, E = globalThis.UIEvent> extends SyntheticEvent<
    T,
    E
  > {
    detail: number;
    view: Window;
  }
  interface FocusEvent<T = Element, R = Element> extends SyntheticEvent<
    T,
    globalThis.FocusEvent
  > {
    target: EventTarget & T;
    relatedTarget: (EventTarget & R) | null;
  }
  interface Modifiers {
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    metaKey: boolean;
    getModifierState(key: string): boolean;
  }
  interface KeyboardEvent<T = Element>
    extends UIEvent<T, globalThis.KeyboardEvent>, Modifiers {
    key: string;
    code: string;
    repeat: boolean;
    location: number;
    charCode: number;
    keyCode: number;
    which: number;
    locale: string;
  }
  interface MouseEvent<T = Element, E = globalThis.MouseEvent>
    extends UIEvent<T, E>, Modifiers {
    clientX: number;
    clientY: number;
    screenX: number;
    screenY: number;
    pageX: number;
    pageY: number;
    button: number;
    buttons: number;
    movementX: number;
    movementY: number;
    relatedTarget: EventTarget | null;
  }
  interface DragEvent<T = Element> extends MouseEvent<T, globalThis.DragEvent> {
    dataTransfer: DataTransfer;
  }
  interface PointerEvent<T = Element> extends MouseEvent<
    T,
    globalThis.PointerEvent
  > {
    pointerId: number;
    pressure: number;
    tangentialPressure: number;
    tiltX: number;
    tiltY: number;
    twist: number;
    width: number;
    height: number;
    pointerType: "mouse" | "pen" | "touch";
    isPrimary: boolean;
  }
  interface TouchEvent<T = Element>
    extends UIEvent<T, globalThis.TouchEvent>, Modifiers {
    touches: TouchList;
    changedTouches: TouchList;
    targetTouches: TouchList;
  }
  interface WheelEvent<T = Element> extends MouseEvent<
    T,
    globalThis.WheelEvent
  > {
    deltaMode: number;
    deltaX: number;
    deltaY: number;
    deltaZ: number;
  }
  interface AnimationEvent<T = Element> extends SyntheticEvent<
    T,
    globalThis.AnimationEvent
  > {
    animationName: string;
    elapsedTime: number;
    pseudoElement: string;
  }
  interface TransitionEvent<T = Element> extends SyntheticEvent<
    T,
    globalThis.TransitionEvent
  > {
    propertyName: string;
    elapsedTime: number;
    pseudoElement: string;
  }
  type EventHandler<E extends SyntheticEvent<any>> = {
    handle(event: E): void;
  }["handle"];
  type ReactEventHandler<T = Element> = EventHandler<SyntheticEvent<T>>;
  type FormEventHandler<T = Element> = EventHandler<FormEvent<T>>;
  type ChangeEventHandler<T = Element> = EventHandler<ChangeEvent<T>>;
  type InvalidEventHandler<T = Element> = EventHandler<InvalidEvent<T>>;
  type FocusEventHandler<T = Element> = EventHandler<FocusEvent<T>>;
  type MouseEventHandler<T = Element> = EventHandler<MouseEvent<T>>;
  type KeyboardEventHandler<T = Element> = EventHandler<KeyboardEvent<T>>;
  type DragEventHandler<T = Element> = EventHandler<DragEvent<T>>;
  type PointerEventHandler<T = Element> = EventHandler<PointerEvent<T>>;
  type TouchEventHandler<T = Element> = EventHandler<TouchEvent<T>>;
  type WheelEventHandler<T = Element> = EventHandler<WheelEvent<T>>;
  type UIEventHandler<T = Element> = EventHandler<UIEvent<T>>;
  type ClipboardEventHandler<T = Element> = EventHandler<ClipboardEvent<T>>;
  type CompositionEventHandler<T = Element> = EventHandler<CompositionEvent<T>>;
  type AnimationEventHandler<T = Element> = EventHandler<AnimationEvent<T>>;
  type TransitionEventHandler<T = Element> = EventHandler<TransitionEvent<T>>;
  // Concrete event properties keep JSX from expanding a mapped type for every native tag.
  interface DOMAttributes<T> {
    onClick?: MouseEventHandler<T> | undefined;
    onClickCapture?: MouseEventHandler<T> | undefined;
    onDoubleClick?: MouseEventHandler<T> | undefined;
    onDoubleClickCapture?: MouseEventHandler<T> | undefined;
    onAuxClick?: MouseEventHandler<T> | undefined;
    onAuxClickCapture?: MouseEventHandler<T> | undefined;
    onContextMenu?: MouseEventHandler<T> | undefined;
    onContextMenuCapture?: MouseEventHandler<T> | undefined;
    onMouseDown?: MouseEventHandler<T> | undefined;
    onMouseDownCapture?: MouseEventHandler<T> | undefined;
    onMouseUp?: MouseEventHandler<T> | undefined;
    onMouseUpCapture?: MouseEventHandler<T> | undefined;
    onMouseMove?: MouseEventHandler<T> | undefined;
    onMouseMoveCapture?: MouseEventHandler<T> | undefined;
    onMouseOver?: MouseEventHandler<T> | undefined;
    onMouseOverCapture?: MouseEventHandler<T> | undefined;
    onMouseOut?: MouseEventHandler<T> | undefined;
    onMouseOutCapture?: MouseEventHandler<T> | undefined;
    onPointerDown?: PointerEventHandler<T> | undefined;
    onPointerDownCapture?: PointerEventHandler<T> | undefined;
    onPointerUp?: PointerEventHandler<T> | undefined;
    onPointerUpCapture?: PointerEventHandler<T> | undefined;
    onPointerMove?: PointerEventHandler<T> | undefined;
    onPointerMoveCapture?: PointerEventHandler<T> | undefined;
    onPointerOver?: PointerEventHandler<T> | undefined;
    onPointerOverCapture?: PointerEventHandler<T> | undefined;
    onPointerOut?: PointerEventHandler<T> | undefined;
    onPointerOutCapture?: PointerEventHandler<T> | undefined;
    onPointerCancel?: PointerEventHandler<T> | undefined;
    onPointerCancelCapture?: PointerEventHandler<T> | undefined;
    onGotPointerCapture?: PointerEventHandler<T> | undefined;
    onGotPointerCaptureCapture?: PointerEventHandler<T> | undefined;
    onLostPointerCapture?: PointerEventHandler<T> | undefined;
    onLostPointerCaptureCapture?: PointerEventHandler<T> | undefined;
    onKeyDown?: KeyboardEventHandler<T> | undefined;
    onKeyDownCapture?: KeyboardEventHandler<T> | undefined;
    onKeyUp?: KeyboardEventHandler<T> | undefined;
    onKeyUpCapture?: KeyboardEventHandler<T> | undefined;
    onKeyPress?: KeyboardEventHandler<T> | undefined;
    onKeyPressCapture?: KeyboardEventHandler<T> | undefined;
    onFocus?: FocusEventHandler<T> | undefined;
    onFocusCapture?: FocusEventHandler<T> | undefined;
    onBlur?: FocusEventHandler<T> | undefined;
    onBlurCapture?: FocusEventHandler<T> | undefined;
    onSubmit?: FormEventHandler<T> | undefined;
    onSubmitCapture?: FormEventHandler<T> | undefined;
    onReset?: FormEventHandler<T> | undefined;
    onResetCapture?: FormEventHandler<T> | undefined;
    onInput?: FormEventHandler<T> | undefined;
    onInputCapture?: FormEventHandler<T> | undefined;
    onBeforeInput?: EventHandler<InputEvent<T>> | undefined;
    onBeforeInputCapture?: EventHandler<InputEvent<T>> | undefined;
    onInvalid?: InvalidEventHandler<T> | undefined;
    onInvalidCapture?: InvalidEventHandler<T> | undefined;
    onDrop?: DragEventHandler<T> | undefined;
    onDropCapture?: DragEventHandler<T> | undefined;
    onDrag?: DragEventHandler<T> | undefined;
    onDragCapture?: DragEventHandler<T> | undefined;
    onDragEnter?: DragEventHandler<T> | undefined;
    onDragEnterCapture?: DragEventHandler<T> | undefined;
    onDragEnd?: DragEventHandler<T> | undefined;
    onDragEndCapture?: DragEventHandler<T> | undefined;
    onDragLeave?: DragEventHandler<T> | undefined;
    onDragLeaveCapture?: DragEventHandler<T> | undefined;
    onDragOver?: DragEventHandler<T> | undefined;
    onDragOverCapture?: DragEventHandler<T> | undefined;
    onDragStart?: DragEventHandler<T> | undefined;
    onDragStartCapture?: DragEventHandler<T> | undefined;
    onDragExit?: DragEventHandler<T> | undefined;
    onDragExitCapture?: DragEventHandler<T> | undefined;
    onPaste?: ClipboardEventHandler<T> | undefined;
    onPasteCapture?: ClipboardEventHandler<T> | undefined;
    onCut?: ClipboardEventHandler<T> | undefined;
    onCutCapture?: ClipboardEventHandler<T> | undefined;
    onCopy?: ClipboardEventHandler<T> | undefined;
    onCopyCapture?: ClipboardEventHandler<T> | undefined;
    onCompositionStart?: CompositionEventHandler<T> | undefined;
    onCompositionStartCapture?: CompositionEventHandler<T> | undefined;
    onCompositionUpdate?: CompositionEventHandler<T> | undefined;
    onCompositionUpdateCapture?: CompositionEventHandler<T> | undefined;
    onCompositionEnd?: CompositionEventHandler<T> | undefined;
    onCompositionEndCapture?: CompositionEventHandler<T> | undefined;
    onTouchStart?: TouchEventHandler<T> | undefined;
    onTouchStartCapture?: TouchEventHandler<T> | undefined;
    onTouchEnd?: TouchEventHandler<T> | undefined;
    onTouchEndCapture?: TouchEventHandler<T> | undefined;
    onTouchMove?: TouchEventHandler<T> | undefined;
    onTouchMoveCapture?: TouchEventHandler<T> | undefined;
    onTouchCancel?: TouchEventHandler<T> | undefined;
    onTouchCancelCapture?: TouchEventHandler<T> | undefined;
    onWheel?: WheelEventHandler<T> | undefined;
    onWheelCapture?: WheelEventHandler<T> | undefined;
    onScroll?: UIEventHandler<T> | undefined;
    onScrollCapture?: UIEventHandler<T> | undefined;
    onScrollEnd?: UIEventHandler<T> | undefined;
    onScrollEndCapture?: UIEventHandler<T> | undefined;
    onAnimationStart?: AnimationEventHandler<T> | undefined;
    onAnimationStartCapture?: AnimationEventHandler<T> | undefined;
    onAnimationIteration?: AnimationEventHandler<T> | undefined;
    onAnimationIterationCapture?: AnimationEventHandler<T> | undefined;
    onAnimationEnd?: AnimationEventHandler<T> | undefined;
    onAnimationEndCapture?: AnimationEventHandler<T> | undefined;
    onTransitionStart?: TransitionEventHandler<T> | undefined;
    onTransitionStartCapture?: TransitionEventHandler<T> | undefined;
    onTransitionRun?: TransitionEventHandler<T> | undefined;
    onTransitionRunCapture?: TransitionEventHandler<T> | undefined;
    onTransitionCancel?: TransitionEventHandler<T> | undefined;
    onTransitionCancelCapture?: TransitionEventHandler<T> | undefined;
    onTransitionEnd?: TransitionEventHandler<T> | undefined;
    onTransitionEndCapture?: TransitionEventHandler<T> | undefined;
    onError?: ReactEventHandler<T> | undefined;
    onErrorCapture?: ReactEventHandler<T> | undefined;
    onLoad?: ReactEventHandler<T> | undefined;
    onLoadCapture?: ReactEventHandler<T> | undefined;
    onAbort?: ReactEventHandler<T> | undefined;
    onAbortCapture?: ReactEventHandler<T> | undefined;
    onSelect?: ReactEventHandler<T> | undefined;
    onSelectCapture?: ReactEventHandler<T> | undefined;
    onPlay?: ReactEventHandler<T> | undefined;
    onPlayCapture?: ReactEventHandler<T> | undefined;
    onPause?: ReactEventHandler<T> | undefined;
    onPauseCapture?: ReactEventHandler<T> | undefined;
    onTimeUpdate?: ReactEventHandler<T> | undefined;
    onTimeUpdateCapture?: ReactEventHandler<T> | undefined;
    onEnded?: ReactEventHandler<T> | undefined;
    onEndedCapture?: ReactEventHandler<T> | undefined;
    onCanPlay?: ReactEventHandler<T> | undefined;
    onCanPlayCapture?: ReactEventHandler<T> | undefined;
    onLoadedMetadata?: ReactEventHandler<T> | undefined;
    onLoadedMetadataCapture?: ReactEventHandler<T> | undefined;
    onVolumeChange?: ReactEventHandler<T> | undefined;
    onVolumeChangeCapture?: ReactEventHandler<T> | undefined;
    onProgress?: ReactEventHandler<T> | undefined;
    onProgressCapture?: ReactEventHandler<T> | undefined;
    onWaiting?: ReactEventHandler<T> | undefined;
    onWaitingCapture?: ReactEventHandler<T> | undefined;
    onSeeking?: ReactEventHandler<T> | undefined;
    onSeekingCapture?: ReactEventHandler<T> | undefined;
    onSeeked?: ReactEventHandler<T> | undefined;
    onSeekedCapture?: ReactEventHandler<T> | undefined;
    onDurationChange?: ReactEventHandler<T> | undefined;
    onDurationChangeCapture?: ReactEventHandler<T> | undefined;
    onPlaying?: ReactEventHandler<T> | undefined;
    onPlayingCapture?: ReactEventHandler<T> | undefined;
    onLoadStart?: ReactEventHandler<T> | undefined;
    onLoadStartCapture?: ReactEventHandler<T> | undefined;
    onLoadedData?: ReactEventHandler<T> | undefined;
    onLoadedDataCapture?: ReactEventHandler<T> | undefined;
    onRateChange?: ReactEventHandler<T> | undefined;
    onRateChangeCapture?: ReactEventHandler<T> | undefined;
    onStalled?: ReactEventHandler<T> | undefined;
    onStalledCapture?: ReactEventHandler<T> | undefined;
    onSuspend?: ReactEventHandler<T> | undefined;
    onSuspendCapture?: ReactEventHandler<T> | undefined;
    onCanPlayThrough?: ReactEventHandler<T> | undefined;
    onCanPlayThroughCapture?: ReactEventHandler<T> | undefined;
    onEmptied?: ReactEventHandler<T> | undefined;
    onEmptiedCapture?: ReactEventHandler<T> | undefined;
    onEncrypted?: ReactEventHandler<T> | undefined;
    onEncryptedCapture?: ReactEventHandler<T> | undefined;
    children?: ReactNode;
    dangerouslySetInnerHTML?: { __html: string };
    onChange?: FormEventHandler<T>;
    onChangeCapture?: FormEventHandler<T>;
    onMouseEnter?: MouseEventHandler<T>;
    onMouseLeave?: MouseEventHandler<T>;
    onPointerEnter?: PointerEventHandler<T>;
    onPointerLeave?: PointerEventHandler<T>;
  }

  type Bool = boolean | "true" | "false";
  type ARIA<K extends string, V> = { [P in `aria-${K}`]?: V | undefined };
  interface AriaAttributes
    extends
      ARIA<
        | "label"
        | "labelledby"
        | "controls"
        | "describedby"
        | "description"
        | "details"
        | "errormessage"
        | "activedescendant"
        | "flowto"
        | "keyshortcuts"
        | "owns"
        | "roledescription"
        | "valuetext"
        | "braillelabel"
        | "brailleroledescription"
        | "colindextext"
        | "rowindextext",
        string
      >,
      ARIA<
        | "atomic"
        | "busy"
        | "disabled"
        | "expanded"
        | "grabbed"
        | "hidden"
        | "modal"
        | "multiline"
        | "multiselectable"
        | "readonly"
        | "required"
        | "selected",
        Bool
      >,
      ARIA<
        | "colcount"
        | "colindex"
        | "colspan"
        | "level"
        | "posinset"
        | "rowcount"
        | "rowindex"
        | "rowspan"
        | "setsize"
        | "valuemin"
        | "valuemax"
        | "valuenow",
        number
      > {
    "aria-live"?: "off" | "assertive" | "polite";
    "aria-checked"?: Bool | "mixed";
    "aria-pressed"?: Bool | "mixed";
    "aria-current"?: Bool | "page" | "location" | "step" | "date" | "time";
    "aria-haspopup"?: Bool | "menu" | "listbox" | "tree" | "grid" | "dialog";
    "aria-invalid"?: Bool | "grammar" | "spelling";
    "aria-autocomplete"?: "none" | "both" | "list" | "inline";
    "aria-orientation"?: "horizontal" | "vertical";
    "aria-sort"?: "ascending" | "descending" | "none" | "other";
    "aria-relevant"?: string;
  }
  type AriaRole = string;
  interface CSSProperties extends CSS.Properties<string | number> {}
  type FieldValue = string | number | readonly string[];
  type CrossOrigin = "anonymous" | "use-credentials" | "" | undefined;
  interface Common<T> extends AriaAttributes, DOMAttributes<T> {
    id?: string;
    className?: string;
    role?: AriaRole;
    style?: CSSProperties;
    tabIndex?: number;
    lang?: string;
    dir?: string;
    nonce?: string;
    autoFocus?: boolean;
    suppressHydrationWarning?: boolean;
  }
  interface HTMLAttributes<T> extends Common<T> {
    accessKey?: string;
    autoCapitalize?: string;
    autoCorrect?: string;
    autoSave?: string;
    contentEditable?: Bool | "inherit" | "plaintext-only";
    defaultValue?: FieldValue;
    defaultChecked?: boolean;
    draggable?: Bool;
    spellCheck?: Bool;
    translate?: "yes" | "no";
    color?: string;
    hidden?: boolean | "until-found";
    inert?: boolean;
    title?: string;
    slot?: string;
    popover?: "auto" | "manual" | "hint" | "";
    inputMode?:
      | "none"
      | "text"
      | "tel"
      | "url"
      | "email"
      | "numeric"
      | "decimal"
      | "search";
    enterKeyHint?:
      | "enter"
      | "done"
      | "go"
      | "next"
      | "previous"
      | "search"
      | "send";
    is?: string;
    itemProp?: string;
    itemScope?: boolean;
    itemType?: string;
    itemID?: string;
    itemRef?: string;
    suppressContentEditableWarning?: boolean;
    about?: string;
    property?: string;
    resource?: string;
    typeof?: string;
    prefix?: string;
    vocab?: string;
    results?: number;
    part?: string;
  }
  type HTMLInputTypeAttribute = string;
  type Action = string | ((data: FormData) => void | Promise<void>);
  interface SubmitOptions {
    form?: string;
    formAction?: Action;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
  }
  interface ButtonHTMLAttributes<T> extends HTMLAttributes<T>, SubmitOptions {
    disabled?: boolean;
    name?: string;
    type?: "button" | "reset" | "submit";
    value?: FieldValue;
    popoverTarget?: string;
    popoverTargetAction?: "show" | "hide" | "toggle";
  }
  interface Editable<T> extends HTMLAttributes<T> {
    name?: string;
    disabled?: boolean;
    autoComplete?: string;
    form?: string;
    required?: boolean;
    value?: FieldValue;
    onChange?: ChangeEventHandler<T>;
  }
  interface TextControl<T> extends Editable<T> {
    readOnly?: boolean;
    placeholder?: string;
    maxLength?: number;
    minLength?: number;
    dirName?: string;
  }
  interface InputHTMLAttributes<T> extends TextControl<T>, SubmitOptions {
    accept?: string;
    capture?: boolean | "environment" | "user";
    checked?: boolean;
    height?: number | string;
    width?: number | string;
    type?: HTMLInputTypeAttribute;
    min?: number | string;
    max?: number | string;
    step?: number | string;
    multiple?: boolean;
    pattern?: string;
    size?: number;
    src?: string;
    alt?: string;
    list?: string;
  }
  interface TextareaHTMLAttributes<T> extends TextControl<T> {
    cols?: number;
    rows?: number;
    wrap?: string;
  }
  interface SelectHTMLAttributes<T> extends Editable<T> {
    multiple?: boolean;
    size?: number;
  }
  interface OptionHTMLAttributes<T> extends HTMLAttributes<T> {
    disabled?: boolean;
    label?: string;
    selected?: boolean;
    value?: FieldValue;
  }
  interface LabelHTMLAttributes<T> extends HTMLAttributes<T> {
    htmlFor?: string;
    form?: string;
  }
  interface FieldsetHTMLAttributes<T> extends HTMLAttributes<T> {
    disabled?: boolean;
    form?: string;
    name?: string;
  }
  interface FormHTMLAttributes<T> extends HTMLAttributes<T> {
    acceptCharset?: string;
    action?: Action;
    autoComplete?: string;
    encType?: string;
    method?: string;
    name?: string;
    noValidate?: boolean;
    target?: string;
    rel?: string;
  }
  type HTMLAttributeAnchorTarget = string;
  interface AnchorHTMLAttributes<T> extends HTMLAttributes<T> {
    download?: unknown;
    href?: string;
    hrefLang?: string;
    ping?: string;
    target?: HTMLAttributeAnchorTarget;
    rel?: string;
    type?: string;
    referrerPolicy?: ReferrerPolicy;
  }
  interface Resource {
    height?: number | string;
    width?: number | string;
    src?: string;
    loading?: "lazy" | "eager";
    referrerPolicy?: ReferrerPolicy;
  }
  interface ImgHTMLAttributes<T> extends HTMLAttributes<T>, Resource {
    alt?: string;
    crossOrigin?: CrossOrigin;
    decoding?: "async" | "sync" | "auto";
    fetchPriority?: "high" | "low" | "auto";
    sizes?: string;
    srcSet?: string;
    useMap?: string;
  }
  interface IframeHTMLAttributes<T> extends HTMLAttributes<T>, Resource {
    allow?: string;
    allowFullScreen?: boolean;
    name?: string;
    sandbox?: string;
    srcDoc?: string;
    frameBorder?: string | number;
    scrolling?: string;
  }
  interface CanvasHTMLAttributes<T> extends HTMLAttributes<T> {
    height?: number | string;
    width?: number | string;
  }
  interface DialogHTMLAttributes<T> extends HTMLAttributes<T> {
    open?: boolean;
    onCancel?: ReactEventHandler<T>;
    onClose?: ReactEventHandler<T>;
    closedby?: "any" | "closerequest" | "none";
  }
  interface DetailsHTMLAttributes<T> extends HTMLAttributes<T> {
    open?: boolean;
    onToggle?: ReactEventHandler<T>;
    name?: string;
  }
  interface TableHTMLAttributes<T> extends HTMLAttributes<T> {
    cellPadding?: string | number;
    cellSpacing?: string | number;
    border?: number;
    width?: string | number;
  }
  interface TdHTMLAttributes<T> extends HTMLAttributes<T> {
    colSpan?: number;
    rowSpan?: number;
    headers?: string;
    scope?: string;
    abbr?: string;
    align?: "left" | "center" | "right" | "justify" | "char";
  }
  interface ThHTMLAttributes<T> extends TdHTMLAttributes<T> {}
  interface OlHTMLAttributes<T> extends HTMLAttributes<T> {
    start?: number;
    reversed?: boolean;
    type?: "1" | "a" | "A" | "i" | "I";
  }
  interface LiHTMLAttributes<T> extends HTMLAttributes<T> {
    value?: FieldValue;
  }
  interface TimeHTMLAttributes<T> extends HTMLAttributes<T> {
    dateTime?: string;
  }
  interface OutputHTMLAttributes<T> extends HTMLAttributes<T> {
    form?: string;
    htmlFor?: string;
    name?: string;
  }
  interface MediaHTMLAttributes<T> extends HTMLAttributes<T> {
    autoPlay?: boolean;
    controls?: boolean;
    controlsList?: string;
    crossOrigin?: CrossOrigin;
    loop?: boolean;
    muted?: boolean;
    playsInline?: boolean;
    preload?: string;
    src?: string;
  }
  interface AudioHTMLAttributes<T> extends MediaHTMLAttributes<T> {}
  interface VideoHTMLAttributes<T>
    extends MediaHTMLAttributes<T>, CanvasHTMLAttributes<T> {
    poster?: string;
    disablePictureInPicture?: boolean;
  }
  interface LinkHTMLAttributes<T> extends HTMLAttributes<T> {
    href?: string;
    as?: string;
    rel?: string;
    type?: string;
    crossOrigin?: CrossOrigin;
    media?: string;
    sizes?: string;
    integrity?: string;
  }
  interface ScriptHTMLAttributes<T> extends HTMLAttributes<T> {
    async?: boolean;
    defer?: boolean;
    type?: string;
    src?: string;
    crossOrigin?: CrossOrigin;
    integrity?: string;
    noModule?: boolean;
  }
  interface StyleHTMLAttributes<T> extends HTMLAttributes<T> {
    type?: string;
    media?: string;
    href?: string;
    precedence?: string;
  }
  interface MetaHTMLAttributes<T> extends HTMLAttributes<T> {
    name?: string;
    content?: string;
    charSet?: string;
    httpEquiv?: string;
  }
  interface AllHTMLAttributes<T> extends HTMLAttributes<T> {
    accept?: string;
    action?: Action;
    alt?: string;
    autoComplete?: string;
    checked?: boolean;
    disabled?: boolean;
    form?: string;
    href?: string;
    htmlFor?: string;
    height?: number | string;
    max?: number | string;
    min?: number | string;
    multiple?: boolean;
    name?: string;
    pattern?: string;
    placeholder?: string;
    readOnly?: boolean;
    rel?: string;
    required?: boolean;
    rows?: number;
    size?: number;
    src?: string;
    step?: number | string;
    target?: string;
    type?: string;
    value?: FieldValue;
    width?: number | string;
  }
  interface HTMLProps<T> extends ClassAttributes<T>, AllHTMLAttributes<T> {}
  type DetailedHTMLProps<A extends HTMLAttributes<T>, T> = ClassAttributes<T> &
    A;

  type SvgField<K extends string> = { [P in K]?: string | number | undefined };
  interface SVGAttributes<T>
    extends
      Common<T>,
      SvgField<
        | "x"
        | "y"
        | "x1"
        | "x2"
        | "y1"
        | "y2"
        | "width"
        | "height"
        | "cx"
        | "cy"
        | "r"
        | "rx"
        | "ry"
        | "dx"
        | "dy"
        | "fx"
        | "fy"
        | "fr"
        | "opacity"
        | "fillOpacity"
        | "strokeWidth"
        | "strokeOpacity"
        | "strokeDasharray"
        | "strokeDashoffset"
        | "strokeMiterlimit"
        | "pathLength"
        | "offset"
        | "stopOpacity"
        | "fontSize"
        | "fontWeight"
        | "letterSpacing"
        | "rotate"
        | "textLength"
        | "startOffset"
        | "markerWidth"
        | "markerHeight"
        | "orient"
        | "refX"
        | "refY"
        | "stdDeviation"
        | "scale"
        | "dur"
        | "repeatCount"
        | "begin"
        | "end"
        | "baselineShift"
        | "floodOpacity"
        | "values"
        | "colorInterpolationFilters"
      > {
    d?: string;
    fill?: string;
    color?: string;
    stroke?: string;
    fillRule?: "nonzero" | "evenodd" | "inherit";
    clipRule?: string;
    clipPath?: string;
    clipPathUnits?: string;
    strokeLinecap?: "butt" | "round" | "square" | "inherit";
    strokeLinejoin?: "round" | "bevel" | "miter" | "inherit";
    viewBox?: string;
    preserveAspectRatio?: string;
    points?: string;
    transform?: string;
    transformOrigin?: string;
    xmlns?: string;
    xmlnsXlink?: string;
    patternUnits?: string;
    patternContentUnits?: string;
    patternTransform?: string;
    gradientUnits?: string;
    gradientTransform?: string;
    stopColor?: string;
    href?: string;
    xlinkHref?: string;
    mask?: string;
    maskUnits?: string;
    filter?: string;
    vectorEffect?: string;
    pointerEvents?: string;
    cursor?: string;
    fontFamily?: string;
    fontStyle?: string;
    textAnchor?: string;
    dominantBaseline?: string;
    alignmentBaseline?: string;
    shapeRendering?: string;
    visibility?: string;
    markerStart?: string;
    markerEnd?: string;
    markerMid?: string;
    markerUnits?: string;
    focusable?: Bool | "auto";
    type?: string;
    in?: string;
    in2?: string;
    result?: string;
    floodColor?: string;
    attributeName?: string;
    from?: string;
    to?: string;
    mode?: string;
    operator?: string;
    overflow?: string;
  }
  interface SVGProps<T> extends SVGAttributes<T>, ClassAttributes<T> {}
  // Specialize tag-specific fields and let lib.dom supply the concrete
  // target and ref types. Shared HTML/SVG tag names follow the HTML map.
  interface ElementProps<T> {
    a: AnchorHTMLAttributes<T>;
    audio: AudioHTMLAttributes<T>;
    button: ButtonHTMLAttributes<T>;
    canvas: CanvasHTMLAttributes<T>;
    details: DetailsHTMLAttributes<T>;
    dialog: DialogHTMLAttributes<T>;
    fieldset: FieldsetHTMLAttributes<T>;
    form: FormHTMLAttributes<T>;
    iframe: IframeHTMLAttributes<T>;
    img: ImgHTMLAttributes<T>;
    input: InputHTMLAttributes<T>;
    label: LabelHTMLAttributes<T>;
    li: LiHTMLAttributes<T>;
    link: LinkHTMLAttributes<T>;
    meta: MetaHTMLAttributes<T>;
    ol: OlHTMLAttributes<T>;
    option: OptionHTMLAttributes<T>;
    output: OutputHTMLAttributes<T>;
    script: ScriptHTMLAttributes<T>;
    select: SelectHTMLAttributes<T>;
    style: StyleHTMLAttributes<T>;
    table: TableHTMLAttributes<T>;
    td: TdHTMLAttributes<T>;
    th: ThHTMLAttributes<T>;
    textarea: TextareaHTMLAttributes<T>;
    time: TimeHTMLAttributes<T>;
    video: VideoHTMLAttributes<T>;
    blockquote: HTMLAttributes<T> & { cite?: string };
    q: HTMLAttributes<T> & { cite?: string };
    optgroup: HTMLAttributes<T> & { label?: string; disabled?: boolean };
    source: HTMLAttributes<T> & {
      src?: string;
      srcSet?: string;
      media?: string;
      sizes?: string;
      type?: string;
    };
    progress: HTMLAttributes<T> & {
      max?: number | string;
      value?: number | string;
    };
    slot: HTMLAttributes<T> & { name?: string };
  }
  type HtmlTags = {
    [K in keyof HTMLElementTagNameMap]: ClassAttributes<
      HTMLElementTagNameMap[K]
    > &
      (K extends keyof ElementProps<unknown>
        ? ElementProps<HTMLElementTagNameMap[K]>[K]
        : HTMLAttributes<HTMLElementTagNameMap[K]>);
  };
  type VectorTags = {
    [K in Exclude<
      keyof SVGElementTagNameMap,
      keyof HTMLElementTagNameMap
    >]: SVGProps<SVGElementTagNameMap[K]>;
  };
  type WithDefaults<C, P> = C extends { defaultProps: infer D }
    ? P extends unknown
      ? Omit<P, keyof D> & Partial<Pick<P, Extract<keyof P, keyof D>>>
      : never
    : P;
  namespace JSX {
    type ElementType = string | JSXElementConstructor<any>;
    interface Element extends ReactElement<any, any> {}
    interface ElementClass extends Component<any> {
      render(): ReactNode;
    }
    interface ElementAttributesProperty {
      props: {};
    }
    interface ElementChildrenAttribute {
      children: {};
    }
    interface IntrinsicAttributes extends Attributes {}
    interface IntrinsicClassAttributes<T> extends ClassAttributes<T> {}
    interface IntrinsicElements extends HtmlTags, VectorTags {}
    type LibraryManagedAttributes<C, P> = C extends {
      readonly _result: infer L;
      readonly $$typeof: symbol;
    }
      ? WithDefaults<L, P>
      : C extends { readonly type: infer M; readonly $$typeof: symbol }
        ? WithDefaults<M, P>
        : WithDefaults<C, P>;
  }
}

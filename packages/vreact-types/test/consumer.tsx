import React, {
  createContext,
  forwardRef,
  lazy,
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useReducer,
  useSyncExternalStore,
} from "react";
import type {
  ComponentProps,
  ComponentPropsWithoutRef,
  ReactNode,
  RefCallback,
  CSSProperties,
} from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { jsxDEV } from "react/jsx-dev-runtime";
type IsAny<T> = 0 extends 1 & T ? true : false;
type Check<T extends false> = T;
type InputTarget = Parameters<
  NonNullable<ComponentProps<"input">["onChange"]>
>[0]["target"];
type TargetIsTyped = Check<IsAny<InputTarget>>;
type RefIsTyped = Check<IsAny<React.ElementRef<"svg">>>;
const Scope = createContext({ count: 0, active: false });
type ToggleProps = ComponentPropsWithoutRef<"button"> & { label: string };
const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(
  ({ label, ...rest }, ref) => (
    <button
      {...rest}
      ref={ref}
      aria-label={label}
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
    >
      {label}
    </button>
  ),
);
const Pin = memo(Toggle);
const Dialog = lazy(async () => ({
  default: ({ value }: { value: number }) => <dialog open>{value}</dialog>,
}));
const sample = () => 1;
const subscribe = (_fn: () => void) => () => {};
const table: CSSProperties = { padding: 6, display: "grid", fontWeight: 700 };
function Page({ children }: { children: ReactNode }) {
  const ctx = useContext(Scope);
  const [items, setItems] = useState<string[]>([]);
  const [count, update] = useReducer(
    (n: number, action: { step: number }) => n + action.step,
    ctx.count,
  );
  const ref = useRef<HTMLInputElement>(null);
  const focus: RefCallback<HTMLButtonElement> = (btn) => {
    btn?.focus();
    return () => {
      btn?.blur();
    };
  };
  const raw = useSyncExternalStore(subscribe, sample, sample);
  const desc = useMemo(() => String(count + raw), [count, raw]);
  useEffect(() => {
    ref.current?.select();
    return () => {
      ref.current?.blur();
    };
  }, []);
  const handle = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    return new FormData(event.currentTarget);
  };
  return (
    <Scope value={ctx}>
      <form onSubmit={handle}>
        <input
          ref={ref}
          type="number"
          onChange={(event) =>
            setItems((prev) => prev.concat(event.target.value))
          }
        />
        <textarea onChange={(event) => event.currentTarget.rows++} />
        <select
          onChange={(event) => update({ step: event.target.selectedIndex })}
        >
          <option value={1}>One</option>
        </select>
        <Pin type="button" label={desc} ref={focus} />
        <React.Suspense fallback={children}>
          <Dialog value={count} />
        </React.Suspense>
        <table style={table}>
          <tbody>
            {items.map((s, i) => (
              <tr key={i}>
                <td>{s}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </form>
      <canvas
        onWheel={(event) => (event.currentTarget.width += event.deltaY)}
        onDrop={(e) => e.dataTransfer.files.item(0)}
      />
      <svg viewBox="0 0 50 50">
        <path
          d="M0 0"
          strokeLinecap="round"
          onClick={(e) => e.currentTarget.getTotalLength()}
        />
      </svg>
    </Scope>
  );
}
class Boundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (info.componentStack) this.setState({ failed: true });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
const tree = (
  <Boundary>
    <Page>Loading</Page>
  </Boundary>
);
const panel = React.createElement(Toggle, { label: "menu" });
const changed = React.cloneElement(panel, { label: "open" });
const parts = React.Children.toArray([changed, tree]);
const generated = jsxs("div", {
  children: [
    jsx("span", {}),
    jsxDEV("p", {}, undefined, false, undefined, undefined),
  ],
});
// @ts-expect-error A required component prop is absent.
const missing = <Pin type="submit" />;
// @ts-expect-error A div cannot accept an SVG ref.
const wrong = <div ref={React.createRef<SVGSVGElement>()} />;
// @ts-expect-error Wrong form control attribute.
const invalid = <button type="password" />;
// @ts-expect-error Input event target is not a table cell.
const badInput = <input onChange={(e) => e.target.colSpan++} />;
// @ts-expect-error Ref cleanup cannot return a number.
const badRef: RefCallback<HTMLDivElement> = (el) => () => 42;
// @ts-expect-error Effect cleanup cannot return a number.
useEffect(() => () => 1, []);
// @ts-expect-error Ordinary object children cannot render.
const badChild = <Page>{{ label: "oops" }}</Page>;
// @ts-expect-error Invalid style key.
const badStyle = <span style={{ textAlignn: "center" }} />;
// @ts-expect-error Unknown intrinsic names must remain errors.
const badTag = <notarealtag />;
// @ts-expect-error State update must preserve the inferred type.
useState(42)[1]("x");
// @ts-expect-error JSX events do not erase native target types.
const badSvg = <svg onClick={(e) => e.currentTarget.checked} />;

// Intrinsic tags and named attributes observed on application JSX.
// Data attributes are an open-ended JSX convention.
const surface = {
  a: ["className", "href", "key", "onClick", "rel", "target", "title"],
  article: ["className", "key", "ref"],
  aside: ["aria-label", "className", "key"],
  b: [],
  bdi: [],
  blockquote: [],
  br: ["key"],
  button: [
    "aria-busy",
    "aria-controls",
    "aria-current",
    "aria-disabled",
    "aria-expanded",
    "aria-haspopup",
    "aria-label",
    "aria-pressed",
    "className",
    "dir",
    "disabled",
    "key",
    "onClick",
    "onDragLeave",
    "onDragOver",
    "onDrop",
    "onKeyDown",
    "onLostPointerCapture",
    "onMouseDown",
    "onPointerCancel",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
    "ref",
    "style",
    "tabIndex",
    "title",
    "type",
  ],
  canvas: [
    "aria-hidden",
    "aria-label",
    "className",
    "height",
    "key",
    "onLostPointerCapture",
    "onPointerCancel",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
    "ref",
    "role",
    "style",
    "tabIndex",
    "width",
  ],
  caption: ["className"],
  circle: [
    "className",
    "cx",
    "cy",
    "fill",
    "fillOpacity",
    "key",
    "onMouseDown",
    "opacity",
    "r",
    "stroke",
    "strokeDasharray",
    "strokeDashoffset",
    "strokeLinecap",
    "strokeOpacity",
    "strokeWidth",
    "style",
    "transform",
  ],
  clipPath: ["id"],
  code: ["aria-hidden", "key"],
  defs: [],
  details: ["className", "key", "onToggle"],
  dialog: ["aria-label", "className", "onCancel", "ref"],
  div: ["className", "key", "onClick", "ref", "role", "style"],
  ellipse: ["cx", "cy", "fill", "rx", "ry"],
  em: ["key"],
  fieldset: ["className"],
  figcaption: ["aria-atomic", "aria-live"],
  figure: ["className", "key", "ref"],
  footer: ["className"],
  form: ["aria-label", "className", "name", "noValidate", "onSubmit"],
  g: [
    "className",
    "clipPath",
    "fill",
    "key",
    "stroke",
    "strokeOpacity",
    "strokeWidth",
    "style",
    "transform",
  ],
  h1: ["className", "style"],
  h2: ["className", "key", "ref", "style", "tabIndex"],
  h3: ["className", "key", "ref", "style", "tabIndex"],
  h4: ["className"],
  header: ["className"],
  hr: ["className"],
  i: [],
  iframe: [
    "allow",
    "allowFullScreen",
    "className",
    "key",
    "ref",
    "referrerPolicy",
    "sandbox",
    "src",
    "style",
    "title",
  ],
  img: [
    "alt",
    "className",
    "decoding",
    "height",
    "key",
    "loading",
    "onError",
    "src",
    "style",
    "width",
  ],
  input: [
    "accept",
    "aria-expanded",
    "aria-label",
    "autoCapitalize",
    "autoComplete",
    "autoCorrect",
    "checked",
    "className",
    "disabled",
    "hidden",
    "inputMode",
    "key",
    "max",
    "maxLength",
    "min",
    "multiple",
    "name",
    "onBlur",
    "onChange",
    "onClick",
    "onFocus",
    "onInput",
    "onKeyDown",
    "onPaste",
    "pattern",
    "placeholder",
    "ref",
    "required",
    "role",
    "style",
    "type",
    "value",
  ],
  kbd: [],
  label: ["className", "style"],
  li: ["className", "key", "style"],
  line: [
    "key",
    "stroke",
    "strokeDasharray",
    "strokeWidth",
    "x1",
    "x2",
    "y1",
    "y2",
  ],
  linearGradient: ["id"],
  main: ["aria-label", "className", "id", "tabIndex"],
  mark: [],
  nav: ["aria-label", "aria-labelledby", "className"],
  ol: ["className", "type"],
  option: ["key", "value"],
  output: ["aria-label", "className", "hidden"],
  p: ["className", "dir", "key", "role"],
  path: [
    "className",
    "clipRule",
    "d",
    "fill",
    "fillOpacity",
    "fillRule",
    "key",
    "opacity",
    "stroke",
    "strokeDasharray",
    "strokeLinejoin",
    "strokeMiterlimit",
    "strokeOpacity",
    "strokeWidth",
    "transform",
  ],
  pattern: ["height", "id", "patternUnits", "width", "x", "y"],
  polygon: ["fill", "points", "stroke", "strokeWidth"],
  polyline: ["fill", "points", "stroke", "strokeWidth"],
  pre: ["className", "key"],
  rect: [
    "className",
    "fill",
    "height",
    "key",
    "opacity",
    "rx",
    "stroke",
    "strokeWidth",
    "width",
    "x",
    "y",
  ],
  search: ["className"],
  section: ["aria-label", "className", "dir", "ref"],
  select: ["aria-label", "onChange", "value"],
  small: [],
  span: [
    "aria-hidden",
    "aria-label",
    "aria-valuemax",
    "aria-valuemin",
    "aria-valuenow",
    "className",
    "dangerouslySetInnerHTML",
    "dir",
    "id",
    "key",
    "onKeyDown",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
    "ref",
    "role",
    "style",
    "tabIndex",
    "title",
  ],
  stop: ["offset", "stopColor", "stopOpacity"],
  strong: ["className", "dir", "key", "style"],
  style: [],
  sub: [],
  summary: ["className"],
  sup: [],
  svg: [
    "aria-hidden",
    "aria-label",
    "className",
    "fill",
    "height",
    "key",
    "preserveAspectRatio",
    "role",
    "stroke",
    "strokeLinecap",
    "strokeLinejoin",
    "strokeWidth",
    "style",
    "viewBox",
    "width",
    "xmlns",
  ],
  table: ["className", "ref"],
  tbody: [],
  td: ["className", "key", "style"],
  text: [
    "className",
    "fill",
    "fontFamily",
    "fontSize",
    "fontStyle",
    "fontWeight",
    "key",
    "textAnchor",
    "x",
    "y",
  ],
  textarea: [
    "aria-invalid",
    "aria-label",
    "className",
    "onChange",
    "onCompositionEnd",
    "onCompositionStart",
    "onKeyDown",
    "ref",
    "spellCheck",
    "value",
  ],
  th: ["className", "key", "scope", "title"],
  thead: [],
  time: ["dateTime"],
  title: [],
  tr: ["key"],
  u: [],
  ul: ["className", "key"],
  use: ["xlinkHref"],
} satisfies {
  [T in keyof React.JSX.IntrinsicElements]?: (keyof React.JSX.IntrinsicElements[T])[];
};

// Checking a wrapper's metadata must preserve the class's defaulted prop.
class WithSize extends React.Component<{ size: number; label: string }> {
  static defaultProps = { size: 16 };
  render() {
    return (
      <span style={{ fontSize: this.props.size }}>{this.props.label}</span>
    );
  }
}
const DeferredSize = lazy(async () => ({ default: WithSize }));
const MemoSize = memo(WithSize);
const sized = (
  <>
    <DeferredSize label="a" />
    <MemoSize label="b" />
  </>
);
// @ts-expect-error Only size has a default.
const missingLabel = <DeferredSize size={24} />;

// Feature groups keep property names closed while allowing the host to
// choose its units for distances and times.
export type Globals =
  | "inherit"
  | "initial"
  | "revert"
  | "revert-layer"
  | "unset";
type Length = string | 0;
type Value<T> = Globals | T;
type Fields<K extends string, T> = { [P in K]?: Value<T> | undefined };
type Axis = "Block" | "Inline";
type Facing = "Left" | "Right" | "Top" | "Bottom";
type Edge = "" | Facing | Axis | `${Axis}${"Start" | "End"}`;
type Corner =
  | `${"Top" | "Bottom"}${"Left" | "Right"}`
  | `${"Start" | "End"}${"Start" | "End"}`;
type LineStyle = Value<
  | "none"
  | "hidden"
  | "dotted"
  | "dashed"
  | "solid"
  | "double"
  | "groove"
  | "ridge"
  | "inset"
  | "outset"
>;
type Blend =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "color-burn"
  | "hard-light"
  | "soft-light"
  | "difference"
  | "exclusion"
  | "hue"
  | "saturation"
  | "color"
  | "luminosity"
  | "plus-lighter"
  | "plus-darker";

// Named values are also consumed directly by theme and component types.
export namespace Property {
  type Color = string;
  type BackgroundColor = Color;
  type Border<TLength = Length> = string | TLength;
  type BorderRadius<TLength = Length> = string | TLength;
  type BoxShadow = string;
  type FontFamily = string;
  type FontWeight = Value<
    number | (string & {}) | "normal" | "bold" | "bolder" | "lighter"
  >;
  type FontSize<TLength = Length> = string | TLength;
  type LineHeight<TLength = Length> = string | number | TLength;
  type LetterSpacing<TLength = Length> = string | TLength;
  type Width<TLength = Length> = string | TLength;
  type Height<TLength = Length> = string | TLength;
  type Margin<TLength = Length> = string | TLength;
  type Padding<TLength = Length> = string | TLength;
  type Position = Value<
    "relative" | "absolute" | "static" | "fixed" | "sticky" | "-webkit-sticky"
  >;
  type Display = string;
  type BoxSizing = Value<"border-box" | "content-box">;
  type ZIndex = number | string;
  type Opacity = number | string;
  type TextAlign = Value<
    | "start"
    | "end"
    | "left"
    | "right"
    | "center"
    | "justify"
    | "match-parent"
    | "-webkit-center"
    | "-webkit-left"
    | "-webkit-right"
    | "justify-all"
  >;
  type FlexDirection = Value<
    "column" | "column-reverse" | "row" | "row-reverse"
  >;
  type FlexWrap = Value<(string & {}) | "nowrap" | "wrap" | "wrap-reverse">;
  type AlignItems = string;
  type JustifyContent = string;
  type Overflow = Value<
    | "auto"
    | "clip"
    | "hidden"
    | "scroll"
    | "visible"
    | "-moz-hidden-unscrollable"
  >;
  type Visibility = Value<"visible" | "hidden" | "collapse">;
  type PointerEvents = Value<
    | "auto"
    | "all"
    | "none"
    | "fill"
    | "stroke"
    | "painted"
    | "visible"
    | "visibleFill"
    | "visiblePainted"
    | "visibleStroke"
    | "bounding-box"
  >;
  type UserSelect = Value<
    "auto" | "none" | "text" | "all" | "contain" | "-moz-none"
  >;
  type WhiteSpace = string;
  type Transform = string;
  type Transition<TTime = string> = string | TTime;
  type Cursor = string;
  type ObjectFit = Value<"fill" | "contain" | "cover" | "none" | "scale-down">;
  type Appearance = Value<
    | "none"
    | "auto"
    | "menulist-button"
    | "textfield"
    | "button"
    | "checkbox"
    | "listbox"
    | "menulist"
    | "meter"
    | "progress-bar"
    | "push-button"
    | "radio"
    | "searchfield"
    | "slider-horizontal"
    | "square-button"
    | "textarea"
  >;
  type Animation<TTime = string> = string | TTime;
}
type Dimensions<L> = Fields<
  Uncapitalize<`${"" | "min" | "max"}${"Width" | "Height" | "BlockSize" | "InlineSize"}`>,
  L | string
> &
  Fields<"boxSizing", Property.BoxSizing> &
  Fields<"aspectRatio", number | string> &
  Fields<
    | "top"
    | "right"
    | "bottom"
    | "left"
    | `${"padding" | "margin" | "inset" | "scrollPadding" | "scrollMargin"}${Edge}`,
    L | string
  > &
  Fields<"position", Property.Position> &
  Fields<"float", "left" | "right" | "inline-start" | "inline-end" | "none"> &
  Fields<
    "clear",
    "left" | "right" | "both" | "inline-start" | "inline-end" | "none"
  > &
  Fields<"zIndex", Property.ZIndex> &
  Fields<"visibility", Property.Visibility> &
  Fields<
    | "overflow"
    | "overflowClipMargin"
    | "clip"
    | "clipPath"
    | "clipRule"
    | "contain"
    | "container"
    | "containerType"
    | "containerName"
    | "containIntrinsicSize",
    string
  > &
  Fields<`overflow${"X" | "Y" | Axis}`, Property.Overflow> &
  Fields<
    | `overscrollBehavior${"" | "X" | "Y" | Axis}`
    | "scrollbarColor"
    | "scrollbarGutter"
    | "scrollSnapAlign"
    | "scrollSnapType",
    string
  > &
  Fields<"scrollBehavior", "auto" | "smooth"> &
  Fields<"scrollbarWidth", "auto" | "thin" | "none"> &
  Fields<"objectFit", Property.ObjectFit> &
  Fields<"objectPosition", L | string> &
  Fields<
    | "display"
    | "columns"
    | "columnFill"
    | "columnSpan"
    | "breakBefore"
    | "breakAfter"
    | "breakInside"
    | "pageBreakBefore"
    | "pageBreakAfter"
    | "pageBreakInside"
    | "captionSide"
    | "listStyle"
    | "listStyleImage"
    | "listStyleType",
    string
  > &
  Fields<"listStylePosition", "inside" | "outside"> &
  Fields<"columnCount" | "orphans" | "widows", number | string> &
  Fields<"tableLayout", "fixed" | "auto"> &
  Fields<"emptyCells", "hide" | "show">;
type Layout<L> = Fields<"flexDirection", Property.FlexDirection> &
  Fields<"flexWrap", Property.FlexWrap> &
  Fields<"flex" | "flexGrow" | "flexShrink" | "order", number | string> &
  Fields<
    | "flexFlow"
    | "grid"
    | "gridTemplate"
    | "gridTemplateAreas"
    | "gridArea"
    | "gridAutoFlow",
    string
  > &
  Fields<
    | "gridTemplateColumns"
    | "gridTemplateRows"
    | "gridAutoRows"
    | "gridAutoColumns",
    L | string
  > &
  Fields<`grid${"Row" | "Column"}${"" | "Start" | "End"}`, number | string> &
  Fields<
    | "gap"
    | "gridGap"
    | "columnGap"
    | "rowGap"
    | "gridColumnGap"
    | "gridRowGap"
    | "columnWidth"
    | "flexBasis",
    L | string
  > &
  Fields<
    `${"place" | "justify" | "align"}${"Items" | "Self" | "Content"}`,
    string
  >;
type Paint<L> = Fields<
  `border${Edge}${"" | "Width"}` | `border${"" | Corner}Radius`,
  L | string
> &
  Fields<
    | `border${Edge}Color`
    | "borderStyle"
    | "borderInlineStyle"
    | "borderBlockStyle",
    string
  > &
  Fields<
    | `border${Facing | `${Axis}${"Start" | "End"}`}Style`
    | "outlineStyle"
    | "columnRuleStyle",
    LineStyle
  > &
  Fields<
    | "borderImage"
    | "borderImageRepeat"
    | "borderImageSource"
    | "outlineColor"
    | "columnRuleColor"
    | "boxShadow"
    | "boxDecorationBreak",
    string
  > &
  Fields<
    "borderImageSlice" | "borderImageOutset" | "borderImageWidth",
    string | number
  > &
  Fields<"borderCollapse", "collapse" | "separate"> &
  Fields<
    | "borderSpacing"
    | "outline"
    | "outlineOffset"
    | "outlineWidth"
    | "columnRule"
    | "columnRuleWidth",
    L | string
  > &
  Fields<"opacity", Property.Opacity> &
  Fields<
    | "color"
    | "colorScheme"
    | "accentColor"
    | "caretColor"
    | "backgroundColor"
    | "backgroundImage"
    | "backgroundBlendMode"
    | "backgroundOrigin"
    | "backgroundClip"
    | "backgroundAttachment"
    | "backgroundRepeat"
    | "filter"
    | "backdropFilter"
    | "mask"
    | "maskImage"
    | "maskMode"
    | "maskComposite"
    | "maskRepeat"
    | "maskClip"
    | "maskOrigin"
    | "imageRendering"
    | "shapeOutside",
    string
  > &
  Fields<
    | "background"
    | "backgroundSize"
    | "backgroundPosition"
    | "backgroundPositionX"
    | "backgroundPositionY"
    | "maskPosition"
    | "maskSize"
    | "shapeMargin",
    L | string
  > &
  Fields<"isolation", "isolate" | "auto"> &
  Fields<"mixBlendMode", Blend> &
  Fields<"forcedColorAdjust", "auto" | "none" | "preserve-parent-color">;
type Text<L> = Fields<
  | "font"
  | "fontFamily"
  | "fontStyle"
  | "fontStretch"
  | "fontFeatureSettings"
  | "fontVariationSettings"
  | "fontVariant"
  | "fontVariantCaps"
  | "fontVariantLigatures"
  | "fontVariantNumeric"
  | "fontSynthesis"
  | "textShadow"
  | "textRendering"
  | "textOverflow"
  | "textDecorationLine"
  | "textDecorationColor"
  | "textEmphasis"
  | "textWrap"
  | "textWrapMode"
  | "textWrapStyle"
  | "whiteSpace"
  | "whiteSpaceCollapse"
  | "unicodeBidi"
  | "quotes"
  | "content"
  | "counterIncrement"
  | "counterReset"
  | "counterSet",
  string
> &
  Fields<"fontKerning", "auto" | "none" | "normal"> &
  Fields<"fontWeight", Property.FontWeight> &
  Fields<
    | "fontSize"
    | "letterSpacing"
    | "wordSpacing"
    | "textIndent"
    | "textUnderlineOffset"
    | "textDecoration"
    | "textDecorationThickness"
    | "verticalAlign",
    L | string
  > &
  Fields<
    "lineHeight" | "fontSizeAdjust" | "tabSize" | "lineClamp",
    number | string
  > &
  Fields<"textAlign", Property.TextAlign> &
  Fields<
    "textAlignLast",
    "auto" | "start" | "end" | "left" | "right" | "center" | "justify"
  > &
  Fields<
    "textDecorationStyle",
    "double" | "solid" | "wavy" | "dotted" | "dashed"
  > &
  Fields<"direction", "ltr" | "rtl"> &
  Fields<
    "writingMode",
    | "horizontal-tb"
    | "vertical-rl"
    | "vertical-lr"
    | "sideways-rl"
    | "sideways-lr"
  > &
  Fields<
    "textTransform",
    | "none"
    | "capitalize"
    | "uppercase"
    | "lowercase"
    | "full-width"
    | "full-size-kana"
    | "math-auto"
  > &
  Fields<
    "wordBreak",
    "normal" | "break-all" | "break-word" | "keep-all" | "auto-phrase"
  > &
  Fields<"overflowWrap" | "wordWrap", "normal" | "break-word" | "anywhere"> &
  Fields<"hyphens", "auto" | "manual" | "none">;
type Effects<L, T> = Fields<
  | "animation"
  | "transition"
  | "animationDelay"
  | "animationDuration"
  | "transitionDelay"
  | "transitionDuration",
  T | string
> &
  Fields<
    | "animationName"
    | "animationDirection"
    | "animationPlayState"
    | "animationFillMode"
    | "animationTimingFunction"
    | "animationTimeline"
    | "animationRange"
    | "transitionBehavior"
    | "transitionProperty"
    | "transitionTimingFunction"
    | "transform"
    | "rotate"
    | "offset"
    | "offsetPath"
    | "willChange"
    | "viewTransitionName",
    string
  > &
  Fields<
    | "perspective"
    | "perspectiveOrigin"
    | "transformOrigin"
    | "translate"
    | "offsetDistance",
    L | string
  > &
  Fields<"animationIterationCount" | "scale" | "zoom", string | number> &
  Fields<"transformStyle", "flat" | "preserve-3d"> &
  Fields<"backfaceVisibility", "hidden" | "visible"> &
  Fields<"cursor" | "touchAction", string> &
  Fields<"pointerEvents", Property.PointerEvents> &
  Fields<"appearance", Property.Appearance> &
  Fields<
    "resize",
    "none" | "both" | "horizontal" | "vertical" | "block" | "inline"
  > &
  Fields<"userSelect", Property.UserSelect>;

export interface StandardProperties<TLength = Length, TTime = string>
  extends
    Dimensions<TLength>,
    Layout<TLength>,
    Paint<TLength>,
    Text<TLength>,
    Effects<TLength, TTime> {}
type Vector<L> = Fields<
  | "fill"
  | "stroke"
  | "stopColor"
  | "floodColor"
  | "lightingColor"
  | "marker"
  | "markerStart"
  | "markerMid"
  | "markerEnd"
  | "shapeRendering"
  | "textAnchor"
  | "dominantBaseline"
  | "alignmentBaseline"
  | "vectorEffect"
  | "paintOrder"
  | "strokeLinecap"
  | "strokeLinejoin"
  | "colorInterpolation"
  | "colorInterpolationFilters"
  | "d",
  string
> &
  Fields<
    | "fillOpacity"
    | "floodOpacity"
    | "stopOpacity"
    | "strokeOpacity"
    | "strokeMiterlimit"
    | "strokeWidth"
    | "strokeDasharray"
    | "strokeDashoffset",
    string | number
  > &
  Fields<"fillRule", "nonzero" | "evenodd"> &
  Fields<
    "cx" | "cy" | "r" | "rx" | "ry" | "x" | "y" | "baselineShift",
    L | string
  >;
export interface SvgProperties<
  TLength = Length,
  TTime = string,
> extends Vector<TLength> {}
type Browser<L, T> = Fields<
  "WebkitLineClamp" | "WebkitBoxFlex" | "msFlex",
  string | number
> &
  Fields<"msUserSelect", "text" | "none" | "element"> &
  Fields<"WebkitUserSelect" | "MozUserSelect", Property.UserSelect> &
  Fields<
    | "WebkitAppearance"
    | "MozAppearance"
    | "WebkitMask"
    | "WebkitMaskImage"
    | "WebkitMaskRepeat"
    | "WebkitMaskComposite"
    | "WebkitTextFillColor"
    | "WebkitTextStrokeColor"
    | "WebkitBackgroundClip"
    | "WebkitTapHighlightColor"
    | "WebkitBackdropFilter"
    | "WebkitBoxOrient"
    | "WebkitFontSmoothing"
    | "MozOsxFontSmoothing"
    | "WebkitTransform"
    | "WebkitTransformOrigin"
    | "WebkitOverflowScrolling"
    | "WebkitTouchCallout"
    | "WebkitTextSizeAdjust"
    | "msTextSizeAdjust"
    | "MozBoxSizing",
    string
  > &
  Fields<
    | "WebkitMaskPosition"
    | "WebkitMaskSize"
    | "WebkitTextStroke"
    | "WebkitTextStrokeWidth",
    L | string
  > &
  Fields<"WebkitTransition" | "WebkitAnimation", T | string>;
export interface VendorProperties<
  TLength = Length,
  TTime = string,
> extends Browser<TLength, TTime> {}

// Interfaces preserve declaration merging for application-defined variables.
export interface Properties<TLength = Length, TTime = string>
  extends
    StandardProperties<TLength, TTime>,
    SvgProperties<TLength, TTime>,
    VendorProperties<TLength, TTime> {}
export type Fallback<P> = {
  [K in keyof P]: P[K] | readonly NonNullable<P[K]>[];
};
export type PropertiesFallback<TLength = Length, TTime = string> = Fallback<
  Properties<TLength, TTime>
>;
export type StandardPropertiesFallback<
  TLength = Length,
  TTime = string,
> = Fallback<StandardProperties<TLength, TTime>>;
export type SvgPropertiesFallback<TLength = Length, TTime = string> = Fallback<
  SvgProperties<TLength, TTime>
>;
export type VendorPropertiesFallback<
  TLength = Length,
  TTime = string,
> = Fallback<VendorProperties<TLength, TTime>>;

type Dash<S extends string> = S extends `${infer C}${infer Rest}`
  ? `${C extends Lowercase<C> ? C : `-${Lowercase<C>}`}${Dash<Rest>}`
  : "";
type Hyphenate<T> = {
  [K in keyof T as K extends string
    ? K extends `ms${string}`
      ? `-${Dash<K>}`
      : Dash<K>
    : never]: T[K];
};
export type PropertiesHyphen<TLength = Length, TTime = string> = Hyphenate<
  Properties<TLength, TTime>
>;
export type PropertiesHyphenFallback<
  TLength = Length,
  TTime = string,
> = Fallback<PropertiesHyphen<TLength, TTime>>;
export type StandardPropertiesHyphen<
  TLength = Length,
  TTime = string,
> = Hyphenate<StandardProperties<TLength, TTime>>;
export type VendorPropertiesHyphen<
  TLength = Length,
  TTime = string,
> = Hyphenate<VendorProperties<TLength, TTime>>;
export type SvgPropertiesHyphen<TLength = Length, TTime = string> = Hyphenate<
  SvgProperties<TLength, TTime>
>;

export type SimplePseudos =
  | ":active"
  | ":any-link"
  | ":autofill"
  | ":checked"
  | ":default"
  | ":disabled"
  | ":empty"
  | ":enabled"
  | ":first"
  | ":first-child"
  | ":first-of-type"
  | ":focus"
  | ":focus-visible"
  | ":focus-within"
  | ":fullscreen"
  | ":hover"
  | ":indeterminate"
  | ":invalid"
  | ":last-child"
  | ":last-of-type"
  | ":link"
  | ":modal"
  | ":only-child"
  | ":only-of-type"
  | ":optional"
  | ":placeholder-shown"
  | ":read-only"
  | ":read-write"
  | ":required"
  | ":root"
  | ":scope"
  | ":target"
  | ":valid"
  | ":visited"
  | ":before"
  | ":after"
  | ":first-letter"
  | ":first-line"
  | "::after"
  | "::backdrop"
  | "::before"
  | "::first-letter"
  | "::first-line"
  | "::marker"
  | "::placeholder"
  | "::selection"
  | "::file-selector-button"
  | "::-webkit-scrollbar"
  | "::-webkit-scrollbar-thumb"
  | "::-webkit-scrollbar-track";
export type AdvancedPseudos =
  | ":dir"
  | ":has"
  | ":is"
  | ":lang"
  | ":not"
  | ":nth-child"
  | ":nth-last-child"
  | ":nth-last-of-type"
  | ":nth-of-type"
  | ":where"
  | "::part"
  | "::slotted";
export type Pseudos = SimplePseudos | AdvancedPseudos;
export namespace AtRule {
  interface FontFace {
    fontFamily?: string;
    fontStyle?: string;
    fontWeight?: number | string;
    fontDisplay?: "auto" | "block" | "swap" | "fallback" | "optional";
    fontStretch?: string;
    src?: string;
    unicodeRange?: string;
    fontFeatureSettings?: string;
    fontVariationSettings?: string;
    sizeAdjust?: string;
  }
}

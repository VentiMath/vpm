"use strict";
// Build the data files consumed by CSS Tree. No external grammar files
// are read. The source of truth is these rules plus VPM's color names.
const fs = require("node:fs");
const path = require("node:path");
const t = Object.create(null),
  p = Object.create(null),
  rules = Object.create(null);
function set(names, syntax) {
  for (const key of names.split(" ")) {
    if (key in p) throw new Error("Duplicate CSS property " + key);
    p[key] = syntax;
  }
}
function words(s) {
  return s.split(" ").join(" | ");
}
// CSS Tree checks the function name before it evaluates the arguments.
// Keep each alias separate even when it accepts exactly the same arguments.
function functions(names, args) {
  return names
    .split(" ")
    .map((fn) => {
      t[fn + "()"] = fn + "( " + args + " )";
      return "<" + fn + "()>";
    })
    .join(" | ");
}
const unit = "<length-percentage>",
  nonnegative = "<length-percentage [0,∞]>",
  side = "top right bottom left".split(" "),
  logical = ["block", "inline"];
t["length-percentage"] = "<length> | <percentage>";
t["angle-percentage"] = "<angle> | <percentage>";
t["number-percentage"] = "<number> | <percentage>";
t["alpha-value"] = "<number-percentage>";
t["named-color"] = Object.keys(require("../vcss-color-keywords"))
  .sort()
  .join(" | ");
t["system-color"] = words(
  "accentcolor accentcolortext activetext buttonborder buttonface buttontext canvas canvastext field fieldtext graytext highlight highlighttext linktext mark marktext selecteditem selecteditemtext visitedtext",
);
t["predefined-rgb"] = words(
  "srgb srgb-linear display-p3 prophoto-rgb a98-rgb rec2020",
);
t["rectangular-color-space"] =
  "<predefined-rgb> | xyz | xyz-d50 | xyz-d65 | lab | oklab";
t["polar-color-space"] = words("hsl hwb lch oklch");
t["custom-color-space"] = "<dashed-ident>";
t["color-interpolation-method"] =
  "in [ <rectangular-color-space> | <polar-color-space> [ [ shorter | longer | increasing | decreasing ] hue ]? | <custom-color-space> ]";
const component = "[ none | <number-percentage> ]",
  opacity = "[ / [ none | <alpha-value> ] ]?",
  hue = "[ none | <number> | <angle> ]";
t["predefined-rgb-params"] = "<predefined-rgb> " + component + "{3}";
const colors = [];
colors.push(
  functions(
    "rgb rgba",
    component +
      "{3} " +
      opacity +
      " | [ <number>#{3} | <percentage>#{3} ] [ , <alpha-value> ]?",
  ),
);
colors.push(
  functions(
    "hsl hsla",
    hue +
      " " +
      component +
      "{2} " +
      opacity +
      " | [ <angle> | <number> ] , <percentage> , <percentage> [ , <alpha-value> ]?",
  ),
);
colors.push(functions("hwb", hue + " " + component + "{2} " + opacity));
colors.push(functions("lab oklab", component + "{3} " + opacity));
colors.push(functions("lch oklch", component + "{2} " + hue + " " + opacity));
t["light-dark()"] = "light-dark( <color> , <color> )";
t["color-base"] = [
  "<hex-color>",
  "<named-color>",
  "transparent",
  "<color()>",
  "<color-mix()>",
  ...colors,
].join(" | ");
t.color =
  "currentcolor | <color-base> | <system-color> | <light-dark()> | <color-mix()>";
set(
  "color background-color text-decoration-color flood-color stop-color lighting-color -webkit-tap-highlight-color -webkit-text-fill-color -webkit-text-stroke-color",
  "<color>",
);
set("caret-color accent-color", "auto | <color>");
set("opacity fill-opacity stroke-opacity", "<alpha-value>");
set(
  "fill stroke",
  "none | <color> | <url> [ none | <color> ]? | context-fill | context-stroke",
);
set("color-scheme", "normal | [ light | dark | <custom-ident> ]+ && only?");

// Box geometry and anchored overlays
t.position =
  "[ left | right | top | bottom | center | <length-percentage> ] | [ left | right | center | <length-percentage> ] [ top | bottom | center | <length-percentage> ] | [ left | right | center ] && [ top | bottom | center ] | [ [ left | right ] <length-percentage> ] && [ [ top | bottom ] <length-percentage> ]";
t["anchor-size"] = words("width height block inline self-block self-inline");
t["anchor-size()"] =
  "anchor-size( [ <dashed-ident> || <anchor-size> ]? [ , <length-percentage> ]? )";
t["anchor()"] =
  "anchor( <dashed-ident>? [ top | left | right | bottom | inside | outside | center | start | end | self-start | self-end | <percentage> ] [ , <length-percentage> ]? )";
set("anchor-name", "none | <dashed-ident>#");
set("position-anchor", "auto | <dashed-ident>");
set("position-area", "none | <position-area>");
set(
  "position-try-fallbacks",
  "none | [ <position-area> | [ <dashed-ident> || [ flip-block || flip-inline || flip-start ] ] ]#",
);
set("position", "static | relative | absolute | fixed | sticky");
set("z-index", "auto | <integer>");
set("box-sizing", "content-box | border-box");
set("aspect-ratio", "auto || [ <number [0,∞]> [ / <number [0,∞]> ]? ]");
set("object-fit", words("fill contain cover none scale-down"));
set("object-position", "<position>");
set(
  "contain",
  "none | strict | content | [ size | inline-size ] || style || paint || layout",
);
set("contain-intrinsic-size", "[ auto? [ none | <length [0,∞]> ] ]{1,2}");
set("content-visibility", "auto | hidden | visible");
set(
  "container",
  "[ none | <custom-ident>+ ] [ / [ normal | size | inline-size | scroll-state ] ]?",
);
for (const prefix of ["", "min-", "max-"])
  set(
    ["width", "height", "inline-size", "block-size"]
      .map((k) => prefix + k)
      .join(" "),
    (prefix === "max-" ? "none" : "auto") +
      " | " +
      nonnegative +
      " | max-content | min-content | fit-content | fit-content( " +
      nonnegative +
      " ) | stretch | <anchor-size()> | calc-size( [ auto | any | min-content | max-content | <length-percentage> ] , <length-percentage> )",
  );
for (const [name, rule] of Object.entries({
  padding: nonnegative,
  margin: "auto | " + unit + " | <anchor-size()>",
  inset: "auto | " + unit + " | <anchor()> | <anchor-size()>",
  "scroll-margin": "<length>",
  "scroll-padding": "auto | " + nonnegative,
})) {
  set(name, "[ " + rule + " ]{1,4}");
  for (const k of side) set((name === "inset" ? "" : name + "-") + k, rule);
  for (const axis of logical) {
    const base = name + "-" + axis;
    set(base, "[ " + rule + " ]{1,2}");
    set(base + "-start " + base + "-end", rule);
  }
}
t["line-width"] = "thin | medium | thick | <length>";
t["line-style"] = words(
  "none hidden solid dotted dashed double groove ridge inset outset",
);
const line = "<line-width> || <line-style> || <color>";
for (const edge of [
  "",
  ...side,
  ...logical,
  ...logical.flatMap((k) => [k + "-start", k + "-end"]),
]) {
  const name = edge ? "border-" + edge : "border";
  set(name, line);
  for (const kind of ["width", "color", "style"])
    set(
      name + "-" + kind,
      (kind === "color" ? "<color>" : "<line-" + kind + ">") +
        (edge === "" ? "{1,4}" : logical.includes(edge) ? "{1,2}" : ""),
    );
}
set("border-spacing", "<length>{1,2}");
set("border-collapse", "collapse | separate");
set("border-radius", nonnegative + "{1,4} [ / " + nonnegative + "{1,4} ]?");
for (const corner of [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "start-start",
  "start-end",
  "end-start",
  "end-end",
])
  set("border-" + corner + "-radius", nonnegative + "{1,2}");
set("outline-color", "auto | <color>");
set("outline-width", "<line-width>");
set("outline-style", "auto | <line-style>");
set("outline-offset", "<length>");
set("outline", "<'outline-color'> || <'outline-width'> || <'outline-style'>");
set("box-shadow", "none | [ inset? && <length>{2,4} && <color>? ]#");
set("text-shadow", "none | [ <length>{2,3} && <color>? ]#");

// Layout, including the calendar's repeated tracks and day placement.
t["display-outside"] = words("block inline run-in");
t["display-inside"] = words("flow flow-root table flex grid ruby");
t["display-internal"] = words(
  "table-row-group table-header-group table-footer-group table-row table-cell table-column-group table-column table-caption ruby-base ruby-text ruby-base-container ruby-text-container",
);
set(
  "display",
  "none | contents | <display-internal> | inline-block | inline-flex | inline-grid | inline-table | [ <display-outside> || <display-inside> ] | [ list-item && <display-outside>? && [ flow | flow-root ]? ]",
);
set("visibility", "visible | hidden | collapse");
set(
  "overflow-x overflow-y overflow-inline overflow-block",
  words("hidden visible clip scroll auto overlay"),
);
set("overflow", "<'overflow-x'>{1,2}");
t["visual-box"] = words("content-box padding-box border-box");
set("overflow-clip-margin", "<visual-box> || <length [0,∞]>");
set("overscroll-behavior", "[ none | contain | auto ]{1,2}");
set("float", "none | left | right | inline-start | inline-end");
set("clear", "<'float'> | both");
set("flex-basis", "content | <'width'>");
set("flex-grow flex-shrink", "<number>");
set("flex", "none | [ <number [0,∞]> <number [0,∞]>? ] || <'flex-basis'>");
set("flex-direction", words("row row-reverse column column-reverse"));
set("flex-wrap", "wrap | nowrap | wrap-reverse");
set("flex-flow", "<'flex-direction'> || <'flex-wrap'>");
set("order", "<integer>");
set("column-gap row-gap", "normal | <length-percentage>");
set("gap", "<'row-gap'> <'column-gap'>?");
t["self-position"] = words(
  "start end center flex-start flex-end self-start self-end",
);
t["baseline-position"] = "[ first | last ]? baseline";
for (const kind of ["align", "justify"]) {
  const direct = kind === "justify" ? " | left | right" : "";
  set(
    kind + "-content",
    "normal | stretch | space-evenly | space-between | space-around | <baseline-position> | [ safe | unsafe ]? [ center | start | end | flex-start | flex-end" +
      direct +
      " ]",
  );
  set(
    kind + "-items",
    "normal | stretch | <baseline-position> | [ safe | unsafe ]? [ <self-position>" +
      direct +
      " ]",
  );
  set(kind + "-self", "auto | <'" + kind + "-items'>");
}
for (const what of ["items", "self", "content"])
  set("place-" + what, "<'align-" + what + "'> <'justify-" + what + "'>?");
t["grid-line"] =
  "auto | <custom-ident> | <integer> && <custom-ident>? | span && [ <integer> || <custom-ident> ]";
t["inflexible-breadth"] = "auto | min-content | max-content | " + nonnegative;
t["track-breadth"] = "<inflexible-breadth> | <flex [0,∞]>";
t["track-size"] =
  "<track-breadth> | minmax( <inflexible-breadth> , <track-breadth> ) | fit-content( " +
  nonnegative +
  " )";
t["line-names"] = "'[' <custom-ident>* ']'";
t["track-repeat"] =
  "repeat( [ <integer [1,∞]> | auto-fill | auto-fit ] , [ <line-names>? <track-size> ]+ <line-names>? )";
set(
  "grid-template-columns grid-template-rows",
  "none | [ <line-names>? [ <track-size> | <track-repeat> ] ]+ <line-names>? | subgrid <line-names>*",
);
set("grid-row grid-column", "<grid-line> [ / <grid-line> ]?");
set("grid-area", "<grid-line> [ / <grid-line> ]{0,3}");
set(
  "grid-row-start grid-row-end grid-column-start grid-column-end",
  "<grid-line>",
);

// Background layers and common image values.
t["side-or-corner"] = "[ left | right ] || [ top | bottom ]";
t["color-stop"] = "<color> <length-percentage>{0,2}";
t["color-stop-list"] =
  "<color-stop> [ , <length-percentage> ]? , <color-stop>#";
const gradients = [];
gradients.push(
  functions(
    "linear-gradient repeating-linear-gradient",
    "[ [ [ <angle> | <zero> | to <side-or-corner> ] || <color-interpolation-method> ] , ]? <color-stop-list>",
  ),
);
gradients.push(
  functions(
    "radial-gradient repeating-radial-gradient",
    "[ [ circle | ellipse | closest-side | closest-corner | farthest-side | farthest-corner | <length-percentage> ]{0,3} [ at <position> ]? , ]? <color-stop-list>",
  ),
);
gradients.push(
  functions(
    "conic-gradient repeating-conic-gradient",
    "[ [ from <angle> ]? [ at <position> ]? , ]? [ <color> <angle-percentage>{0,2} ]#{2,}",
  ),
);
t.gradient = gradients.join(" | ");
t.image = "<url> | <gradient>";
t["bg-image"] = "none | <image>";
t["bg-clip"] = "<visual-box> | text";
t["bg-size"] = "cover | contain | [ auto | " + nonnegative + " ]{1,2}";
t["bg-position"] =
  "<position> | [ [ left | right ] <length-percentage> && [ top | bottom ] ] | [ [ top | bottom ] <length-percentage> && [ left | right ] ]";
t["repeat-style"] =
  "repeat-x | repeat-y | [ repeat | no-repeat | space | round ]{1,2}";
t.attachment = "scroll | local | fixed";
for (const [part, key] of Object.entries({
  image: "bg-image",
  clip: "bg-clip",
  size: "bg-size",
  position: "bg-position",
  attachment: "attachment",
  repeat: "repeat-style",
  origin: "visual-box",
}))
  set("background-" + part, "<" + key + ">#");
const layer =
  "<bg-image> || <attachment> || <repeat-style> || [ <bg-position> [ / <bg-size> ]? ] || [ <visual-box> || <bg-clip> ]";
t["bg-layer"] = layer;
t["final-bg-layer"] = layer + " || <color>";
set("background", "[ <bg-layer> , ]* <final-bg-layer>");
set("image-rendering", words("auto crisp-edges pixelated smooth high-quality"));
// Text and typography
t["family-name"] = "<string> | <custom-ident>+";
t["system-family-name"] = "<family-name>";
t["generic-complete"] = words(
  "serif sans-serif monospace cursive fantasy system-ui ui-serif ui-monospace ui-sans-serif ui-rounded math fangsong",
);
t["generic-incomplete"] = "emoji";
t["font-variant-css2"] = "normal | small-caps";
t["font-width-css3"] = words(
  "ultra-condensed extra-condensed condensed semi-condensed normal semi-expanded expanded extra-expanded ultra-expanded",
);
set("font-family", "[ <generic-family> | <family-name> ]#");
set("font-weight", "normal | bold | bolder | lighter | <number [1,1000]>");
set("font-style", "normal | italic | oblique <angle>?");
set(
  "font-size",
  words(
    "smaller larger xx-small x-small small medium large x-large xx-large xxx-large",
  ) +
    " | " +
    nonnegative,
);
set("font-variant", "normal | none | small-caps | <'font-variant-numeric'>");
set(
  "font-variant-numeric",
  "normal | [ lining-nums | oldstyle-nums ] || [ proportional-nums | tabular-nums ] || [ diagonal-fractions | stacked-fractions ] || ordinal || slashed-zero",
);
set(
  "font-feature-settings",
  "normal | [ <string> [ on | off | <integer [0,∞]> ]? ]#",
);
set("line-height", "normal | <number> | <length-percentage>");
set(
  "font",
  "[ <'font-style'> || <font-variant-css2> || <'font-weight'> || <font-width-css3> ]? <'font-size'> [ / <'line-height'> ]? <'font-family'> | caption | icon | menu | message-box | small-caption | status-bar",
);
set("direction", "rtl | ltr");
set(
  "unicode-bidi",
  words("normal embed isolate bidi-override isolate-override plaintext"),
);
set("text-align", words("start end left right center justify match-parent"));
set(
  "vertical-align",
  words("baseline sub super top text-top middle bottom text-bottom") +
    " | <length-percentage>",
);
set(
  "text-decoration-line",
  "none | underline || line-through || overline || blink",
);
set("text-decoration-style", words("solid double dotted dashed wavy"));
set("text-decoration-thickness", "auto | from-font | " + unit);
set(
  "text-decoration",
  "<'text-decoration-line'> || <'text-decoration-style'> || <'text-decoration-color'> || <'text-decoration-thickness'>",
);
set("text-underline-offset", "auto | " + unit);
set("text-overflow", "[ clip | ellipsis | <string> ]{1,2}");
set("overflow-wrap word-wrap", "anywhere | break-word | normal");
set(
  "text-transform",
  "none | [ capitalize | uppercase | lowercase ] || full-width || full-size-kana",
);
set(
  "text-rendering",
  "auto | optimizeSpeed | optimizeLegibility | geometricPrecision",
);
set("text-wrap", "[ wrap | nowrap ] || [ auto | balance | pretty | stable ]");
set(
  "white-space",
  "pre | pre-wrap | pre-line | normal | [ collapse | preserve | preserve-breaks | break-spaces ] || [ wrap | nowrap ]",
);
set("tab-size", "<number [0,∞]> | <length [0,∞]>");
set("hyphens", "manual | none | auto");
set("word-spacing letter-spacing", "normal | <length>");
t.quote = words("open-quote close-quote no-open-quote no-close-quote");
t.counter =
  "counter( <custom-ident> [ , <custom-ident> ]? ) | counters( <custom-ident> , <string> [ , <custom-ident> ]? )";
t.target = "target-text( <url> )";
t["leader()"] = "leader( dotted | solid | space | <string> )";
t["attr()"] = "attr( <wq-name> [ , <string> ]? )";
t["wq-name"] = "<ident>";
set(
  "content",
  "normal | none | <image> | <content-list> [ / [ <string> | <counter> ]+ ]?",
);
set(
  "counter-increment counter-reset counter-set",
  "none | [ <custom-ident> <integer>? ]+",
);
set("list-style-type", "none | <custom-ident> | <string>");
set(
  "list-style",
  "[ inside | outside ] || [ none | <image> ] || <'list-style-type'>",
);
set(
  "page-break-before page-break-after",
  words("auto always avoid left right"),
);
set("break-inside", words("auto avoid avoid-page avoid-column avoid-region"));
set(
  "break-before break-after",
  "<'break-inside'> | always | left | right | page | column | recto | verso",
);

// Visual effects and transitions
t["transform-function"] = [
  functions("translate", "<length-percentage> [ , <length-percentage> ]?"),
  functions("translateX translateY", "<length-percentage>"),
  functions("translateZ perspective", "<length>"),
  functions(
    "translate3d",
    "<length-percentage> , <length-percentage> , <length>",
  ),
  functions("scale", "<number-percentage>#{1,2}"),
  functions("scaleX scaleY scaleZ", "<number-percentage>"),
  functions("scale3d", "<number-percentage>#{3}"),
  functions("skew", "[ <zero> | <angle> ]#{1,2}"),
  functions("rotate rotateX rotateY rotateZ skewX skewY", "<angle> | <zero>"),
  functions("rotate3d", "<number>#{3} , <angle>"),
  functions("matrix", "<number>#{6}"),
  functions("matrix3d", "<number>#{16}"),
].join(" | ");
t["transform-list"] = "<transform-function>+";
set("transform", "none | <transform-list>");
set("transform-origin", "<position> <length>?");
set(
  "transform-box",
  words("content-box border-box fill-box stroke-box view-box"),
);
set("rotate", "none | [ x | y | z | <number>{3} ]? && <angle>");
set("scale", "none | <number-percentage>{1,3}");
set(
  "translate",
  "none | <length-percentage> [ <length-percentage> <length>? ]?",
);
set(
  "clip-path",
  "none | <url> | [ inset( <length-percentage>{1,4} [ round <'border-radius'> ]? ) | circle( <length-percentage>? [ at <position> ]? ) | polygon( [ <length-percentage>{2} ]# ) ] || <visual-box>",
);
set(
  "filter backdrop-filter",
  "none | [ <url> | " +
    functions(
      "brightness contrast saturate invert opacity sepia grayscale",
      "<number-percentage>?",
    ) +
    " | blur( <length [0,∞]>? ) | hue-rotate( [ <angle> | <zero> ]? ) | drop-shadow( <color>? && <length>{2,3} ) ]+",
);
t["easing-function"] =
  "ease | linear | ease-in | ease-out | ease-in-out | cubic-bezier( <number>#{4} ) | steps( <integer [1,∞]> [ , [ start | end | jump-both | jump-start | jump-end | jump-none ] ]? )";
t["single-animation-fill-mode"] = words("both none forwards backwards");
set("animation-fill-mode", "<single-animation-fill-mode>#");
set(
  "animation",
  "[ <time> || <easing-function> || <time> || [ infinite | <number> ] || [ normal | reverse | alternate | alternate-reverse ] || <single-animation-fill-mode> || [ running | paused ] || [ <custom-ident> | <string> ] ]#",
);
set("transition-duration", "<time [0s,∞]>#");
set(
  "transition",
  "[ none | [ all | <custom-ident> ] || <time> || <easing-function> || <time> || [ allow-discrete | normal ] ]#",
);
set(
  "pointer-events",
  words(
    "auto none visiblePainted visibleFill visibleStroke visible painted fill stroke all bounding-box",
  ),
);
set("user-select", "auto | text | none | contain | all");
set(
  "touch-action",
  "auto | none | manipulation | [ pan-left | pan-right | pan-x ] || [ pan-up | pan-down | pan-y ] || pinch-zoom",
);
set(
  "appearance",
  words("auto none button textfield menulist-button base-select"),
);
set("resize", words("none both horizontal vertical block inline"));
set("-webkit-overflow-scrolling", "touch | auto");
set("-ms-overflow-style", "auto | none | scrollbar | -ms-autohiding-scrollbar");

// References used by CSS Tree's own selector and media patches.
// The selector grammar distinguishes An+B token classes at the lexer.
// These rules describe their token categories. CSS Tree parses the
// coefficient and sign itself using its native an-plus-b matcher.
for (const key of ["n-dimension", "ndashdigit-dimension", "ndash-dimension"])
  t[key] = "<dimension-token>";
for (const key of ["ndashdigit-ident", "dashndashdigit-ident"])
  t[key] = "<ident-token>";
t["signed-integer"] = "<integer>";
t["signless-integer"] = "<integer [0,∞]>";
t.name = "<custom-ident>";
t.miterlimit = "<number [1,∞]>";
t["type-selector"] = "<wq-name> | '*'";
t["pseudo-class-selector"] =
  "':' [ <ident> | <function-token> <any-value>? ')' ]";
t["subclass-selector"] =
  "<id-selector> | '.' <ident> | <pseudo-class-selector> | '[' <any-value> ']'";
t["mf-boolean"] = "<ident>";
t["mf-plain"] = "<ident> : [ <dimension> | <number> | <ident> ]";
t["mf-range"] = "<ident> [ '>' | '<' | '=' ] '='? [ <dimension> | <number> ]";
t["style-feature"] = "<declaration> | <custom-property-name>";
t.hue = "<angle> | <number>";
t["custom-params"] = "<dashed-ident> [ <number-percentage> | none ]+";
t["image()"] = "image( [ <url> | <string> ]? , <color> )";
t["image-set()"] = "image-set( [ [ <url> | <string> ] <resolution>? ]# )";
t["paint()"] = "paint( <custom-ident> [ , <declaration-value> ]? )";
t["media-feature"] = "( [ <mf-plain> | <mf-boolean> | <mf-range> ] )";
t["media-in-parens"] = "<media-feature> | ( <media-feature> )";
t["rounding-strategy"] = words("nearest up down to-zero");
set("timeline-trigger-source", "<single-animation-timeline>#");
t["mf-name"] = "<ident>";
t["mf-value"] = "<number> | <dimension> | <ident>";
t["container-name"] = "<custom-ident>";
t["container-query"] = "[ not ]? ( <mf-plain> )";
t["scroll-state-query"] = "( <mf-plain> )";
t["paint-box"] = "<visual-box> | fill-box | stroke-box";
t["cubic-bezier()"] =
  "cubic-bezier( <number [0,1]> , <number> , <number [0,1]> , <number> )";
t["selector-list"] = "<complex-selector>#";
t["basic-shape-rect"] = "[ auto | <length-percentage> ]{4}";
t["radial-extent"] = words(
  "closest-side closest-corner farthest-side farthest-corner",
);
t["ellipse()"] =
  "ellipse( [ <length-percentage> | closest-side | farthest-side ]{0,2} [ at <position> ]? )";
t["path()"] = "path( [ <'fill-rule'> , ]? <string> )";
set("fill-rule", "nonzero | evenodd");
t["calc-sum"] = "<calc-product> [ [ '+' | '-' ] <calc-product> ]*";
t["calc-product"] = "<calc-value> [ [ '*' | '/' ] <calc-value> ]*";
t["calc-value"] =
  "<dimension> | <number> | <percentage> | ( <calc-sum> ) | pi | e";
t["counter-style-name"] = "<custom-ident>";
t["symbols()"] =
  "symbols( [ cyclic | numeric | alphabetic | symbolic | fixed ]? [ <string> | <image> ]+ )";
set("dynamic-range-limit", "standard | no-limit | constrained-high");
t["filter-value-list"] = p.filter.slice("none | ".length);
t["supports-selector-fn"] = "selector( <complex-selector> )";
t["supports-condition"] = "not? [ ( <declaration> ) | <supports-selector-fn> ]";
t["media-not"] = "not ( <mf-plain> )";
t["keyframes-name"] = "<custom-ident> | <string>";
t["pseudo-page"] = ": [ first | left | right | blank ]";
set("font-palette", "normal | light | dark | <dashed-ident>");
set("animation-duration", "[ auto | <time [0s,∞]> ]#");
t["single-animation-direction"] = words(
  "normal reverse alternate alternate-reverse",
);
t["single-animation-play-state"] = "running | paused";
t["timeline-range-name"] = words(
  "contain cover entry exit entry-crossing exit-crossing",
);
t["scroll()"] =
  "scroll( [ root | nearest | self ]? [ x | y | block | inline ]? )";
t["view()"] =
  "view( [ x | y | block | inline ]? [ auto | <length-percentage> ]{0,2} )";
t["single-animation-timeline"] =
  "auto | none | <dashed-ident> | <scroll()> | <view()>";
set("animation-timeline", "<single-animation-timeline>#");
set("timeline-trigger-name", "[ none | <dashed-ident> ]#");
t["overflow-position"] = "safe | unsafe";
t["anchor-name"] = "<dashed-ident>";
t["compat-auto"] = words(
  "checkbox radio push-button square-button button listbox menulist meter progress-bar searchfield textarea",
);
t["compat-special"] = "textfield | menulist-button";
t["content-replacement"] = "<image>";
t["display-listitem"] =
  "list-item && <display-outside>? && [ flow | flow-root ]?";
t["display-box"] = "none | contents";
t["display-legacy"] = words(
  "inline-block inline-flex inline-table inline-grid",
);
for (const name of ["common", "discretionary", "historical"])
  t[name + "-lig-values"] = name + "-ligatures | no-" + name + "-ligatures";
t["contextual-alt-values"] = "contextual | no-contextual";
t["numeric-figure-values"] = "lining-nums | oldstyle-nums";
t["numeric-spacing-values"] = "proportional-nums | tabular-nums";
t["numeric-fraction-values"] = "diagonal-fractions | stacked-fractions";
t["east-asian-variant-values"] = words(
  "jis78 jis83 jis90 jis04 simplified traditional",
);
t["east-asian-width-values"] = "full-width | proportional-width";
set("list-style-position", "inside | outside");
set("list-style-image", "none | <image>");
t["cursor-predefined"] = words(
  "auto default none context-menu help pointer progress wait cell crosshair text vertical-text alias copy move no-drop not-allowed grab grabbing all-scroll col-resize row-resize n-resize e-resize s-resize w-resize nw-resize sw-resize ne-resize se-resize ew-resize ns-resize nesw-resize nwse-resize zoom-in zoom-out",
);
t["geometry-box"] = "<visual-box> | fill-box | stroke-box | view-box";
set("print-color-adjust", "economy | exact");
set("corner-top-left-shape", words("round scoop square squircle bevel notch"));
set("border-image-source", "none | <image>");
set(
  "border-image-width",
  "[ auto | <number [0,∞]> | <length-percentage [0,∞]> ]{1,4}",
);
set("border-image-outset", "[ <number [0,∞]> | <length [0,∞]> ]{1,4}");
set("border-image-repeat", "[ stretch | round | repeat | space ]{1,2}");
set("border-image-slice", "<number-percentage>{1,4} && fill?");
set("-webkit-touch-callout", "default | none");

// Table captions, automatic tracks and transitions in application controls.
set("animation-name", "[ none | <keyframes-name> ]#");
set("animation-delay transition-delay", "<time>#");
set(
  "animation-timing-function transition-timing-function",
  "<easing-function>#",
);
set("transition-property", "none | [ all | <custom-ident> ]#");
set("animation-play-state", "<single-animation-play-state>#");
set("animation-direction", "<single-animation-direction>#");
set("animation-iteration-count", "[ infinite | <number [0,∞]> ]#");
set("grid-auto-columns grid-auto-rows", "<track-size>+");
set("grid-auto-flow", "[ row | column ] || dense");
set(
  "border-image",
  "<'border-image-source'> || [ <'border-image-slice'> [ / <'border-image-width'>? [ / <'border-image-outset'> ]? ]? ] || <'border-image-repeat'>",
);
set(
  "caption-side",
  "top | bottom | block-start | block-end | inline-start | inline-end",
);
set("table-layout", "auto | fixed");
set("empty-cells", "show | hide");
set("scroll-behavior", "smooth | auto");
set("scrollbar-width", "auto | thin | none");
set("scrollbar-color", "auto | <color>{2}");
set("will-change", "auto | [ scroll-position | contents | <custom-ident> ]#");
set("isolation", "auto | isolate");
set("word-break", "normal | keep-all | break-all | break-word | auto-phrase");
set("text-indent", "<length-percentage> && hanging? && each-line?");
set("transform-style", "flat | preserve-3d");
set("backface-visibility", "visible | hidden");
function records(obj) {
  return Object.fromEntries(
    Object.keys(obj)
      .sort()
      .map((k) => [k, { syntax: obj[k] }]),
  );
}
function at(name, prelude, descriptors) {
  const entry = (rules["@" + name] = {
    syntax: ("@" + name + " " + prelude).trimEnd() + " { <declaration-list> }",
  });
  if (descriptors) entry.descriptors = records(descriptors);
}
at("font-face", "", {
  "font-family": "<family-name>",
  src: "[ local( <family-name> ) | <url> [ format( <string> ) ]? ]#",
  "font-display": words("auto block swap fallback optional"),
  "font-weight": "<'font-weight'>{1,2}",
  "font-style": "<'font-style'>",
});
at("media", "<media-query-list>");
t["media-query-list"] =
  "[ [ only | not ]? <ident> [ and ( <mf-plain> ) ]* | ( <mf-plain> ) ]#";
at("keyframes", "<custom-ident> | <string>");
at("layer", "<custom-ident>?");
at("property", "<custom-property-name>", {
  syntax: "<string>",
  inherits: "true | false",
  "initial-value": "<declaration-value>",
});
const dir = path.join(__dirname, "css");
if (!process.argv.includes("--check")) fs.mkdirSync(dir, { recursive: true });
for (const [file, data] of Object.entries({
  syntaxes: records(t),
  properties: records(p),
  "at-rules": rules,
})) {
  const out = path.join(dir, file + ".json");
  const text = JSON.stringify(data, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    if (fs.readFileSync(out, "utf8") !== text) throw new Error("Stale " + file);
  } else fs.writeFileSync(out, text);
  console.log(file, Object.keys(data).length);
}

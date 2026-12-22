type Hue =
  | "black"
  | "red"
  | "green"
  | "yellow"
  | "blue"
  | "magenta"
  | "cyan"
  | "white";
type Foreground = Hue | `${Hue}Bright` | "grey" | "gray";
type Background = `bg${Capitalize<Foreground>}`;
type Underline = `underline${Capitalize<Foreground>}`;
type Modifier =
  | "reset"
  | "bold"
  | "dim"
  | "italic"
  | "underline"
  | "underlineDouble"
  | "underlineCurly"
  | "underlineDotted"
  | "underlineDashed"
  | "overline"
  | "inverse"
  | "hidden"
  | "strikethrough";
type Pair = { readonly open: string; readonly close: string };
type HueGroup<T extends string> = Readonly<Record<T, Pair>> & {
  readonly close: string;
  ansi(code: number): string;
  ansi256(index: number): string;
  ansi16m(r: number, g: number, b: number): string;
};
declare const styles: Readonly<
  Record<Foreground | Background | Underline | Modifier, Pair>
> & {
  readonly codes: ReadonlyMap<number, number>;
  readonly modifier: Readonly<Record<Modifier, Pair>>;
  readonly color: HueGroup<Foreground>;
  readonly bgColor: HueGroup<Background>;
  readonly underlineColor: HueGroup<Underline>;
  hexToRgb(hex: string | number): [number, number, number];
  rgbToAnsi256(r: number, g: number, b: number): number;
  ansi256ToAnsi(index: number): number;
  rgbToAnsi(r: number, g: number, b: number): number;
  hexToAnsi(hex: string | number): number;
  hexToAnsi256(hex: string | number): number;
};
export = styles;

export type Space =
  | "srgb"
  | "srgb-linear"
  | "p3"
  | "p3-linear"
  | "display-p3"
  | "display-p3-linear"
  | "a98rgb"
  | "a98-rgb"
  | "prophoto"
  | "prophoto-rgb"
  | "rec2020"
  | "xyz"
  | "xyz-d65"
  | "xyz-d50"
  | "hsl"
  | "hwb"
  | "lab"
  | "lch"
  | "oklab"
  | "oklch";
export type Channel = number | null;
export type Coordinates = [Channel, Channel, Channel];
export type Input = ({ space: Space } | { spaceId: Space }) & {
  coords: Readonly<Coordinates>;
  alpha?: Channel;
};
export default class Color {
  constructor(input: Input);
  readonly spaceId: Space;
  coords: Coordinates;
  alpha: Channel;
  get(ref: string | { space?: Space; coordId: string }): Channel;
  clone(): Color;
  to(name: Space): Color;
  inGamut(name?: Space, options?: { epsilon?: number }): boolean;
  toGamut(options?: { space?: Space; method?: "clip" | "css" }): this;
  mix(
    other: Color,
    amount?: number,
    options?: {
      space?: Space;
      hue?: "shorter" | "longer" | "raw" | "increasing" | "decreasing";
    },
  ): Color;
  toString(options?: { inGamut?: boolean }): string;
}

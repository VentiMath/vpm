import styles from "./index.cjs";
export default styles;
type PairKeys<G> = {
  [K in keyof G]: G[K] extends typeof styles.red ? K : never;
}[keyof G];
export declare const foregroundColorNames: readonly PairKeys<
  typeof styles.color
>[];
export declare const backgroundColorNames: readonly PairKeys<
  typeof styles.bgColor
>[];
export declare const colorNames: readonly (
  | (typeof foregroundColorNames)[number]
  | (typeof backgroundColorNames)[number]
)[];
export declare const underlineColorNames: readonly PairKeys<
  typeof styles.underlineColor
>[];
export declare const modifierNames: readonly (keyof typeof styles.modifier)[];

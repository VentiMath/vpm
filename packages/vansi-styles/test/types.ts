import styles = require("vansi-styles");
const seq: string =
  styles.red.open +
  styles.bold.open +
  styles.bgColor.ansi16m(1, 2, 3) +
  styles.underlineColor.ansi(90);
const value: number = styles.ansi256ToAnsi(styles.hexToAnsi256("#808080"));
const close: number | undefined = styles.codes.get(32);
// @ts-expect-error non-existent theme key
styles.plum.open;
// @ts-expect-error numeric palette indices only
styles.color.ansi256("4");

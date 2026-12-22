import styles from "./index.cjs";
const names = (table) =>
  Object.keys(table).filter((key) => typeof table[key].open === "string");
export const foregroundColorNames = names(styles.color);
export const backgroundColorNames = names(styles.bgColor);
export const underlineColorNames = names(styles.underlineColor);
export const colorNames = foregroundColorNames.concat(backgroundColorNames);
export const modifierNames = names(styles.modifier);
export default styles;

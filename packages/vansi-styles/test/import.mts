import styles, {
  modifierNames,
  foregroundColorNames,
  underlineColorNames,
} from "vansi-styles";
for (const name of foregroundColorNames) {
  const on: string = styles.color[name].open;
}
const accent: string = styles.underlineColor[underlineColorNames[0]].close;
const bold: string = styles[modifierNames[0]].open;
// @ts-expect-error unknown modifier
styles.modifier.purple;

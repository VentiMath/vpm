import { Extension, textInputRule } from "@tiptap/core";
import bind from "./typography.cjs";
export const {
  Typography,
  emDash,
  ellipsis,
  openDoubleQuote,
  closeDoubleQuote,
  openSingleQuote,
  closeSingleQuote,
  leftArrow,
  rightArrow,
  copyright,
  trademark,
  servicemark,
  registeredTrademark,
  oneHalf,
  plusMinus,
  notEqual,
  laquo,
  raquo,
  multiplication,
  superscriptTwo,
  superscriptThree,
  oneQuarter,
  threeQuarters,
} = bind({ Extension, textInputRule });
export default Typography;

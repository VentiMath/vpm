import colors, {
  green,
  blue,
  red,
  bold,
  dim,
  yellow,
  cyan,
  overline,
  bgGray,
} from "vyoctocolors-cjs";
const lines: string[] = [
  green,
  blue,
  red,
  bold,
  dim,
  yellow,
  cyan,
  overline,
  bgGray,
].map((fn) => fn(colors.whiteBright("?")));
void lines;
// @ts-expect-error gray denotes bright black
colors.blackBright("?");

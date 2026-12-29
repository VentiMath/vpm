import { parseFragment, serializeOuter } from "vparse5";
const html: string = serializeOuter(
  parseFragment("<p>x", { sourceCodeLocationInfo: true }).childNodes[0],
);
// @ts-expect-error A document fragment is not an element or text node
serializeOuter(parseFragment(""));

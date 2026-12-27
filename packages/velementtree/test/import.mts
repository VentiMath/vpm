import et, { XML, type Element } from "velementtree";
const root: Element = XML("<r/>");
const tree = new et.ElementTree(root);
const text: string | undefined = tree.find("./value")?.text;
const tag: string = et.parse("<r/>").getroot().tag;
void [text, tag];

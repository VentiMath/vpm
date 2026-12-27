import { parse, ElementTree, type Element } from "velementtree";
const doc: ElementTree = parse("<r/>");
const found: Element | null = doc.find("./localPackage");
const key: string | undefined = found?.get("path");
const name: string = doc.findtext("./localPackage/display-name", "missing");
void [key, name];
// @ts-expect-error find can return null
const required: Element = doc.find("./missing");
void required;

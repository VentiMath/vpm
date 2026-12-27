import { DOMParser, type Document } from "vxmldom";
const doc: Document = new DOMParser().parseFromString("<plist/>");
const name: string = doc.documentElement.nodeName;
const value: string | null = doc.documentElement.getAttribute("version");
void [name, value];
// @ts-expect-error an HTML tree is outside the XML reader
new DOMParser().parseFromString("hello", "text/html");

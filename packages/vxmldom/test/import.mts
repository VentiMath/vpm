import { DOMParser, type Element } from "vxmldom";
const doc = new DOMParser({
  normalizeLineEndings: (input) => input,
}).parseFromString("<plist/>", "text/xml");
const first: Element | null = doc.getElementsByTagName("plist").item(0);
void first;

import xml, { name, qname } from "vxml-name-validator";
const ok: boolean = name(":") && !qname(":") && xml.qname("svg:use");
// @ts-expect-error lowercase public spelling
xml.qName("x");

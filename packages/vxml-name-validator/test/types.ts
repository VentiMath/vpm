import xml = require("vxml-name-validator");
const valid: boolean = xml.name("data-label") && xml.qname("svg:g");
// @ts-expect-error typed callers supply strings
xml.qname(2);

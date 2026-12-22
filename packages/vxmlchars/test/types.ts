import chars = require("vxmlchars");
import names = require("vxmlchars/xmlns/1.0/ed3");
import xml = require("vxmlchars/xml/1.1/ed2");
const ok: boolean =
  names.isNCNameChar(65) && chars.XML_1_0.ED5.NAME_RE.test("a");
const classText: string = xml.RESTRICTED_CHAR;
// @ts-expect-error namespace-only API
names.isChar(0);

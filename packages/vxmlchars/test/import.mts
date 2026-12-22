import root, { XML_1_0 } from "vxmlchars";
import { isNameChar } from "vxmlchars/xml/1.0/ed5";
import xml11 from "vxmlchars/xml/1.1/ed2";
import { NC_NAME_RE } from "vxmlchars/xmlns/1.0/ed3";
const ok: boolean = isNameChar(65) && xml11.isChar(65) && NC_NAME_RE.test("x");
const re: RegExp = root.XMLNS_1_0.ED3.NC_NAME_RE;
const codes: readonly number[] = XML_1_0.ED5.S_LIST;
// @ts-expect-error predicates take code points
isNameChar("a");

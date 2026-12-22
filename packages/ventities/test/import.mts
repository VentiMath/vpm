import { HtmlEntityDecoder, decodeXML } from "ventities";
import { escapeText } from "ventities/escape";
new HtmlEntityDecoder((cp) => String.fromCodePoint(cp));
escapeText(decodeXML("s"));

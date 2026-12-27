import sax, { SAXParser, type QualifiedTag } from "vsax";
const reader = new SAXParser(true, { xmlns: true });
reader.onopentag = (tag: QualifiedTag) => void tag.attributes.key?.uri;
sax.parser(true).write("<r/>").close();

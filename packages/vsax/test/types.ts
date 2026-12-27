import { parser, type Tag } from "vsax";
const reader = parser(true);
reader.onopentag = (tag: Tag) => void tag.attributes.id?.toLowerCase();
reader.onclosetag = (name) => void name.toUpperCase();
reader.onerror = () => reader.resume();
reader.write(new Uint8Array(2)).close();
// @ts-expect-error only strict mode is provided
parser(false);

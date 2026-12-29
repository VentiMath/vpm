import { create, toBinary, fromBinary, type Message } from "vbufbuild-protobuf";
import { messageDesc, fileDesc } from "vbufbuild-protobuf/codegenv2";
const s = messageDesc<Message & { url: string }>(fileDesc(""), 0);
const name: string = fromBinary(s, toBinary(s, create(s, { url: "test" }))).url;

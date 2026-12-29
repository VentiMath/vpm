import pb = require("vbufbuild-protobuf");
import gen = require("vbufbuild-protobuf/codegenv2");
interface Value extends pb.Message {
  count: number;
  nested?: Value;
}
const d = gen.messageDesc<Value>(gen.fileDesc(""), 0);
const v = pb.create(d, { nested: { count: 2 } });
const count: number = pb.fromBinary(d, pb.toBinary(d, v)).count;
// @ts-expect-error A count must be numeric.
pb.create(d, { count: "2" });

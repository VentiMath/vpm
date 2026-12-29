# vbufbuild-protobuf

Binary protobuf messages for Sass Embedded. The reference is @bufbuild/protobuf 2.17.0. The same runtime also reads the generated protocol in the application’s 1.109.0 compiler host, which resolves 2.11.0.

```js
import { create, toBinary, fromBinary } from "vbufbuild-protobuf";

// Use the schema from the generated protocol loaded with this runtime.
const request = create(InboundMessageSchema, {
  message: { case: "versionRequest", value: { id: 42 } },
});
const bytes = toBinary(InboundMessageSchema, request);
const decoded = fromBinary(InboundMessageSchema, bytes);
```

Resolve both the runtime and its `/codegenv2` entry in the generated caller. Descriptors from another runtime have a different internal representation. The loader links standalone proto3 files using message and enum indexes. Supported fields cover double, boolean, string, uint32, enum, message, lists, string-to-message maps, oneofs and explicit optional values. Absent and zero-valued color channels stay distinct.

The reader checks length boundaries, UTF-8 and wire types. Recursion is limited to 100 levels. Unknown fields survive by default. Use `readUnknownFields: false` or `writeUnknownFields: false` to omit them on the corresponding operation.

Imported schemas, other scalar types, services, JSON conversion and the general reflection API are outside this package’s scope. The [wire format](https://protobuf.dev/programming-guides/encoding/) and [descriptor schema](https://github.com/protocolbuffers/protobuf/blob/main/src/google/protobuf/descriptor.proto) define the binary inputs.

[Caller checks](../../scripts/sass-helpers-conformance#protocol) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)

"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/sass-helpers-conformance/";
const { host, roots, protobuf } = require(
  path.resolve(root, base, "protocol-host.cjs"),
);
const upstream = "@bufbuild/protobuf",
  vpm = "vbufbuild-protobuf";
let hooked;
function load(side) {
  hooked ??= host(roots[1], side === vpm ? [protobuf] : []);
  return [hooked.api(upstream), hooked.schema()];
}
const source = ".editor strong { color: #234; }\n".repeat(80);
const input = {
  message: {
    case: "compileRequest",
    value: {
      input: { case: "string", value: { source, syntax: 0 } },
      sourceMap: true,
      globalFunctions: ["twice($size)"],
    },
  },
};
const response = {
  message: {
    case: "compileResponse",
    value: {
      result: {
        case: "success",
        value: {
          css: source,
          sourceMap: '{"version":3,"sources":["editor.scss"]}',
        },
      },
      loadedUrls: ["editor.scss"],
    },
  },
};
const cases = [
  {
    name: "Create compile request",
    make(side) {
      const [pb, x] = load(side);
      return () => pb.create(x.InboundMessageSchema, input);
    },
    validate(m) {
      a.equal(m.message.value.input.value.source, source);
    },
  },
  {
    name: "Encode stylesheet",
    make(side) {
      const [pb, x] = load(side),
        d = x.InboundMessageSchema,
        m = pb.create(d, input);
      return () => pb.toBinary(d, m);
    },
    validate(bytes) {
      a.equal(bytes[0], 18);
      a.ok(bytes.length > source.length);
    },
  },
  {
    name: "Decode CSS and map",
    make(side) {
      const [pb, x] = load(side),
        d = x.OutboundMessageSchema,
        bytes = pb.toBinary(d, pb.create(d, response));
      return () => pb.fromBinary(d, bytes);
    },
    validate(m) {
      a.equal(m.message.value.result.value.css, source);
    },
  },
  {
    name: "Decode color argument",
    make(side) {
      const [pb, x] = load(side),
        d = x.ValueSchema,
        bytes = pb.toBinary(
          d,
          pb.create(d, {
            value: {
              case: "color",
              value: { space: "rgb", channel1: 0, channel3: 182, alpha: 0.5 },
            },
          }),
        );
      return () => pb.fromBinary(d, bytes);
    },
    validate(m) {
      a.equal(m.value.value.channel1, 0);
      a.equal(m.value.value.channel2, undefined);
      a.equal(m.value.value.alpha, 0.5);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "wire.cjs",
      "codegenv2.cjs",
      base + "package-lock.json",
      base + "fixture.cjs",
      base + "protocol-host.cjs",
    ],
    cleanup: () => hooked?.close(),
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });

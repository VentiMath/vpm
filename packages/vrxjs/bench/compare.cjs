"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/sass-helpers-conformance/";
const { host, roots } = require(path.resolve(root, base, "protocol-host.cjs"));
const upstream = "rxjs",
  vpm = "vrxjs";
let hooked;
function load(side) {
  hooked ??= host(roots[1], side === vpm ? [[upstream, vpm, "operators"]] : []);
  return hooked.api(upstream);
}
const cases = [
  {
    name: "Open and cancel route",
    make(side) {
      const { Subject, map, filter } = load(side),
        wire = new Subject();
      return () => {
        const s = wire
          .pipe(
            filter((pair) => pair[0] === 4),
            map((pair) => pair[1]),
          )
          .subscribe(() => {});
        s.unsubscribe();
        return s.closed && !wire.observed;
      };
    },
    validate(x) {
      a.equal(x, true);
    },
  },
  {
    name: "Route to one of eight jobs",
    make(side) {
      const { Subject, map, filter } = load(side),
        src = new Subject();
      let value;
      for (let i = 0; i < 8; i++)
        src
          .pipe(
            filter(([id]) => id === i),
            map(([, data]) => data),
          )
          .subscribe((v) => (value = v));
      const event = [3, 15];
      return () => {
        value = null;
        src.next(event);
        return value;
      };
    },
    validate(n) {
      a.equal(n, 15);
    },
  },
  {
    name: "Decode four Sass packets",
    make(side) {
      const { Subject } = load(side),
        src = new Subject(),
        { PacketTransformer } = hooked.part("packet-transformer");
      const transformer = new PacketTransformer(src, () => {});
      let sum = 0;
      transformer.outboundProtobufs$.subscribe((v) => (sum += v.length));
      const data = Buffer.from([2, 2, 6, 1, 3, 4, 5, 5, 5, 5, 2, 7, 8]);
      return () => {
        sum = 0;
        src.next(data);
        return sum;
      };
    },
    validate(n) {
      a.equal(n, 9);
    },
  },
  {
    name: "Complete on exit signal",
    make(side) {
      const { Subject, takeUntil } = load(side),
        wire = new Subject();
      return () => {
        const exit = new Subject(),
          s = wire.pipe(takeUntil(exit)).subscribe(() => {});
        exit.next();
        return s.closed && !wire.observed && !exit.observed;
      };
    },
    validate(x) {
      a.equal(x, true);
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
      "operators.cjs",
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

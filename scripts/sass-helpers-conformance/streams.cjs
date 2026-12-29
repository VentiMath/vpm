"use strict";
const a = require("node:assert/strict");
const { host, roots, compile, protobuf } = require("./protocol-host.cjs");
const streams = ["rxjs", "vrxjs", "operators"];
// Drive the real packet transformer with both split headers and several
// complete payloads per read, independently of the compiler's OS pipe sizes.
function packets(t) {
  const { Subject } = t.api("rxjs"),
    { PacketTransformer } = t.part("packet-transformer");
  const chunks = [],
    arrived = [],
    input = new Subject();
  const transform = new PacketTransformer(input, (buf) => chunks.push(buf));
  const frames = Array.from({ length: 240 }, (_, i) =>
    Buffer.alloc([1, 2, 127, 128, 130, 1024, 16384, 19][i % 8], i),
  );
  const sub = transform.outboundProtobufs$.subscribe((x) =>
    arrived.push(Buffer.from(x)),
  );
  for (const frame of frames) transform.writeInboundProtobuf(frame);
  const data = Buffer.concat(chunks);
  for (let offset = 0, i = 0; offset < data.length; i++) {
    const length = [1, 2, 129, 19, 509, 20000, 3, 1][i % 8];
    input.next(data.subarray(offset, offset + length));
    offset += length;
  }
  input.complete();
  a.equal(sub.closed, true);
  a.deepEqual(arrived, frames);
  return arrived.length;
}
function routes(t) {
  const { Subject, filter, map } = t.api("rxjs"),
    { mergeMap, takeUntil } = t.api("rxjs/operators");
  const source = new Subject(),
    stop = new Subject(),
    results = [];
  const subs = Array.from({ length: 8 }, (_, i) =>
    source
      .pipe(
        filter(([id]) => id === i),
        map(([, value], j) => j + value),
        mergeMap((v) => (v % 5 ? [v] : [v, -v])),
        takeUntil(stop),
      )
      .subscribe({
        next: (v) => results.push(v),
        complete: () => results.push("end" + i),
      }),
  );
  for (let n = 0; n < 4096; n++) {
    source.next([n % 8, n]);
    if (n % 1024 === 0) subs[n / 1024].unsubscribe();
  }
  stop.next(true);
  a.ok(subs.every((s) => s.closed) && !source.observed && !stop.observed);
  return results;
}
async function exercise(root) {
  const control = host(root),
    candidate = host(root, [streams]),
    combined = host(root, [streams, protobuf]);
  try {
    a.equal(packets(control), packets(candidate));
    const expected = routes(control);
    a.deepEqual(routes(candidate), expected);
    const builds = await compile(control);
    a.deepEqual(await compile(candidate), builds);
    a.deepEqual(await compile(combined), builds);
    console.log(
      control.api("./package.json").version,
      "240 packets, 4096 routed messages, compiler callbacks, failure recovery and combined runtime checks passed",
    );
  } finally {
    combined.close();
    candidate.close();
    control.close();
  }
}
(async () => {
  for (const root of roots) await exercise(root);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

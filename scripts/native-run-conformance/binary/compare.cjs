"use strict";
const assert = require("node:assert/strict");
const { candidate, mobile } = require("../fixture.cjs");
const legacy = require("../node_modules/bplist-parser");
const control = require("bplist-parser");
const vpm = candidate("vbplist-parser");
const messages = require("./messages.cjs")();
function callers(api) {
  const protocol = mobile("ios/lib/protocol/protocol", {
    "bplist-parser": api,
  });
  const { UsbmuxProtocolReader } = mobile("ios/lib/protocol/usbmux", {
    "./protocol": protocol,
  });
  const { LockdownProtocolReader } = mobile("ios/lib/protocol/lockdown", {
    "./protocol": protocol,
  });
  const { UsbmuxdClient } = mobile("ios/lib/client/usbmuxd", {
    "bplist-parser": api,
  });
  return {
    read(kind, body, width) {
      const packets = [];
      const header = Buffer.alloc(kind === "usb" ? 16 : 4);
      if (kind === "usb") header.writeUInt32LE(header.length + body.length);
      else header.writeUInt32BE(body.length);
      const Reader =
        kind === "usb" ? UsbmuxProtocolReader : LockdownProtocolReader;
      const reader = new Reader((msg, err) => {
        packets.push(err ?? msg);
      });
      const wire = Buffer.concat([header, body, header, body]);
      for (let i = 0; i < wire.length; i += width)
        reader.onData(wire.subarray(i, i + width));
      return packets;
    },
    pair(body) {
      const client = new UsbmuxdClient({});
      client.protocolClient.sendMessage = async (req) => {
        assert.deepEqual(req, {
          messageType: "ReadPairRecord",
          extraFields: { PairRecordID: "demo" },
        });
        return { PairRecordData: body };
      };
      return client.readPairRecord("demo");
    },
  };
}
async function check() {
  const installed = callers(legacy),
    current = callers(control),
    replacement = callers(vpm);
  let compared = 0,
    frames = 0,
    pairs = 0;
  for (const [name, body] of Object.entries(messages)) {
    const result = vpm.parseBuffer(body);
    if (name === "uid") {
      for (const p of [legacy, control])
        assert.deepEqual(
          result[0].map((x) => x.UID),
          p.parseBuffer(body)[0].map((x) => x.UID),
        );
      assert.ok(result[0].every((x) => x instanceof vpm.UID));
    } else if (name === "integers") {
      assert.deepEqual(result, [
        [
          2 ** 31,
          2 ** 32 - 1,
          2 ** 32,
          -(2 ** 48),
          2 ** 53 - 1,
          9007199254740993n,
          18446744073709551615n,
        ],
      ]);
      assert.deepEqual(result, control.parseBuffer(body));
      assert.equal(legacy.parseBuffer(body)[0][2], 0);
      assert.equal(
        JSON.parse(JSON.stringify(result))[0][5],
        "9007199254740993",
      );
      for (const kind of ["usb", "lockdown"]) {
        assert.ok(current.read(kind, body, 128)[0] instanceof TypeError);
        assert.deepEqual(replacement.read(kind, body, 128), [result, result]);
      }
      continue;
    } else {
      assert.deepEqual(result, control.parseBuffer(body), name + " current");
      assert.deepEqual(result, legacy.parseBuffer(body), name + " installed");
    }
    compared++;
    if (name.startsWith("record")) {
      const pair = await replacement.pair(body);
      assert.deepEqual(pair, result[0]);
      assert.deepEqual(pair, await current.pair(body));
      assert.deepEqual(pair, await installed.pair(body));
      pairs++;
    }
    if (name === "uid" || name === "large") continue;
    for (const kind of ["usb", "lockdown"]) {
      for (const width of [7, 1024, 2 * (body.length + 16)]) {
        const expected = [result, result];
        for (const api of [replacement, current, installed])
          assert.deepEqual(
            api.read(kind, body, width),
            expected,
            name + " " + kind,
          );
        frames += 2;
      }
    }
  }
  console.log(
    compared,
    "binary inputs matched both controls,",
    frames,
    "framed messages,",
    pairs,
    "device records and exact wide integers passed",
  );
}
check().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});

import sniff = require("vhtml-encoding-sniffer");
const opts: sniff.Options = {
  transportLayerEncodingLabel: "latin1",
  defaultEncoding: "UTF-8",
};
const result: string = sniff(new Uint8Array(10), opts);
// @ts-expect-error the input must be bytes
sniff("utf-8");

import sniff from "vhtml-encoding-sniffer";
const encoding: string = sniff(new Uint8Array(3), {
  transportLayerEncodingLabel: null,
});
// @ts-expect-error a 16-bit array does not represent a byte view
sniff(new Uint16Array(3));

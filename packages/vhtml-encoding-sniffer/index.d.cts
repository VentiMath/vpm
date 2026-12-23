declare function sniffHTMLEncoding(
  bytes: Uint8Array,
  options?: sniffHTMLEncoding.Options,
): string;
declare namespace sniffHTMLEncoding {
  interface Options {
    transportLayerEncodingLabel?: string | null;
    defaultEncoding?: string;
  }
}
export = sniffHTMLEncoding;

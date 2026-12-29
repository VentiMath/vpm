import support, { install, type SourcePosition } from "vsource-map-support";
import "vsource-map-support/register";
const p: SourcePosition = support.mapSourcePosition({
  source: "worker.js",
  line: 1,
  column: 0,
});
install({
  retrieveSourceMap: (f) => (f === p.source ? { url: null, map: "{}" } : null),
});
support.uninstall();

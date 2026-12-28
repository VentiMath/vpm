import open, { type Options } from "vopen";
const opts: Options = { wait: false };
open("/work/App.xcworkspace", opts).then((child) => child.unref());

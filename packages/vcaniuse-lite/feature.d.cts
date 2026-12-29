import { feature } from "./index.cjs";
declare const unpack: typeof feature & { default: typeof feature };
export = unpack;

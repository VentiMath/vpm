import pm from "./index.cjs";
export default pm;
export const scan: typeof pm.scan,
  isMatch: typeof pm.isMatch,
  matchBase: typeof pm.matchBase;
export type {
  Options,
  Pattern,
  Matcher,
  ScanOptions,
  ScanResult,
} from "./index.cjs";

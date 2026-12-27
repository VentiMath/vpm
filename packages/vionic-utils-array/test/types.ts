import {
  conform,
  map,
  filter,
  concurrentFilter,
  reduce,
  move,
  replace,
  splice,
} from "vionic-utils-array";
const commands = ["pod", "xcodebuild"] as const;
const hits: Promise<string[][]> = map(commands, async (tool) =>
  concurrentFilter(["/a/" + tool, "/b/" + tool], async (p) => p.endsWith(tool)),
);
filter(commands, async (v, i, a) => v === a[i]);
const n: Promise<number> = reduce(
  commands,
  async (sum, item) => sum + item.length,
  0,
);
const a = conform("tool");
splice(move(replace(a, 0, "test"), 1, 2), 1, 0, "new");
// @ts-expect-error executables must be filtered by a boolean
concurrentFilter(commands, async (tool) => tool);

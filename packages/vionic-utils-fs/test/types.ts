import {
  readdirp,
  statSafe,
  mkdirp,
  readFile,
  isExecutableFile,
} from "vionic-utils-fs";
readdirp("sdk", {
  filter: ({ stats }) => stats.isFile(),
  walkerOptions: { pathFilter: (p) => p !== "lib" },
  onError: (e) => e.message,
}).then((xs) => xs.map((x) => x.toLowerCase()));
statSafe("p").then((s) => s?.isDirectory());
mkdirp("path")
  .then(() => readFile("x", "utf8"))
  .then((s) => s.trim());
isExecutableFile("adb").then((b) => !b);
// @ts-expect-error the filter must return a boolean
readdirp("sdk", { filter: (item) => item.path });

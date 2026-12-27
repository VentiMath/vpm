import api, { map, reduce } from "vionic-utils-array";
const numbers: Promise<number[]> = map(["adb"], (s) => s.length);
const sum: Promise<number> = reduce([1, 2], async (a, b) => a + b);
api.concurrentFilter(["x"], async (value) => value === "x");

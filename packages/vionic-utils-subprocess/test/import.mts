import api, { Subprocess, findExecutables } from "vionic-utils-subprocess";
const list: Promise<string[]> = findExecutables("adb");
const s: Subprocess = new api.Subprocess("node", ["--version"]);
const text: Promise<string> = s.combinedOutput();

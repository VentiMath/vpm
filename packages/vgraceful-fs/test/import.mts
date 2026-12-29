import fs, { gracefulify, readFile } from "vgraceful-fs";
readFile("a", "utf8", (err, text) => text.trim());
fs.readdir(".", { withFileTypes: true }, (err, entries) =>
  entries.map((item) => item.name),
);
const x: number = gracefulify({ value: 1 }).value;

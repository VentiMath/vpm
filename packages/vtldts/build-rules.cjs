"use strict";
// Run with a separately downloaded PSL snapshot. Retain the source revision
// and require review of changes to both sections before refreshing.
const fs = require("node:fs"),
  path = require("node:path");
const { createHash } = require("node:crypto");
const { domainToASCII, domainToUnicode } = require("node:url");
const input = fs.readFileSync(process.argv[2]);
const text = input.toString("utf8");
const revision = text.match(/^\/\/ COMMIT: ([0-9a-f]{40})$/m)?.[1];
const snapshot = text.match(/^\/\/ VERSION: (.+)$/m)?.[1];
if (!revision || !snapshot)
  throw Error("Expected a versioned Public Suffix List");
const data = {
  notice: text.split("\n\n")[0].replace(/^\/\/ /gm, ""),
  source: "https://publicsuffix.org/list/public_suffix_list.dat",
  revision,
  snapshot,
  sha256: createHash("sha256").update(input).digest("hex"),
  icann: [],
  private: [],
};
let section = null;
for (const raw of text.split("\n")) {
  const begin = /^\/\/ ===BEGIN (ICANN|PRIVATE) DOMAINS===/.exec(raw);
  if (begin) {
    section = data[begin[1].toLowerCase()];
    continue;
  }
  if (raw.startsWith("// ===END")) {
    section = null;
    continue;
  }
  if (!section || !raw.trim() || raw.startsWith("//")) continue;
  const value = raw.trim().split(/\s/)[0];
  const prefix = value.startsWith("*.")
    ? "*."
    : value.startsWith("!")
      ? "!"
      : "";
  const ascii = domainToASCII(value.slice(prefix.length));
  if (!ascii || !/^[a-z0-9._-]+$/.test(ascii))
    throw Error("Invalid domain: " + value);
  section.push(prefix + ascii);
}
if (section || data.icann.length < 6000 || data.private.length < 2000)
  throw Error("Incomplete suffix list");
for (const list of [data.icann, data.private]) {
  list.sort();
  if (new Set(list).size !== list.length) throw Error("Duplicate rule");
}
// Store every mixed spelling of multi-label international suffixes.
// Unrelated labels to the left of a rule never require IDNA conversion.
data.aliases = Object.create(null);
for (const value of [...data.icann, ...data.private]) {
  const base = value.replace(/^(?:!|\\*\\.)/, "");
  if (!base.includes("xn--")) continue;
  let names = [""];
  for (const label of base.split(".")) {
    const unicode = domainToUnicode(label);
    const spellings = unicode === label ? [label] : [label, unicode];
    names = names.flatMap((prefix) =>
      spellings.map((s) => (prefix ? prefix + "." + s : s)),
    );
  }
  data.aliases[base] = names.filter((name) => name !== base);
}
fs.writeFileSync(
  path.join(__dirname, "rules.json"),
  JSON.stringify(data, null, 2) + "\n",
);
console.log(snapshot, data.sha256, data.icann.length, data.private.length);

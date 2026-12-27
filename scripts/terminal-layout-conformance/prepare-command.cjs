"use strict";
// Extract only the public CLI registration from the pinned application tarball.
// Never execute the package installer, postinstall scripts or worker.
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-command-"));
try {
  const archive = "msw-2.7.5.tgz";
  execFileSync("npm", ["pack", "--ignore-scripts", "--silent", "msw@2.7.5"], {
    cwd,
  });
  const hash = createHash("sha512")
    .update(fs.readFileSync(path.join(cwd, archive)))
    .digest("base64");
  assert.equal(
    hash,
    "00MyTlY3TJutBa5kiU+jWiz2z5pNJDYHn2TgPkGkh92kMmNH43RqvMXd8y/7HxNn8RjzUbvZWYZjcS36fdb6sw==",
  );
  const source = execFileSync(
    "tar",
    ["-xOf", archive, "package/cli/index.js"],
    { cwd },
  );
  fs.writeFileSync(
    path.join(__dirname, "args/node_modules/msw-command.js"),
    source,
  );
  console.log("Verified MSW 2.7.5 command fixture");
} finally {
  fs.rmSync(cwd, { recursive: true, force: true });
}

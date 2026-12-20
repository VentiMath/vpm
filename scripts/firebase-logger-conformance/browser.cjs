"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { pathToFileURL } = require("node:url");
const { execFileSync } = require("node:child_process");
const chrome =
  process.env.CHROME_BIN ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((file) => fs.existsSync(file));
assert.ok(chrome, "Set CHROME_BIN to run the Firebase client checks");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-logger-browser-"));
function run(name, entry) {
  const dir = path.join(tmp, name);
  fs.mkdirSync(dir);
  execFileSync(
    "bun",
    [path.join(__dirname, "build.mjs"), dir, ...(entry ? [entry] : [])],
    { stdio: "inherit" },
  );
  const file = path.join(dir, "test.html");
  fs.writeFileSync(
    file,
    '<!doctype html><body><script src="client.js"></script>',
  );
  const dom = execFileSync(
    chrome,
    [
      "--headless",
      "--no-first-run",
      "--disable-background-networking",
      "--disable-dev-shm-usage",
      "--user-data-dir=" + path.join(dir, "profile"),
      "--dump-dom",
      pathToFileURL(file).href,
    ],
    { encoding: "utf8", timeout: 30000, stdio: ["ignore", "pipe", "pipe"] },
  );
  const result = dom.match(/<body>([^<]*)<\/body>/);
  assert.ok(result, dom.slice(0, 400));
  return JSON.parse(decodeURIComponent(result[1]));
}
try {
  const upstream = run("app");
  assert.equal(upstream.length, 3);
  assert.equal(upstream[0], "logger-check");
  assert.equal(upstream[1][1], "warn");
  assert.match(upstream[1][2], /invalid name/);
  assert.equal(upstream[2][0], "console");
  assert.match(upstream[2].join(" "), /another name/);
  assert.deepEqual(
    run(
      "vpm",
      process.argv[2] ||
        path.resolve(__dirname, "../../packages/vfirebase-logger/index.mjs"),
    ),
    upstream,
  );
  console.log(
    "Chrome: Firebase app and compat registration, shared log level, callback and unsubscribe match.",
  );
} finally {
  fs.rmSync(tmp, {
    recursive: true,
    force: true,
    maxRetries: 6,
    retryDelay: 100,
  });
}

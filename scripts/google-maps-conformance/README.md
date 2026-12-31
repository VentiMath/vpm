# Google Maps checks

Install the comparison fixture with `npm ci --ignore-scripts` here.
Run `node loader-browser.cjs`, `node archives.cjs loader` and
`node loader-contract.cjs` from this directory. The archive check installs
local tarballs twice with each package manager and checks both runtimes
and strict TypeScript. Use Chrome or set `CHROME_BIN`.

The browser test compares 1.16.8 and 2.1.3 separately with VPM. It intercepts
all browser requests and answers the Google script callback locally with
recording constructors. No key, billing or live Maps access is needed.
The measurements use a preloaded namespace and exclude network latency.

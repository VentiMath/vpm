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

## React map

Install the pinned React controls with `npm --prefix react ci --ignore-scripts`.
Run `node react-browser.cjs`, `node react-contract.cjs`, `bun react-contract.cjs`
and `node archives.cjs react`. The browser comparison runs the same fixture
against 2.20.6, 2.20.8 and VPM in development and production. The optional
`VPM_MAPS_CALLER` path supplies a local TSX file defining SimpleMap for the
same comparison. The test uses a fixture key and intercepts SDK traffic.
The additional VPM cases check Strict Mode, prop updates, user panning,
failure recovery and the modular SDK with no global constructor aliases.

The React benchmark compares with 2.20.6 using the same React and React DOM
versions on each side. The server case measures the pending hook. Mounted
cases use vjsdom, recording constructors and synchronous updates. They verify
the attached marker, map identity and final coordinates outside timing.
The results exclude map tiles, browser layout and network requests.

## Dependency removal trial

The only map importer was a documentation example missing from the route
table. Its one marker used neither InfoBox nor clustering. An isolated
checkout retired the example, its navigation entry, the unused key type
and the React Maps dependency. All 82 routes remained. A fresh Bun 1.5.0
install dropped nine lock records, including both clusterers and InfoBox.
The type check passed and all 974 production files matched by SHA-256.

This is a dependency cleanup option. Keeping a routed map in the future
would require a fresh caller check and an authorized browser key for
live verification.

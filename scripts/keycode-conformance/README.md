# Messenger keyboard checks

The panel reads one value, `keycode(event) === 'esc'`, from a document
keydown listener while it is open. Install the packed dependency as
`vkeycode` and change the default import. No global alias is needed.
This check used a disposable application build, not a deployment.

In Chrome, the real panel with a synthetic session and stand-in chat views
ignored typing and Enter, closed on Escape and registered exactly one
listener on each reopen. The signed-out state and unmount both had zero listeners.
The package handles two inputs differently from keycode 2.2.1.

| Input while open | keycode | vkeycode |
| --- | --- | --- |
| Escape with zero numeric fields | stays open | closes |
| Escape with code 27 during IME composition | closes | stays open |

The frozen Bun 1.5.0 install replaced one package with one package.
Type checking and the production build passed. The output module inventory
included the panel and vkeycode. The private app checks are separate from
these reproducible package checks.

```sh
npm ci --prefix scripts/keycode-conformance --ignore-scripts
node scripts/keycode-conformance/check.cjs
bun scripts/keycode-conformance/check.cjs
node --test packages/vkeycode/test/*.test.cjs
bun test packages/vkeycode/test/*.test.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vkeycode scripts/keycode-conformance/check.cjs
```

The [benchmark](../../packages/vkeycode/bench/results) checks an eight-event
sequence with matching results on both sides. It measured 34% less lookup
time on Bun. Node's difference fell inside the control spread. Individual
numeric Escape lookups took about one nanosecond longer on Bun. These are
lookup costs only.

## Release check

With the testing-library fixture installed, the shared release checker runs
the Node, Bun and strict type checks on both frozen installs. It bundles
the installed default export for Chrome and exercises the Messenger
keyboard decision with a focused input, composition, a numeric IME code,
a key-only event, physical Escape and listener removal. The browser fixture
models the listener and does not depend on the private application.

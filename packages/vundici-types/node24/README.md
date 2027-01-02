# vundici-types for Node 24

An independent declaration set for the web APIs referenced by Node 24.19.5
types. The single entry covers Fetch, HTTP web events and worker messages.
It does not install a runtime. It supplies no Undici clients, dispatchers,
mocks or other direct package APIs.

This is a local candidate. Test only in projects where the Node declarations
are the sole consumer of `undici-types`. Preserve that resolver key, since
Node imports it directly. Keep the Node declarations installed.

The package supports server projects without the DOM library. When the DOM
library is present its browser types continue to own the global names.
An upload filename requires a Blob. Server code must narrow parsed JSON
before reading its properties.

## Local verification

Pack this directory with `bun pm pack --ignore-scripts`. In an isolated
consumer, pin `@types/node` to `24.19.5` and set the `undici-types`
override to the resulting `file:./vundici-types-7.24.6.tgz`. Check that
the lock resolves the override to `vundici-types` and that the compiler
lists only one declaration under `undici-types/`. Use the
[consumer checks](../../../scripts/node24-types-conformance/) to test this
with fresh and frozen installs. The [benchmark](bench/) measures compiler
time for a small fixture.

# Compiler IDs and standalone buffer checks

Install the controls with `npm ci --ignore-scripts` in this directory and
in [sass-helpers-conformance](../sass-helpers-conformance). Only the latter
installs a compiler. The shared compiler version is Sass Embedded 2.3.0.

Run `caller.cjs` with Node 24 and Bun. The unchanged Sass host uses vvarint,
vsupports-color and vsync-message-port together. It checks synchronous CSS
against the reference compiler and verifies 132 concurrent replies by ID.
`node archives.cjs` repeats the checks using fresh and frozen npm and Bun
installs of [vvarint](../../packages/vvarint).

Sass Embedded 2.3.0 no longer imports buffer-builder. Its 0.2.0 control
remains a standalone test and benchmark fixture for
[vbuffer-builder](../../packages/vbuffer-builder). Run
`node builder-archives.cjs` to check its packed CJS and ESM entry points
and packet header bytes without loading a compiler.

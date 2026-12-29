# Tailwind build checks

## Node adapter

Use the pinned comparison fixture from the workspace root.

```sh
npm --prefix scripts/tailwind-build-conformance ci --ignore-scripts
node --test packages/vtailwindcss-node/test/*.test.cjs
bun test packages/vtailwindcss-node/test/*.test.cjs
node scripts/tailwind-build-conformance/node.cjs
bun scripts/tailwind-build-conformance/node.cjs
node scripts/tailwind-build-conformance/archives.cjs
```

The independent adapter and the 4.3.5 control compile the same stylesheets.
The example exercises layer order, bare and relative imports, theme and
variant definitions, local plugin loading, typography and aspect ratios.
Twelve builds compare generated CSS, input dependencies, incremental
candidates, source maps and inline comments. Ninety-six optimizer cases
exercise minification, source-map composition and negated media queries.

The archive check packs the entire VPM dependency graph locally. Fresh and
locked installs under npm and Bun exercise the packed code on Node and Bun
with the two declared engine peers. Each install compiles a strict consumer.
The [measurements](../../packages/vtailwindcss-node/bench/results) separate
compilation, map encoding and minification with remapping.

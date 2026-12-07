# Final-response acceptance

[fixture.json](fixture.json) pins the original finalhandler 2.1.1 archive. The
runner replaces only its package entry. All 106 enabled tests pass unchanged on
Node 24 and Bun; the original suite skips four HTTP/2 reason-phrase cases because
HTTP/2 has no reason phrase. No new exclusions or assertion adaptations.

```sh
npm --prefix scripts/finalhandler-conformance ci --ignore-scripts
node scripts/finalhandler-conformance/run.cjs --upstream
node scripts/finalhandler-conformance/run.cjs
bun scripts/finalhandler-conformance/run.cjs --upstream
bun scripts/finalhandler-conformance/run.cjs
```

`VPM_FINALHANDLER_ENTRY` selects an installed package. Upstream controls use their
complete original dependency stack from the pinned lockfile. VPM's original local
comparisons share VPM dependencies to isolate handler behavior. Both are retained.
[verification.json](verification.json) records the run counts and initial failures.

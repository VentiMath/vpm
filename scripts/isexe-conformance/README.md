# Executable-file acceptance

Pinned controls: isexe 4.0.0 and VentiMath's installed isexe 2.0.0 at application
main ae8fa6f0. The actual chain is Capacitor → Ionic subprocess utilities →
cross-spawn 7.0.6 → which 2.0.2 → isexe 2.0.0. The which caller is tested in the
separate which fixture; these upstream packages are comparison-only.

Run `node --test packages/visexe/test/*.test.cjs`,
`node scripts/isexe-conformance/contract.cjs` and the same checks on Bun.
The contract compares 2,696 mode/ownership/group and error outcomes; legacy
numeric permission bits are compared by truth value. Independent assertions
cover regular files, symlinks, directories, mutations, callbacks and semicolon
PATHEXT behavior. Tests create only temporary synthetic files.

`node scripts/isexe-conformance/archives.cjs` verifies fresh/frozen npm and Bun
installs, both module formats, exact archive acceptance and TS7 NodeNext/Bundler
consumers. There is no runtime dependency on either upstream control. Windows
rules are simulated on macOS; native Windows integration remains unverified.

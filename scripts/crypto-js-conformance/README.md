# Hash and encoding conformance

Control: **CryptoJS 4.2.0**, also the app's pin. The independently written SHA-256/HMAC implementation is checked against native `node:crypto`, browser Web Crypto, FIPS 180-4's SHA-256 definition and RFC 4231's fixed HMAC vectors.

`run.cjs` checks 7,216 comparisons for each of the native-runtime and independent-browser implementations: every byte length from 0 through 1,023, varied key lengths, Unicode, BOM, embedded NUL and a million-character input. Six fixed regressions cover padding boundaries, selected typed-array views/partial words, input isolation, cloning/concatenation, invalid encodings and long keys. Invalid hexadecimal/Base64 inputs intentionally reject instead of retaining upstream's silent byte changes.

`app.cjs` reads the two actual contest version functions from the private app's main revision and executes 402 comparisons without writing or retaining their code. Chrome runs 58 checks with independent Web Crypto plus the contest/mock-token call patterns. The app's mock HMAC mechanism is not represented as production authentication. TypeScript 7 and clean/frozen npm/Bun installs verify root and subpath imports.

```sh
npm --prefix scripts/crypto-js-conformance ci --ignore-scripts
node scripts/crypto-js-conformance/run.cjs
bun scripts/crypto-js-conformance/run.cjs
VPM_CRYPTO_NATIVE=1 node scripts/crypto-js-conformance/run.cjs
VPM_CRYPTO_NATIVE=1 bun scripts/crypto-js-conformance/run.cjs
node --test packages/vcrypto-js/test/hash.test.cjs
bun test packages/vcrypto-js/test/hash.test.cjs
node scripts/crypto-js-conformance/app.cjs
node scripts/crypto-js-conformance/browser.cjs
node scripts/crypto-js-conformance/types.cjs
node scripts/crypto-js-conformance/archives.cjs
```

[Isolated measurements](../../packages/vcrypto-js/bench/results/README.md) retain and validate the consumed result, use separate balanced workers and identical-source controls. These measure synchronous hashing/encoding, not whole-page or authentication throughput.

The Node/Bun benchmark selects `index.native.cjs`, the entry their package conditions resolve. The browser has a separate benchmark because it uses a different implementation.

## Frontend substitution

Replace the three callers’ package prefixes, import `WordArray` from `vcrypto-js` in the mock encoder, and keep the input string separate from the HMAC result. Remove `@types/crypto-js` alongside `crypto-js`. There is no alias or ambient namespace. See the [ESM consumer](consumer.mts) and [CommonJS consumer](consumer.cts).

In an isolated installation of the recorded application revision, the packed archive replaced both dependency records. A second installation from the frozen Bun lock passed the frontend typecheck and Vite build. The compiler listed only the VPM declarations for these imports. The application’s nine related files had 113 passing tests and five failures in an archive dialog. The unmodified control reproduced all five failures. Providing the test environment with `CSS.escape` from `vcss-escape` brought the affected file to 46 of 46 on both installations.

The [archive check](archives.cjs) removes the installed tree before reinstalling from each lock. Both installs check the exact declaration files for each module system. For browser checks, `VPM_CRYPTO_PACKAGE` may name an absolute installed package directory. The browser bundle resolves through the package export map and uses the same four subpaths as the callers.

## Browser measurement

After installing both this fixture and the [browser tools](../reader-conformance), run `OUTPUT=packages/vcrypto-js/bench/results/chrome.json node packages/vcrypto-js/bench/browser.cjs`. Set `CHROME_BIN` for a nonstandard Chrome location.

[Chrome samples](../../packages/vcrypto-js/bench/results/chrome.json) cover the 50-entry reader version including serialization and hexadecimal output. Four balanced comparisons used fresh browsers for each side. Each browser warmed up for at least 200 ms and ran 12 blocks of 750 calls. Two additional same-source pairs measured noise. All returned digests agreed. The median paired change was −9.6%, beyond the 2.7% control spread in each pair. These measurements cover synchronous work inside the page and exclude the browser startup and page load.

## Release checks

The offline and release checks share a consumer for the root export,
four imported subpaths and the local declarations. Both installers must
work without CryptoJS or its declaration package. The Chrome check reads
the bundler input list to ensure the browser subpaths resolve inside the
installed VPM package and no native entry is bundled.

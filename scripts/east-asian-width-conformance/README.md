# East Asian Width acceptance

Control: get-east-asian-width 1.7.0, upstream commit
4d326374582406bdd9b430f992423a8c63dbadda. Runtime code is independent. The pinned
fixture packages and retained MIT upstream tests are test-only.

Unicode data comes directly from
[Unicode 18.0.0 EastAsianWidth.txt](https://www.unicode.org/Public/18.0.0/ucd/EastAsianWidth.txt).
SHA256: a0cf29eacd00cfcaec4381c6b7c281685f18dbb4e7ff82b4076ccb342ca839aa.
This matches the upstream version's data, rather than whatever a host ICU happens
to implement. The source and Unicode license are retained under `unicode/`.

- `generate.cjs --check` verifies byte-for-byte regeneration from that source.
- `contract.cjs` makes 4,456,568 checks: all 1,114,112 code points against the
  normative data and upstream category/default-width/ambiguous-width results,
  plus invalid inputs and unusual options.
- `upstream.cjs` executes all seven original upstream groups (15 assertions),
  adapting imports and AVA assertions only. `VPM_EAW_CONTROL=1` uses upstream.
- Five unit groups cover category examples, CJK reserved ranges, private use,
  surrogates, safe out-of-range integers, errors, option access and truthiness,
  and the distinction between code-point properties and grapheme layout.
- `callers.cjs` compares 6,102 results through unchanged string-width 9.0.0 and
  8.1.0 bodies, injecting only the width dependency. It observes 26,820 and
  26,239 actual width calls respectively, including CJK, combining marks,
  halfwidth forms, emoji/ZWJ, ANSI, malformed UTF-16 and seeded mixed strings.
- `archives.cjs` checks fresh/frozen dependency-free npm and Bun installs,
  ESM/CommonJS function identity, installed acceptance and TypeScript 7 with
  NodeNext and bundler resolution. The Unicode license/table must be packed.

Run `npm ci --ignore-scripts` in this directory, then the scripts with Node and
Bun; archives run with Node. No network is needed after fixture installation.

Application baseline: 7293da0f687f37ef506fd0e3e3daaaba41e35348. Its lockfile has
string-width 4.2.3 and 5.1.2 under Ionic/CLI formatting, not a direct dependency on
this current lookup package. These caller tests establish current API readiness;
they do not claim the app already runs it. Next is the owned string-width caller
and integration into visaacs-cliui, with its complete archive closure checked.

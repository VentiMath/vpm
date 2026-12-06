# vpath-to-regexp

Parse route patterns, match request paths and generate URLs from parameters.
Independent runtime for the `path-to-regexp` 8.4.2 contract used by Express 5.3.0 through Router 2.3.0.
Zero runtime dependencies; CommonJS, native ESM imports and TypeScript declarations.

```js
const { match, compile, parse, stringify, pathToRegexp, TokenData } = require('vpath-to-regexp');
// Also: import { match, compile } from 'vpath-to-regexp';

match('/users/:id')('/users/alice');
// { path: '/users/alice', params: { id: 'alice' } }
match('/files/*parts')('/files/a/b');
// { path: '/files/a/b', params: { parts: ['a', 'b'] } }
compile('/users/:id')({ id: 'a/b' }); // '/users/a%2Fb'
compile('/users{/:id}')({});         // '/users'
```

## Improvements

- **Span-based parsing.** Literal spans are sliced directly; identifiers use a
  Unicode-aware scan. Parsing avoids spreading the entire route into a character
  array and repeatedly appending ordinary text. Error offsets retain upstream's
  Unicode-code-point indexing.
- **Isolated compiled state.** Externally supplied token graphs are validated and
  copied once. Mutating a token, group, array or option after compilation cannot
  rename a match parameter or change a generated URL. Upstream closures retain
  token objects and observe those changes. Returned regex keys are detached too.
- **Lossless parameter names.** `stringify()` escapes quotes and backslashes using
  the route grammar. Upstream emits JSON escapes, so a newline in a name becomes
  the letter `n` after parsing. VPM preserves control characters and lone
  surrogates, and quotes names before Unicode identifier continuations outside
  the BMP or after empty text tokens.
- **Less request-path allocation.** Default decoding bypasses `decodeURIComponent`
  when no percent sign is present. Default wildcard decoding reuses the split
  array. Complete static matches avoid creating a regex capture array. URL
  templates use private token plans instead of a closure per token; constant
  templates avoid the missing-parameter array. Default URL encoding skips the
  native encoder only for its exact ASCII safe character set.
- **Explicit contracts.** Options, tokens, custom codec results and runtime inputs
  are validated. URL generation reads own parameter properties, snapshots wildcard
  lengths and reads each element once. Cyclic graphs and excessive nesting fail
  with useful errors. Alternative counts are checked before expansion.

The regular-expression compiler is independently implemented. It expands optional groups in order, plans capture constraints from surrounding literals and segment boundaries, then emits expressions and capture keys together. The existing VPM parser, validation and URL-generation code is retained. The 256-alternative limit and matching/backtracking rules preserve the 8.4.2 contract; they are not new security claims. The original corpus and 8,000 generated token grammars verify identical regex sources, flags, capture order and results, including adversarial paths.

Upstream 9.0.1 was reviewed. It changes repeated-capture splitting, explicit trailing-delimiter handling and empty-value generation, and removes the runtime TokenData constructor. This package deliberately keeps the contract required by the current Express/Router callers. It does not claim version 9 parity; exact examples and the reviewed revision are in [PROVENANCE.json](PROVENANCE.json).

## API

`parse(path, options?)` returns mutable `TokenData` with `tokens` and
`originalPath`. Supported tokens are `{ type: 'text', value }`,
`{ type: 'param', name }`, `{ type: 'wildcard', name }`, and
`{ type: 'group', tokens }`. `new TokenData(tokens, originalPath?)` is a lightweight
container; consuming operations validate it. Structural token objects, frozen
arrays and readonly TypeScript arrays are accepted.

`pathToRegexp(path, options?)` returns `{ regexp, keys }`. `path` accepts a string,
TokenData or nested arrays of either. Alternatives retain their input order.
The result is caller-owned; later input mutations do not affect it.

`match(path, options?)` builds a reusable function returning `false` or
`{ path, params }`. `path` contains the original matched text and casing. `params`
is a fresh null-prototype object, with strings for named parameters and arrays
for wildcards. Duplicate names retain the last participating capture. Failed
matches do not run decoders. Prefix matches end at a delimiter boundary.

`compile(path, options?)` builds a reusable URL generator. Its input is a string
or TokenData, with arrays reserved for matching alternatives. Parameter values
are strings; encoded wildcard values are nonempty arrays of strings. Missing or
null values omit their enclosing optional group, or cause an error if required.
Optional groups retain upstream's evaluation and error order: callbacks for a
partially present group can run before that group is omitted. Without arguments,
the generator uses an empty parameter object.

`stringify(data)` returns route syntax from TokenData. Groups use braces, named
parameters use `:name`, and wildcards use `*name`. Names may be quoted; text escapes
reserved punctuation. Unicode names and literal control characters round-trip.
Text-token boundaries and empty text tokens are not preserved by reparsing.

`PathError` extends TypeError and retains `originalPath`, including upstream's
error-message help URL. Ordinary schema/option/type errors are TypeErrors;
malformed percent encoding still throws URIError. Exceptions from getters,
proxies and custom callbacks propagate unchanged.

### Options

| Option | Used by | Default | Meaning |
| --- | --- | --- | --- |
| `encodePath` | parse, compile, match, pathToRegexp | identity | Encode literal text in string routes. |
| `delimiter` | compile, match, pathToRegexp | `/` | Nonempty segment delimiter. |
| `encode` | compile | encodeURIComponent | Encode parameter values, or `false` for raw strings. |
| `decode` | match | decodeURIComponent | Decode captures, or `false` for raw strings. |
| `end` | match, pathToRegexp | true | Require a complete match. |
| `trailing` | match, pathToRegexp | true | Allow one optional trailing delimiter. |
| `sensitive` | match, pathToRegexp | false | Use case-sensitive matching when true. |

Each recognized option is read once per operation. Custom codecs must return
strings. Custom wildcard decoders retain upstream's Array.map callback arguments
(value, index, original split array), while parameter decoders receive one value.
With `decode: false`, wildcard captures remain strings. With `encode: false`,
wildcard inputs must also be strings; raw output is not percent-encoded.
No global route cache or generated JavaScript is used.

### Intentional compatibility changes

- Compiled functions and regex keys no longer observe later input-token mutations.
- Generation uses own parameter/array entries; inherited values and sparse
  wildcard elements cannot supply parameters. Values and wildcard lengths are
  read once per occurrence. Repeated parameter names still cause repeated reads.
- Paths and matched inputs must be strings or the documented token structures;
  no implicit coercion. Generator arguments and options must be non-null objects,
  excluding arrays. Unknown options are ignored; known booleans must be booleans,
  delimiters nonempty strings, codecs functions (or supported `false`), and codec
  results strings. Undefined options retain defaults.
- Tokens must have known types and string fields; names cannot be empty, and
  token/path arrays must have own entries. Getter/proxy errors propagate.
- Groups and nested path arrays permit at most **128 levels**. Cycles fail
  explicitly. The original **256 generated alternatives** limit is unchanged.
- Corrected name serialization may contain literal control characters where
  upstream emitted JSON-style escapes. No route-regexp syntax from older major
  versions is added: use Express 5 named wildcards and brace groups.

## Verification

365 groups on Node 24 and Bun cover all 344 original data cases and upstream
error contracts, plus 20 focused regressions. The corpus compares matching results,
regex sources/flags/capture order and URL output with the verified 8.4.2 fixture.
Additional checks include all 65,536 UTF-16 code units in names and URL encoding, 4,000 generated
route/input comparisons, mutation isolation, getter counts, custom codecs,
malformed URIs, prototype-shaped names, cycles, nesting, alternative limits,
adversarial paths and CJS/ESM identities. Original TypeScript test sources are
retained as text fixtures; the generated corpus needs no test-runner dependency.

The shared integration gate substitutes this package into the real Express 5
router. Its HTTP checks cover parameters, wildcards, optional groups,
array routes, percent decoding and malformed escapes, mount boundaries, strict
routing, case sensitivity and prototype-shaped names. Archive checks install
with npm and Bun, exercise CJS/ESM on both runtimes, verify seven-file contents,
and compile TypeScript 7 consumers without platform ambient types.

```sh
node --test packages/vpath-to-regexp/test/*.test.cjs
bun test packages/vpath-to-regexp/test
bun run typecheck
node scripts/integration.cjs
bun scripts/integration.cjs
node scripts/check-media-archives.cjs
```

The [rewrite verification record](../../scripts/express-conformance/path-rewrite-verification.json)
records current acceptance results, the complete offline integration gate and
fresh archive checks. Broader shared coverage is described in the
[central integration gate](../../IMPROVEMENTS.md#the-integration-gate).

## Benchmarks

[Current process-isolated measurements](bench/README.md) separate parsing,
expression construction, steady-state matching, URL generation and serialization.
Four comparison pairs alternate process order; two identical-source controls
measure noise. One implementation runs per worker, with validation outside the
timed region and raw samples/source hashes retained. These operations do not
establish application HTTP throughput.

```sh
OUTPUT=packages/vpath-to-regexp/bench/process-results/node24.json node packages/vpath-to-regexp/bench/process.cjs
OUTPUT=packages/vpath-to-regexp/bench/process-results/bun.json bun packages/vpath-to-regexp/bench/process.cjs
```

The older `compare.cjs` and October JSON results measured the previous runtime
with a shared-process harness. They are historical artifacts, not current speed claims.

## Distribution and provenance

Node.js 24+ package baseline; local testing and benchmarks target Node 24 and Bun.
Use the workspace or pack with `bun pm pack --ignore-scripts` and install the
resulting archive. Not yet published to npm. Tests, upstream fixtures and benchmark
results are excluded from the seven-file archive.

The independently implemented runtime targets [path-to-regexp 8.4.2](https://github.com/pillarjs/path-to-regexp/tree/cbf30259e6d34d6135f9e7dbaa3371e7188f9936)
as its compatibility contract. [LICENSE](LICENSE) retains upstream attribution for the reference material;
[PROVENANCE.json](PROVENANCE.json) records archive integrity, source revision and
test hashes. [Declarations](index.d.ts) cover every public export.

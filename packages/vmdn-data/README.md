# vmdn-data

A dependency-free subset of the CSS data read by CSS Tree 3.2.1. It exposes `css/properties.json`, `css/syntaxes.json` and `css/at-rules.json`, as well as the same records on `css.properties`, `css.syntaxes` and `css.atRules`. Each record supplies the syntax field used by the lexer. Font descriptors and the other covered at-rules are available under their CSS names.

The generator in this directory builds 311 property rules, 178 syntax entries and five at-rules from local rules and VPM’s named colors. Run `node packages/vmdn-data/generate.cjs --check` in the workspace to verify the shipped JSON. The package archive needs no generation step.

The benchmark compares this smaller CSS-only data set with the three complete upstream tables. A shorter decode time reflects the reduction in data. It does not predict a speedup for the whole app test suite.

The compatibility target is mdn-data 2.39.0 for this use of CSS Tree, with a second control at 2.27.1. Other CSS modules, complete selector and at-rule parsing, prose, browser compatibility, localization, API and HTTP data are outside the scope. A successful grammar match alone does not establish browser support.

[Caller checks](../../scripts/testing-library-conformance#css-grammar-data) · [Node and Bun benchmarks](bench/results)

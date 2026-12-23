# vcss-tree

Value, declaration and selector trees for cssstyle and DOM Selector in jsdom 27.4.0. The compatibility target is css-tree 3.2.1.

`parse` accepts value, declaration, declarationList, selector, selectorList, rule, block and stylesheet contexts. `generate` serializes the resulting nodes. The package supports traversal, cloning, plain trees and CSS grammar forks. Matching uses locally authored vmdn-data rules with lazy compilation. A fork has its own grammar cache.

The verified surface is declaration acceptance and the selector operations used by these callers. Full CSS parsing and recovery, source locations and maps, grammar diagnostics, linked list mutations, complete draft support and the CSS Tree CLI are outside scope. Nested groups are limited to 128 levels and matching has a work limit.

[Caller checks](../../scripts/testing-library-conformance#css-parsing-and-matching) · [Node and Bun benchmarks](bench/results)

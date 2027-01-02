# vmailparser-types

Buffered message declarations for the SMTP service, checked against
`@types/mailparser` 3.9.0 and `mailparser` 3.9.36. Keep the runtime and
Node declarations. Replace the development types with this package and
include `vmailparser-types` in `compilerOptions.types`. Keep importing
`simpleParser` and `ParsedMail` from `mailparser`.

The promise API accepts bytes or text. It covers grouped reply addresses,
recipient lists, threading metadata, text and HTML, headers, attachment
buffers and content IDs. Callers must narrow values from the header map.
An absent HTML body can be false or undefined.

Streaming and callback parsers, decoder configuration, and delivery APIs
are outside this declaration set. It contains no runtime or mail data.

[Caller checks](../../scripts/build-types-conformance#vmailparser-types) ·
[Compiler measurements](bench/) · [Provenance](PROVENANCE.json)

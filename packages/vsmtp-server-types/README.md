# vsmtp-server-types

Inbound mail declarations for the callbacks used with `smtp-server` 3.19.17,
checked against `@types/smtp-server` 3.5.13. Keep the runtime and Node type
provider, replace the development types and add `vsmtp-server-types` to
`compilerOptions.types`. Existing imports from `smtp-server` stay unchanged.

Covers connection limits, session cleanup, envelope checks, streamed DATA,
size and error replies, the underlying connection listener and startup.
Check that a sender exists before accessing its address. A bounce can have
an empty sender address. Check the size flag after draining DATA.

The declarations do not load Nodemailer's outbound message types. TLS setup,
authentication handlers, LMTP, socket transports and mail delivery clients
are outside this package. No JavaScript ships in it.

[Caller checks](../../scripts/build-types-conformance#vsmtp-server-types) ·
[Compiler measurements](bench/) · [Provenance](PROVENANCE.json)

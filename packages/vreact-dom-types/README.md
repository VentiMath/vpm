# vreact-dom-types

TypeScript declarations for React DOM 19.3 on the web. The comparison uses `@types/react-dom` 19.3.0. All entries use the component and node types from [vreact-types](../vreact-types).

| Type entry | Tested use |
| --- | --- |
| `vreact-dom-types` | Portals for menus, footnotes and separate documents. Synchronous updates and form state. |
| `vreact-dom-types/client` | Root creation, render, unmount, hydration and error reporting. |
| `vreact-dom-types/server` | Static markup for problem tests and string rendering. |

Keep the `react-dom` runtime imports. For TypeScript, map `react-dom`, `react-dom/client` and `react-dom/server` to `index.d.ts`, `client.d.ts` and `server.d.ts` from this package. Apply the [React mappings](../vreact-types) in the same project and check the compiler file list for duplicate ambient declarations.

The tested scope excludes streaming, static prerender APIs, resource hints, test utilities and experimental APIs. This package contains no JavaScript.

[Caller checks](../../scripts/react-types-conformance#vreact-dom-types) · [Compiler measurements](bench) · [Provenance](PROVENANCE.json)

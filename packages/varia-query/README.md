# varia-query

HTML roles and state filters for Testing Library. VentiMath's test stack
uses aria-query 5.3.0 in Testing Library DOM and 5.3.2 in Jest DOM. This
independent implementation targets the three indexes those callers read.
There are no runtime dependencies.

```js
import { roles, roleElements, elementRoles } from "varia-query";

roles.get("button").props["aria-pressed"] !== undefined; // true
roleElements.get("heading").map(element => element.name); // h1 through h6
elementRoles.get({ name: "input", attributes: [{ name: "type", value: "checkbox" }] });
// ["checkbox"]
```

- `roles` covers 139 roles, with `abstract` and `props` for each. A null
  value means the property is supported with no specified default. An
  absent key means the role does not support that filter.
- `roleElements` maps 55 roles to HTML concepts. `elementRoles` provides
  the inverse mapping for 112 distinct descriptors. Both indexes share
  one definition of each association.
- All three support iteration, `get`, `has`, `keys`, `values`, `entries`
  and `forEach`. Each `roleElements` list is a fresh snapshot. The shared descriptors and role properties are read-only.
  Import `ARIARole` as a type for role names.

## Context and scope

A table cell can have a different role inside a grid. The 5.3.2 control
returns `cell` when given its own grid-scoped `td` descriptor. VPM checks
the supplied context, so that descriptor returns `gridcell`. Likewise
a nested header or footer and the unscoped generic aside round-trip to
their own role. A bare tag with no exact descriptor still takes the first
matching role. Attribute order matters. The repeated URL-input mapping in
the reference combobox list appears once here.

The caller still decides which HTML constraints apply in a live document.
This package does not compute accessible names or visibility. Standalone
`aria` and `dom` catalogs, full role taxonomy and other role metadata are
outside this scope. See [comparisons](../../scripts/testing-library-conformance/README.md#role-queries),
[benchmarks](bench/results/README.md) and [provenance](PROVENANCE.json).

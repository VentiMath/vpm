# vy18n

Read-only command messages for MSW 2.7.5 through yargs 17.7.2. The
compatibility target is y18n 5.0.8. The command supplies its own JSON
catalogs. This package contains no translations.

```js
import create from "vy18n"

const messages = create({ directory: "./locales", locale: "fr-CA", updateFiles: false })
const { __, __n } = messages
console.log(__("Show help"))
console.log(__n("%d file", "%d files", 2))
```

An exact file wins. Fallback also tries regional spellings with a dash or
underscore, then the language. Set `fallbackToLanguage: false` for exact
files only. Missing keys retain the source wording. Each instance caches
its catalogs. `updateLocale` applies an in-memory override to the selected
locale. Both `locale` and `getLocale()` reflect changes from `setLocale`.

Upstream can leave the locale property stale after switching languages,
miss the French catalog for `fr-CA`, and treat inherited object names as
messages. The [comparison](../../scripts/terminal-layout-conformance/locales.cjs)
checks all three differences.

The API supports formatted strings, template tags, and yargs' one/other
plural forms. It does not implement general language-specific plural rules.
File generation is outside the MSW use case. Setting `updateFiles: true`
throws. Invalid catalogs and read errors other than missing files propagate.

[Command checks](../../scripts/terminal-layout-conformance#command-locales) ·
[Measurements](bench/results)

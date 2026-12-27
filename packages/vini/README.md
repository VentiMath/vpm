# vini

Read and write INI settings for Android virtual device discovery. The
comparison targets are ini 7.0.0 and the 4.1.3 version used by native-run
2.0.3. The package has no runtime dependencies.

```js
import { decode, encode } from "vini";

const device = decode("avd.ini.displayname=Demo\nhw.lcd.width=1080");
device["hw.lcd.width"]; // "1080"
encode(device, { whitespace: true });
```

`parse` and `stringify` alias `decode` and `encode`. Dots in a setting name
remain literal. In section headers they describe nesting. Escape a dot
as `\.` to keep it in a section name. Numeric fields stay strings, bare
keys mean true and the values `true`, `false` and `null` become scalars.
Dictionaries have no prototype. The special key `__proto__` is ignored.

The encoder quotes paths with doubled backslashes or a backslash before
a comment marker. Both controls can lose characters when they write and
reread those paths. Both can read the quoted form. With
`bracketedArray: false`, repeated keys form lists independently inside
each section. Comments and original spacing are discarded. Settings
are text, scalars, arrays of scalars and nested dictionaries. This API
does not edit INI files in place or expand environment variables.

[Caller checks](../../scripts/native-run-conformance#emulator-settings) · [Measurements](bench/results)

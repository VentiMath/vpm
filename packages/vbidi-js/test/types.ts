import bidi = require("vbidi-js");
const dir: 0 | 1 | null = bidi().firstStrong("שלום");
// @ts-expect-error Caller scope excludes character levels.
bidi().getEmbeddingLevels("x").levels;

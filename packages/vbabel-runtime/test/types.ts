import extend = require("vbabel-runtime/helpers/extends");
import without = require("vbabel-runtime/helpers/objectWithoutPropertiesLoose");
const next = extend({ value: 1 }, null, { value: "new", disabled: true });
const value: string = next.value;
const { disabled } = without(next, ["value"]);
// @ts-expect-error excluded props are absent
without(next, ["value"]).value;

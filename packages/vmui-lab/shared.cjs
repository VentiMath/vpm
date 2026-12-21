"use strict";
const { styled, useThemeProps } = require("vmui-material/styles");

const upper = (value) => value.charAt(0).toUpperCase() + value.slice(1);
const positions = new Map([
  ["right", "positionRight"],
  ["left", "positionLeft"],
  ["alternate", "positionAlternate"],
  ["alternate-reverse", "positionAlternateReverse"],
]);

function slots(component, names = []) {
  const key =
    component.charAt(0).toLowerCase() + component.slice(1) + "Classes";
  const utility = (slot) => "Mui" + component + "-" + slot;
  const table = Object.freeze(
    Object.fromEntries(["root", ...names].map((s) => [s, utility(s)])),
  );
  function classes(props, variants) {
    const overrides = props.classes;
    let result = table.root;
    if (overrides && Object.hasOwn(overrides, "root") && overrides.root)
      result += " " + overrides.root;
    if (variants)
      for (const slot of variants) {
        result += " " + (table[slot] ?? utility(slot));
        if (overrides && Object.hasOwn(overrides, slot) && overrides[slot])
          result += " " + overrides[slot];
      }
    return props.className ? result + " " + props.className : result;
  }
  return {
    classes,
    defaults: (props) => useThemeProps({ name: "Mui" + component, props }),
    exports: { [key]: table, ["get" + component + "UtilityClass"]: utility },
  };
}
function root(component, tag, rules) {
  return styled(tag, {
    name: "Mui" + component,
    slot: "Root",
    overridesResolver: ({ ownerState }, overrides) => [
      overrides.root,
      ...ownerState.labSlots.map((key) => overrides[key]),
    ],
  })(rules);
}
module.exports = { slots, root, upper, positions };

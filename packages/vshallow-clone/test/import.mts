import copy from "vshallow-clone";
const preset = copy(["env", { targets: { node: true } }] as const);
const node: true = preset[1].targets.node;
const view: Int16Array = copy(new Int16Array(2));
// @ts-expect-error The tuple has only two entries.
preset[2];

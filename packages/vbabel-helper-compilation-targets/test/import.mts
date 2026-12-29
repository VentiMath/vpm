import getTargets, {
  getInclusionReasons,
  filterItems,
  type Targets,
} from "vbabel-helper-compilation-targets";
const targets: Targets = getTargets({ esmodules: "intersect", node: 24 });
const list = { test: { node: "24.1" } };
const selected: Set<string> = filterItems(
  list,
  new Set(),
  new Set(),
  targets,
  null,
);
const explanation: Targets = getInclusionReasons("test", targets, list);

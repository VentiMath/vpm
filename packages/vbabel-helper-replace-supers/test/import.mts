import ReplaceSupers, {
  type MethodPath,
  type ReplaceOptions,
  environmentVisitor,
  skipAllButComputedKey,
  type BoundaryPath,
} from "vbabel-helper-replace-supers";
declare const path: MethodPath;
declare const boundary: BoundaryPath;
declare const file: ReplaceOptions["file"];
const x = new ReplaceSupers({
  methodPath: path,
  getObjectRef: () => ({ type: "Identifier", name: "Button" }),
  file,
  constantSuper: true,
});
const name: string = x.getObjectRef().name;
const visit: object = environmentVisitor;
skipAllButComputedKey(boundary);
new ReplaceSupers({
  methodPath: path,
  objectRef: { type: "Identifier" },
  file,
  // @ts-expect-error constantSuper expects a boolean
  constantSuper: "no",
});

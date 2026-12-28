import api = require("vbabel-helper-replace-supers");
declare const methodPath: api.MethodPath;
const file = {
  addHelper(name: string) {
    return { type: "Identifier", name };
  },
};
const x = new api.default({
  methodPath,
  objectRef: { type: "Identifier", name: "View" },
  file,
});
const name: string = x.getObjectRef().name;
const done: void = x.replace();
// @ts-expect-error a home object or a callback is required
new api.default({ methodPath, file });

"use strict";
// Each entry point supplies extensions from its own module graph. Mixing
// import and require here can load two independent ProseMirror runtimes.
module.exports = function create(Extension, registry) {
  const entries = Object.entries(registry).map(([name, extension]) => [
    name[0].toLowerCase() + name.slice(1),
    extension,
  ]);
  return Extension.create({
    name: "starterKit",
    addExtensions() {
      const result = [];
      const options = this.options;
      for (const [key, extension] of entries) {
        const setting = options[key];
        if (setting !== false) result.push(extension.configure(setting ?? {}));
      }
      return result;
    },
  });
};

"use strict";

// ProseMirror handles the reserved text type, including marks and DOM text.
// A custom renderer here would interfere with the editor's serialization.
module.exports = (Node) => Node.create({ group: "inline", name: "text" });

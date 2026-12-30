"use strict";

// The editor chooses the first eligible block when a document needs filling.
// This also works with custom schemas whose first block is a heading.
module.exports = (Node) =>
  Node.create({ topNode: true, content: "block+", name: "doc" });

"use strict";

const directive = /[@#]__PURE__/;

function annotateAsPure(target) {
  // A removed traversal path has no node. It cannot carry a code annotation.
  const node = "node" in target ? target.node : target;
  if (node == null) return;

  const comments = node.leadingComments;
  if (comments) {
    for (let i = 0; i < comments.length; i++) {
      if (directive.test(comments[i].value)) return;
    }
  }
  const marker = { type: "CommentBlock", value: "#__PURE__" };
  if (!comments?.length) node.leadingComments = [marker];
  else node.leadingComments = [marker, ...comments];
}

Object.defineProperty(exports, "__esModule", { value: true });
exports.default = annotateAsPure;

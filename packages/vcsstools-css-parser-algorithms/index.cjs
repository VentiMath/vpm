"use strict";
const {
  TokenType: T,
  ParseError,
  mirrorVariant,
  mirrorVariantType,
} = require("vcsstools-css-tokenizer");
// Bind the syntax tags once. In Node, repeatedly indexing the dynamic token
// table in the inner loop costs more than constructing the nodes.
const {
  Function: FunctionToken,
  OpenParen,
  OpenSquare,
  OpenCurly,
  Whitespace,
  Comment,
  Comma,
  EOF,
  CloseParen,
} = T;
const ComponentValueType = {
  Token: "token",
  Comment: "comment",
  Whitespace: "whitespace",
  Function: "function",
  SimpleBlock: "simple-block",
};
const kind = ComponentValueType;
class Leaf {
  constructor(type, value) {
    this.type = type;
    this.value = value;
  }
  tokens() {
    return [this.value];
  }
  toString() {
    return this.value[1];
  }
  toJSON() {
    return { type: this.type, tokens: this.tokens() };
  }
}
class TokenNode extends Leaf {
  constructor(token) {
    super(kind.Token, token);
  }
  isTokenNode() {
    return true;
  }
  static isTokenNode(node) {
    return node instanceof TokenNode && node.type === kind.Token;
  }
}
class CommentNode extends Leaf {
  constructor(token) {
    super(kind.Comment, token);
  }
  isCommentNode() {
    return true;
  }
  static isCommentNode(node) {
    return node instanceof CommentNode && node.type === kind.Comment;
  }
}
class WhitespaceNode extends Leaf {
  constructor(tokens) {
    super(kind.Whitespace, tokens);
  }
  tokens() {
    return this.value;
  }
  toString() {
    let result = "";
    for (const token of this.value) result += token[1];
    return result;
  }
  isWhitespaceNode() {
    return true;
  }
  static isWhitespaceNode(node) {
    return node instanceof WhitespaceNode && node.type === kind.Whitespace;
  }
}
const { isTokenNode } = TokenNode,
  { isCommentNode } = CommentNode,
  { isWhitespaceNode } = WhitespaceNode;
function isWhiteSpaceOrCommentNode(node) {
  return isWhitespaceNode(node) || isCommentNode(node);
}

class ContainerNodeBaseClass {
  constructor(children = []) {
    this.value = children;
  }
  at(index) {
    return typeof index === "number" ? this.value.at(index) : undefined;
  }
  indexOf(child) {
    return this.value.indexOf(child);
  }
  forEach(cb, state) {
    return visit(this, cb, state, false);
  }
  walk(cb, state) {
    visit(this, cb, state, true);
  }
  tokens() {
    return flatten(this, false);
  }
  toString() {
    return flatten(this, true);
  }
  toJSON() {
    const prefix = this.name
      ? { name: this.getName() }
      : { startToken: this.startToken };
    return {
      type: this.type,
      ...prefix,
      tokens: this.tokens(),
      value: this.value,
    };
  }
}
class FunctionNode extends ContainerNodeBaseClass {
  constructor(name, endToken, children) {
    super(children);
    this.type = kind.Function;
    this.name = name;
    this.endToken = endToken;
  }
  getName() {
    return this.name[4].value;
  }
  normalize() {
    if (this.endToken[0] === EOF)
      this.endToken = [CloseParen, ")", -1, -1, undefined];
  }
  isFunctionNode() {
    return true;
  }
  static isFunctionNode(node) {
    return node instanceof FunctionNode && node.type === kind.Function;
  }
}
class SimpleBlockNode extends ContainerNodeBaseClass {
  constructor(startToken, endToken, children) {
    super(children);
    this.type = kind.SimpleBlock;
    this.startToken = startToken;
    this.endToken = endToken;
  }
  normalize() {
    if (this.endToken[0] === EOF)
      this.endToken = mirrorVariant(this.startToken) ?? this.endToken;
  }
  isSimpleBlockNode() {
    return true;
  }
  static isSimpleBlockNode(node) {
    return node instanceof SimpleBlockNode && node.type === kind.SimpleBlock;
  }
}
const { isFunctionNode } = FunctionNode,
  { isSimpleBlockNode } = SimpleBlockNode;
const container = (node) =>
  node.type === kind.SimpleBlock || node.type === kind.Function;

// Keep this traversal independent of the JavaScript call stack. Emit source
// text directly for stringification without constructing intermediate lists.
function flatten(root, asText) {
  const pending = [root],
    tokens = asText ? null : [];
  let text = "";
  function emit(t) {
    if (asText) text += t[1];
    else tokens.push(t);
  }
  while (pending.length) {
    const node = pending.pop();
    if (Array.isArray(node)) emit(node);
    else if (container(node)) {
      emit(node.name ?? node.startToken);
      if (node.endToken[0] !== EOF) pending.push(node.endToken);
      for (let i = node.value.length - 1; i >= 0; i--)
        pending.push(node.value[i]);
    } else if (isWhitespaceNode(node)) {
      for (const token of node.value) emit(token);
    } else emit(node.value);
  }
  return asText ? text : tokens;
}
function stringify(groups) {
  let text = "",
    delimiter = "";
  for (const list of groups) {
    text += delimiter;
    delimiter = ",";
    for (const node of list) text += node.toString();
  }
  return text;
}
function sourceIndices(source) {
  const list = Array.isArray(source) ? source : [source];
  if (!list.length) return [0, 0];
  const a = list[0].tokens(),
    b = list.length === 1 ? a : list.at(-1).tokens();
  return [a[0]?.[2] ?? 0, b.at(-1)?.[3] ?? 0];
}

// A group owns its comma separators until the matching delimiter is seen.
// An EOF belongs to every unfinished ancestor and is never consumed twice.
function read(tokens, options, split) {
  const groups = [[]],
    stack = [];
  let list = groups[0],
    expected,
    stop;
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index],
      type = token[0];
    if (type === EOF) {
      stop = token;
      break;
    }
    if (type === expected && stack.length) {
      const frame = stack.pop();
      frame.node.endToken = token;
      list = frame.list;
      expected = frame.expected;
    } else if (
      type === FunctionToken ||
      type === OpenParen ||
      type === OpenSquare ||
      type === OpenCurly
    ) {
      const functionCall = type === FunctionToken;
      const node = functionCall
        ? new FunctionNode(token, null, [])
        : new SimpleBlockNode(token, null, []);
      list.push(node);
      stack.push({ list, expected, node });
      expected = functionCall ? CloseParen : mirrorVariantType(type);
      list = node.value;
    } else if (split && type === Comma && !stack.length) {
      list = [];
      groups.push(list);
    } else if (type === Whitespace) {
      const spans = [token];
      while (tokens[index + 1]?.[0] === Whitespace) spans.push(tokens[++index]);
      list.push(new WhitespaceNode(spans));
    } else if (type === Comment) list.push(new CommentNode(token));
    else list.push(new TokenNode(token));
  }
  while (stack.length) {
    const { node } = stack.pop(),
      opening = node.name ?? node.startToken;
    const end = stop?.[3] ?? tokens.at(-1)[3];
    node.endToken = stop ?? [EOF, "", end, end, undefined];
    if (options?.onParseError) {
      const name = node.name ? "function" : "simple block";
      options.onParseError(
        new ParseError(
          "Unexpected EOF while consuming a " + name + ".",
          opening[2],
          end,
          [name],
        ),
      );
    }
  }
  return groups;
}
function parseListOfComponentValues(tokens, options) {
  return read(tokens, options, false)[0];
}
function parseCommaSeparatedListOfComponentValues(tokens, options) {
  return read(tokens, options, true);
}
function parseComponentValue(tokens, options) {
  if (tokens.length === 1 && tokens[0][0] === EOF)
    return new TokenNode(tokens[0]);
  const list = parseListOfComponentValues(tokens, options);
  if (list.length === 1) return list[0];
  if (list.length > 1 && options?.onParseError)
    options.onParseError(
      new ParseError(
        "Expected EOF after parsing a component value.",
        tokens[0][2],
        tokens.at(-1)[3],
        ["single value"],
      ),
    );
}

// Track the next original sibling across splices. If the node stayed in
// place, a sibling inserted immediately after it is eligible for visiting.
function walkerIndexGenerator(initial) {
  let snapshot = initial.slice();
  return (list, child, index) => {
    let next = index + 1;
    if (list[index] !== child) {
      const anchor = snapshot[index + 1];
      const pos = anchor === undefined ? -1 : list.indexOf(anchor);
      if (pos !== -1) next = pos;
      else if (list.length < snapshot.length) next = index;
    }
    if (list.length !== snapshot.length || list[index] !== child)
      snapshot = list.slice();
    return next < list.length ? next : -1;
  };
}
function visit(parent, callback, state, descend) {
  const frames = [];
  function push(node, initial) {
    const list = node.value;
    if (list.length)
      frames.push({
        node,
        list,
        index: 0,
        initial,
        next: walkerIndexGenerator(list),
      });
  }
  push(parent, state);
  while (frames.length) {
    const frame = frames.at(-1),
      { node, list, index, initial } = frame;
    if (index < 0 || index >= list.length) {
      frames.pop();
      continue;
    }
    const child = list[index],
      entry = {
        node: child,
        parent: node,
        state: initial === undefined ? undefined : { ...initial },
      };
    if (callback(entry, index) === false) {
      if (!descend) return false;
      frames.pop();
      continue;
    }
    frame.index = frame.next(list, child, index);
    if (descend && container(child)) push(child, entry.state);
  }
}
function forEach(values, callback, state) {
  return visit({ value: values }, callback, state, false);
}
function walk(values, callback, state) {
  visit({ value: values }, callback, state, true);
}
function gatherNodeAncestry(root) {
  const parents = new Map();
  root.walk(({ node, parent }) => {
    parents.set(node, parent);
  });
  return parents;
}
function replaceComponentValues(groups, replace) {
  // Replacements already represent final output. Visit only original children.
  for (const group of groups) {
    const stack = [{ list: group, index: 0 }];
    while (stack.length) {
      const frame = stack.at(-1),
        { list, index } = frame;
      if (index >= list.length) {
        stack.pop();
        continue;
      }
      const node = list[index],
        replacement = replace(node);
      if (replacement === undefined || replacement === node) {
        frame.index++;
        if (container(node)) stack.push({ list: node.value, index: 0 });
      } else {
        const items = Array.isArray(replacement) ? replacement : [replacement];
        list.splice(index, 1, ...items);
        frame.index += items.length;
      }
    }
  }
  return groups;
}
module.exports = {
  ComponentValueType,
  FunctionNode,
  SimpleBlockNode,
  WhitespaceNode,
  CommentNode,
  TokenNode,
  ContainerNodeBaseClass,
  parseListOfComponentValues,
  parseComponentValue,
  parseCommaSeparatedListOfComponentValues,
  walk,
  forEach,
  gatherNodeAncestry,
  sourceIndices,
  replaceComponentValues,
  walkerIndexGenerator,
  stringify,
  isSimpleBlockNode,
  isFunctionNode,
  isTokenNode,
  isWhitespaceNode,
  isCommentNode,
  isWhiteSpaceOrCommentNode,
};

"use strict";

function noop() {}
function each(items, visit, finish = noop) {
  let pending,
    settled = false;
  const indexed = visit.length === 3;

  // A callback belongs to one item, even when several complete out of order.
  // An early result settles the batch but doesn't cancel in-flight work.
  function ticket() {
    let called = false;
    return function next(error, keepGoing) {
      if (called) throw new Error("Callback was already called.");
      called = true;
      if (settled) return;
      if (--pending === 0 || error || keepGoing === false) {
        settled = true;
        finish(error || null, undefined);
      }
    };
  }

  if (Array.isArray(items)) {
    const count = items.length;
    if (!count) {
      finish(null, undefined);
      return;
    }
    pending = count;
    for (let i = 0; i < count; i++) {
      if (indexed) visit(items[i], i, ticket());
      else visit(items[i], ticket());
    }
    return;
  }

  if (typeof items?.[Symbol.iterator] === "function") {
    // The iterator itself occupies one slot until exhausted. A synchronous
    // completion must not finish the batch on the first yield.
    pending = 1;
    let i = 0;
    for (const value of items) {
      pending++;
      if (indexed) visit(value, i++, ticket());
      else visit(value, ticket());
    }
    if (--pending === 0 && !settled) finish(null, undefined);
    return;
  }

  const keys = items && typeof items === "object" ? Object.keys(items) : [];
  pending = keys.length;
  if (!pending) {
    finish(null, undefined);
    return;
  }
  for (const key of keys) {
    if (indexed) visit(items[key], key, ticket());
    else visit(items[key], ticket());
  }
}
exports.each = exports.forEach = each;

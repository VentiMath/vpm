"use strict";

function conform(input) {
  if (input === undefined) return [];
  return Array.isArray(input) ? input : [input];
}

async function map(values, visit) {
  const out = [];
  for (let i = 0; i < values.length; i++)
    out.push(await visit(values[i], i, values));
  return out;
}

async function filter(values, keep) {
  const out = [];
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (await keep(value, i, values)) out.push(value);
  }
  return out;
}

async function concurrentFilter(values, keep) {
  // Ionic probes all PATH entries at once. Keep the value seen by each
  // predicate, then compact in input order after the last check settles.
  const selected = [],
    pending = [];
  const count = values.length;
  for (let i = 0; i < count; i++) {
    if (!(i in values)) continue;
    const value = values[i];
    selected.push(value);
    try {
      pending.push(keep(value));
    } catch (error) {
      // A synchronous throw must not orphan earlier rejected checks.
      pending.push(Promise.reject(error));
    }
  }
  const flags = await Promise.all(pending);
  let output = 0;
  for (let i = 0; i < flags.length; i++) {
    if (flags[i]) selected[output++] = selected[i];
  }
  selected.length = output;
  return selected;
}

async function reduce(values, combine, initial) {
  let i = 0;
  if (initial === undefined) {
    if (values.length === 0)
      throw new TypeError("Reduce of empty array with no initial value");
    initial = values[i++];
  }
  while (i < values.length) {
    initial = await combine(initial, values[i], i, values);
    i++;
  }
  return initial;
}

function splice(values, start, count, ...items) {
  return values.toSpliced(
    start,
    count === undefined ? values.length : count,
    ...items,
  );
}
const valid = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
function move(values, from, to) {
  const out = values.slice();
  if (valid(from, out.length) && valid(to, out.length) && from !== to) {
    const value = out[from];
    if (from < to) out.copyWithin(from, from + 1, to + 1);
    else out.copyWithin(to + 1, to, from);
    out[to] = value;
  }
  return out;
}
function replace(values, index, value) {
  const out = values.slice();
  if (valid(index, out.length)) out[index] = value;
  return out;
}
module.exports = {
  conform,
  map,
  filter,
  concurrentFilter,
  reduce,
  splice,
  move,
  replace,
};

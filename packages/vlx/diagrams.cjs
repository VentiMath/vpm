'use strict';
const { VlxError } = require('./source.cjs');

// These are grammars for two small diagram vocabularies. Labels use the
// surrounding parser, with its original depth, node and source budgets.
function parseDiagram(command, { node, group, raw, row, skip, take, at, fail }) {
  const expect = (token) => {
    skip();
    if (!take(token)) fail('Expected ' + token + ' in ' + command);
  };
  const label = () => {
    skip();
    if (!at('{')) fail('Expected a diagram label');
    return group();
  };
  if (command === 'xymatrix') {
    skip();
    const extra = take(/^@C\+(\d{1,2})pc/);
    if (extra && +extra[1] > 12) fail('Diagram spacing too large');
    expect('{');
    const left = row(() => at('\\rtwocell'));
    expect('\\rtwocell');
    expect('<4>');
    expect('^');
    const above = label();
    expect('_');
    const below = label(),
      cell = label();
    expect('&');
    const right = row(() => at('}'));
    expect('}');
    if (left.children?.length === 0 || right.children?.length === 0) fail('Two-cell requires both objects');
    return node({ kind: 'twocell', left, right, above, below, cell, gap: extra ? +extra[1] * 1.2 : 0 });
  }
  const gaps = { C: 1, R: 0.7 };
  skip();
  while (at('@')) {
    const option = take(/^@([CR])=(\d*\.?\d+)em/);
    if (!option || +option[2] < 0.1 || +option[2] > 12) fail('Invalid circuit spacing');
    gaps[option[1]] = +option[2];
    skip();
  }
  expect('{');
  const rows = [];
  const end = () => at('}') || at('&') || at('\\\\');
  function readCell() {
    skip();
    if (end()) return node({ kind: 'empty' });
    let body, link;
    if (take('/')) {
      expect('^');
      body = group();
      expect('\\qw');
      return node({ kind: 'bundle', body });
    }
    const token = take(/^\\([A-Za-z]+)/);
    if (!token) fail('Expected circuit operation');
    const kind = token[1];
    switch (kind) {
      case 'multigate':
      case 'ctrl': {
        const offset = raw().trim();
        if (!/^-?\d{1,2}$/.test(offset) || !+offset || Math.abs(+offset) > 31)
          fail('Invalid circuit row offset');
        link = +offset;
        if (kind === 'multigate') {
          if (link < 1) fail('Invalid gate span');
          body = label();
        }
        break;
      }
      case 'lstick':
      case 'rstick':
      case 'gate':
      case 'ghost':
      case 'pureghost':
        body = label();
        break;
      case 'targ':
      case 'qw':
      case 'meter':
      case 'cdots':
        break;
      default:
        fail('Unsupported circuit operation ' + kind);
    }
    skip();
    const wire = (kind === 'rstick' || kind === 'meter') && !!take('\\qw');
    skip();
    const period = kind === 'rstick' && !!take('.');
    return node({ kind, body, link, wire, period });
  }
  while (true) {
    skip();
    if (take('}')) break;
    const cells = [];
    for (;;) {
      if (cells.length >= 32 || rows.length >= 32) fail('Circuit exceeds 32 rows or columns');
      cells.push(readCell());
      skip();
      if (!take('&')) break;
    }
    rows.push(cells);
    if (!at('}')) expect('\\\\');
  }
  if (!rows.length || rows.every((r) => r.every((c) => c.kind === 'empty'))) fail('Empty circuit');
  const covered = new Set();
  for (const [r, cells] of rows.entries())
    for (const [c, cell] of cells.entries()) {
      if (cell.kind === 'ctrl') {
        const target = rows[r + cell.link]?.[c];
        if (!target || !['ctrl', 'targ', 'gate', 'multigate', 'ghost'].includes(target.kind))
          fail('Missing control target');
      }
      if (cell.kind === 'multigate') {
        for (let j = 1; j <= cell.link; j++) {
          const part = rows[r + j]?.[c];
          // A gate can create a new output with no incoming wire.
          if (!part || !['ghost', 'pureghost', 'empty'].includes(part.kind)) fail('Invalid gate span');
          if (part.body && JSON.stringify(part.body) !== JSON.stringify(cell.body))
            fail('Mismatched gate continuation');
          covered.add(part);
        }
      }
      if ((cell.kind === 'ghost' || cell.kind === 'pureghost') && !covered.has(cell))
        fail('Orphan gate continuation');
    }
  return node({ kind: 'circuit', rows, columnGap: gaps.C, rowGap: gaps.R });
}

function drawDiagram(ast, { child, E, T, n, move, box, glyph }) {
  const path = (d) =>
    E('path', { d, fill: 'none', stroke: 'currentColor', strokeWidth: '.055', strokeLinejoin: 'round' });
  const words = (value) => E('mtext', null, T(value));
  const center = (b) => (b.h - b.d) / 2;
  if (ast.kind === 'twocell') {
    const left = child(ast.left),
      right = child(ast.right),
      a = child(ast.above),
      b = child(ast.below),
      label = child(ast.cell);
    const s = 0.8,
      w = Math.max(2.1 + ast.gap, s * Math.max(a.w, b.w) + 0.65, s * label.w + 1.2);
    const x = left.w + 0.23,
      y = -0.25,
      sep = Math.max(0.65, ((label.h + label.d) * s) / 2 + 0.34);
    const svg = [left.svg, move(right, x + w + 0.23)];
    for (const sign of [-1, 1]) {
      // The two arcs share endpoints. The doubled vertical arrow runs from
      // the upper morphism to the lower one, with its label on the right.
      const cy = y + sign * 2 * sep;
      const angle = Math.atan2(y - cy, w / 2);
      let d = `M ${n(x)} ${y} Q ${n(x + w / 2)} ${n(cy)} ${n(x + w)} ${y}`;
      for (const offset of [-0.47, 0.47]) {
        d += ` M ${n(x + w)} ${y} L ${n(x + w - 0.26 * Math.cos(angle + offset))} ${n(y - 0.26 * Math.sin(angle + offset))}`;
      }
      svg.push(path(d));
    }
    const mid = x + w / 2 - 0.16;
    svg.push(
      path(
        `M ${n(mid - 0.06)} ${y - 0.33} V ${n(y + 0.2)} M ${n(mid + 0.06)} ${y - 0.33} V ${n(y + 0.2)} M ${n(mid - 0.19)} ${y + 0.09} L ${n(mid)} ${y + 0.33} L ${n(mid + 0.19)} ${y + 0.09}`,
      ),
    );
    const up = y - sep - 0.14 - a.d * s,
      down = y + sep + 0.14 + b.h * s;
    svg.push(
      move(a, x + (w - a.w * s) / 2, up, s),
      move(b, x + (w - b.w * s) / 2, down, s),
      move(label, mid + 0.23, y + s * center(label), s),
    );
    const mml = E(
      'mrow',
      null,
      left.mml,
      E(
        'munderover',
        null,
        E('mrow', null, E('mo', null, T('⇓')), label.mml),
        E('munder', null, E('mo', null, T('→')), b.mml),
        E('mover', null, E('mo', null, T('→')), a.mml),
      ),
      right.mml,
    );
    return box(
      x + w + 0.23 + right.w,
      Math.max(left.h, right.h, a.h * s - up),
      Math.max(left.d, right.d, b.d * s + down),
      svg,
      mml,
    );
  }

  const widths = [],
    heights = [];
  const rows = ast.rows.map((cells, r) => {
    heights[r] = 1;
    return cells.map((cell, c) => {
      const { kind } = cell;
      const caption = cell.body && kind !== 'ghost' && kind !== 'pureghost' ? child(cell.body) : null;
      const label = kind === 'cdots' ? glyph('⋯') : caption;
      const framed = kind === 'gate' || kind === 'multigate';
      const period = cell.period ? glyph('.') : null;
      const w = framed
        ? label.w + 0.5
        : kind === 'meter'
          ? 1.28
          : kind === 'bundle'
            ? Math.max(0.6, label.w * 0.75 + 0.3)
            : kind === 'targ'
              ? 0.72
              : (label?.w || 0) + (period?.w || 0);
      const h =
        kind === 'bundle'
          ? 1.1 + 0.75 * (label.h + label.d) * 2
          : kind === 'meter'
            ? 1.04
            : (label ? label.h + label.d : 0) + (framed ? 0.4 : 0);
      heights[r] = Math.max(heights[r], h);
      widths[c] = Math.max(widths[c] || 0, w);
      return { ...cell, label, period, w, h, framed };
    });
  });
  // Ports are at the box edges. An explicitly empty continuation of a
  // multi-wire gate must still supply the correct output port.
  for (const [r, cells] of rows.entries())
    for (const [c, item] of cells.entries()) {
      if (item.kind === 'multigate') {
        // Both ends need space for the frame even when the final wire is empty.
        heights[r + item.link] = Math.max(heights[r + item.link], item.h);
        for (let j = 1; j <= item.link; j++) rows[r + j][c].w = item.w;
      }
    }
  function centers(sizes, gap) {
    let next = 0.08;
    const coords = sizes.map((size) => {
      const x = next + size / 2;
      next += size + gap;
      return x;
    });
    return { coords, length: next - gap + 0.08 };
  }
  const { coords: xs, length: width } = centers(widths, ast.columnGap);
  const { coords: ys, length: height } = centers(heights, ast.rowGap);
  if (width > 4096 || height > 4096) throw new VlxError('LIMIT', 'Circuit is too large');
  const top = -height / 2 - 0.25,
    lines = [],
    marks = [],
    spoken = [];
  const frame = (x, y, w, h) =>
    E('rect', {
      x: n(x - w / 2),
      y: n(y - h / 2),
      width: n(w),
      height: n(h),
      stroke: 'currentColor',
      strokeWidth: '.055',
      fill: 'none',
    });
  function port(item) {
    return item.framed || ['meter', 'ghost', 'pureghost', 'empty', 'lstick', 'rstick'].includes(item.kind)
      ? item.w / 2
      : 0;
  }
  for (const [r, cells] of rows.entries()) {
    const y = ys[r] + top,
      description = [];
    for (const [c, item] of cells.entries()) {
      const { kind, label, w, h, link } = item,
        x = xs[c],
        prev = cells[c - 1];
      let name = null,
        cy = y;
      if (
        prev &&
        (item.wire || ['qw', 'bundle', 'targ', 'ctrl', 'gate', 'multigate', 'ghost', 'meter'].includes(kind))
      ) {
        const inset = Math.min(0.1, ast.columnGap / 4);
        const left = xs[c - 1] + port(prev) + (prev.kind === 'lstick' ? inset : 0);
        const right = x - port(item) - (kind === 'rstick' ? inset : 0);
        lines.push(path(`M ${n(left)} ${n(y)} H ${n(right)}`));
      }
      switch (kind) {
        case 'lstick':
          name = 'Input ';
          break;
        case 'rstick':
          name = 'Output ';
          break;
        case 'ctrl': {
          name = 'Control to wire ' + (r + link + 1);
          const target = rows[r + link][c],
            dir = Math.sign(link);
          const end = ys[r + link] + top - dir * (target.framed ? target.h / 2 : 0);
          lines.push(path(`M ${n(x)} ${n(y)} V ${n(end)}`));
          marks.push(E('ellipse', { cx: n(x), cy: n(y), rx: 0.125, ry: 0.125, fill: 'currentColor' }));
          break;
        }
        case 'targ':
          name = 'Target';
          marks.push(
            E('ellipse', {
              cx: n(x),
              cy: n(y),
              rx: 0.34,
              ry: 0.34,
              stroke: 'currentColor',
              strokeWidth: '.055',
              fill: 'none',
            }),
          );
          marks.push(
            path(`M ${n(x - 0.34)} ${n(y)} H ${n(x + 0.34)} M ${n(x)} ${n(y - 0.34)} V ${n(y + 0.34)}`),
          );
          break;
        case 'gate':
        case 'multigate': {
          const bottom = link ? ys[r + link] + top : y;
          cy = (y + bottom) / 2;
          const pad = link ? Math.max(1, h) : h;
          marks.push(frame(x, cy, w, bottom - y + pad));
          name = link ? 'Gate on wires ' + (r + 1) + ' to ' + (r + link + 1) + ' ' : 'Gate ';
          break;
        }
        case 'meter':
          name = 'Measure';
          marks.push(frame(x, y, w, h));
          marks.push(
            path(
              `M ${n(x - 0.46)} ${n(y + 0.2)} Q ${n(x)} ${n(y - 0.65)} ${n(x + 0.46)} ${n(y + 0.2)} M ${n(x)} ${n(y + 0.2)} L ${n(x + 0.33)} ${n(y - 0.36)}`,
            ),
          );
          break;
        case 'bundle':
          name = 'Bundle of ';
          marks.push(path(`M ${n(x - 0.17)} ${n(y + 0.26)} L ${n(x + 0.17)} ${n(y - 0.26)}`));
          marks.push(move(label, x - (0.75 * label.w) / 2, y - 0.35 - 0.75 * label.d, 0.75));
          break;
        case 'cdots':
          name = '⋯';
          break;
        case 'qw':
          name = 'Wire';
          break;
        case 'ghost':
          name = 'Gate input';
          break;
      }
      if (label && kind !== 'bundle') {
        const base = cy + center(label);
        const start =
          kind === 'rstick' && !item.wire && prev
            ? xs[c - 1] + port(prev) + Math.min(0.13, ast.columnGap)
            : x - (item.framed ? label.w : w) / 2;
        marks.push(move(label, start, base));
        if (item.period) marks.push(move(item.period, start + label.w, base));
      }
      const text = label?.mml;
      description.push(E('mtd', null, name ? E('mrow', null, words(name), text) : E('mrow')));
    }
    spoken.push(E('mtr', null, description));
  }
  return box(width, -top, height + top, [lines, marks], E('mtable', null, spoken));
}
module.exports = { parseDiagram, drawDiagram };

"use strict";

// Geometry is in viewport pixels until the final conversion to the
// absolutely positioned marker's own containing block.
function geometry(view, pos, width) {
  const here = view.state.doc.resolve(pos);
  const scale = boxScale(view.dom);
  if (!here.parent.inlineContent) {
    const before =
      here.nodeBefore &&
      view.nodeDOM(pos - here.nodeBefore.nodeSize)?.getBoundingClientRect?.();
    const after =
      here.nodeAfter && view.nodeDOM(pos)?.getBoundingClientRect?.();
    const box = before || after;
    if (box) {
      const center =
        before && after
          ? (before.bottom + after.top) / 2
          : before
            ? before.bottom
            : after.top;
      const height = width * scale.y;
      return {
        kind: "block",
        x: box.left,
        y: center - height / 2,
        w: box.right - box.left,
        h: height,
      };
    }
  }
  const edge = view.coordsAtPos(pos);
  const w = width * scale.x;
  return {
    kind: "inline",
    x: edge.left - w / 2,
    y: edge.top,
    w,
    h: edge.bottom - edge.top,
  };
}
function boxScale(element) {
  const rect = element.getBoundingClientRect();
  return {
    x: (element.offsetWidth && rect.width / element.offsetWidth) || 1,
    y: (element.offsetHeight && rect.height / element.offsetHeight) || 1,
  };
}
function place(line, rect) {
  const doc = line.ownerDocument;
  const parent = line.offsetParent;
  let x = rect.x,
    y = rect.y,
    sx = 1,
    sy = 1;
  if (
    !parent ||
    (parent === doc.body &&
      doc.defaultView.getComputedStyle(parent).position === "static")
  ) {
    x += doc.defaultView.scrollX;
    y += doc.defaultView.scrollY;
  } else {
    const box = parent.getBoundingClientRect();
    sx = (parent.offsetWidth && box.width / parent.offsetWidth) || 1;
    sy = (parent.offsetHeight && box.height / parent.offsetHeight) || 1;
    x = x - box.left + (parent.scrollLeft - parent.clientLeft) * sx;
    y = y - box.top + (parent.scrollTop - parent.clientTop) * sy;
  }
  Object.assign(line.style, {
    left: x / sx + "px",
    top: y / sy + "px",
    width: rect.w / sx + "px",
    height: rect.h / sy + "px",
  });
}
function attach(view, { width = 1, color = "black", class: extra }, dropPoint) {
  const dom = view.dom,
    doc = dom.ownerDocument;
  let line, position, timer;
  function clear() {
    clearTimeout(timer);
    line?.remove();
    line = null;
    position = null;
  }
  function paint(pos) {
    const rect = geometry(view, pos, width);
    if (!line) {
      line = doc.createElement("div");
      line.setAttribute("aria-hidden", "true");
      line.style.cssText = "position:absolute;pointer-events:none;z-index:50";
      if (color !== false) line.style.backgroundColor = color;
      dom.parentNode.appendChild(line);
    }
    line.className =
      (extra ? extra + " " : "") + "prosemirror-dropcursor-" + rect.kind;
    place(line, rect);
    position = pos;
  }
  function expire(ms) {
    clearTimeout(timer);
    timer = setTimeout(clear, ms);
  }
  function over(event) {
    if (!view.editable) return clear();
    const hit = view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (!hit) return clear();
    const doc = view.state.doc;
    const rule =
      hit.inside < 0
        ? false
        : doc.nodeAt(hit.inside)?.type.spec.disableDropCursor;
    if (typeof rule === "function" ? rule(view, hit, event) : rule)
      return clear();
    const slice = view.dragging?.slice;
    const target = slice
      ? (dropPoint(doc, hit.pos, slice) ?? hit.pos)
      : hit.pos;
    if (target !== position) paint(target);
    expire(5000);
  }
  const end = () => {
    if (line) expire(20);
  };
  const events = {
    dragover: over,
    dragend: end,
    drop: end,
    dragleave(event) {
      if (!event.relatedTarget?.nodeType || !dom.contains(event.relatedTarget))
        clear();
    },
  };
  for (const name in events) dom.addEventListener(name, events[name]);
  return {
    update(next, previous) {
      if (!line) return;
      if (!next.editable || position > next.state.doc.content.size)
        return clear();
      if (previous.doc !== next.state.doc) paint(position);
    },
    destroy() {
      clear();
      for (const name in events) dom.removeEventListener(name, events[name]);
    },
  };
}
module.exports = (Plugin, dropPoint) => {
  return function dropCursor(options = {}) {
    return new Plugin({ view: (view) => attach(view, options, dropPoint) });
  };
};

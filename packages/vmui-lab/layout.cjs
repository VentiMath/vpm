"use strict";

// Ties stay with the first column, independent of writing direction. The
// empty space below the tallest card accounts for the grid's negative margins.
function layout(sizes, columns, sequential) {
  const count = Math.min(sizes.length, columns);
  const totals = new Array(count).fill(0);
  const orders = [];
  let height = 0;
  for (let i = 0; i < sizes.length; i++) {
    let target = 0;
    if (sequential) target = i % count;
    else
      for (let c = 1; c < count; c++)
        if (totals[c] < totals[target]) target = c;
    totals[target] += sizes[i];
    height = Math.max(height, totals[target]);
    orders.push(target + 1);
  }
  return { height, orders };
}

function observe(root, sequential, commit) {
  const win = root.ownerDocument.defaultView;
  if (!win) return;
  const original = new Map();
  let frame,
    stopped = false;
  function schedule() {
    if (stopped || frame != null) return;
    frame = win.requestAnimationFrame(measure);
  }
  const resize = win.ResizeObserver && new win.ResizeObserver(schedule);
  const changes = win.MutationObserver && new win.MutationObserver(schedule);
  function measure() {
    frame = undefined;
    if (stopped || !root.clientWidth) return;
    const css = win.getComputedStyle(root);
    const columns = Math.max(
      1,
      parseInt(css.getPropertyValue("--vmui-columns"), 10) || 1,
    );
    const cards = [],
      sizes = [],
      attached = new Set();
    let gap = 0;
    for (const el of root.children) {
      if (
        el.tagName === "STYLE" ||
        el.getAttribute("data-class") === "line-break"
      )
        continue;
      attached.add(el);
      if (!original.has(el)) {
        original.set(el, el.style.order);
        resize?.observe(el);
      }
      const style = win.getComputedStyle(el);
      if (style.display === "none") continue;
      // Measure layout boxes, not the painted coordinates of an animated note.
      const margin =
        (parseFloat(style.marginTop) || 0) +
        (parseFloat(style.marginBottom) || 0);
      const height =
        style.boxSizing === "border-box"
          ? parseFloat(style.height)
          : el.offsetHeight;
      cards.push(el);
      sizes.push((height || 0) + margin);
      gap = margin;
    }
    for (const [node, order] of original) {
      if (attached.has(node)) continue;
      resize?.unobserve(node);
      node.style.order = order;
      original.delete(node);
    }
    const { orders, height } = layout(sizes, columns, sequential);
    for (let i = 0; i < cards.length; i++) {
      const next = String(orders[i]);
      if (cards[i].style.order !== next) cards[i].style.order = next;
    }
    commit(
      cards.length ? Math.ceil(height) + gap : 0,
      Math.max(0, Math.min(columns, cards.length) - 1),
    );
  }
  resize?.observe(root);
  changes?.observe(root, { childList: true });
  win.addEventListener("resize", schedule);
  root.addEventListener("load", schedule, true);
  measure();
  return () => {
    stopped = true;
    if (frame != null) win.cancelAnimationFrame(frame);
    win.removeEventListener("resize", schedule);
    root.removeEventListener("load", schedule, true);
    changes?.disconnect();
    resize?.disconnect();
    for (const [el, order] of original) el.style.order = order;
  };
}
module.exports = { layout, observe };

import Ps from "perfect-scrollbar";
import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
window.scrollbarVariant = __VARIANT__;
function assert(ok, message) {
  if (!ok) throw Error(message);
}

// The position changes immediately. The browser delivers scroll events
// during rendering, which can take longer than an arbitrary timer.
function scrollAfter(el, move) {
  return new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      el.removeEventListener("scroll", done);
      reject(Error(`No scroll event at (${el.scrollLeft}, ${el.scrollTop})`));
    }, 4000);
    el.addEventListener("scroll", done, { once: true });
    move();
  });
}

async function expectRefresh(check, message) {
  const start = performance.now();
  while (!check()) {
    assert(performance.now() - start < 4000, message);
    await new Promise(requestAnimationFrame);
  }
}

function box(opts = {}, doc = document) {
  const el = doc.createElement("div");
  el.style.cssText = "position:relative;width:300px;height:200px;";
  const content = doc.createElement("div");
  content.style.cssText = "width:600px;height:800px;";
  content.textContent = "VentiMath content";
  el.append(content);
  doc.body.append(el);
  const p = new Ps(el, opts);
  return {
    el,
    content,
    p,
    close() {
      p.destroy();
      el.remove();
    },
  };
}
function snapshot(f) {
  const p = f.p;
  return {
    width: p.containerWidth,
    height: p.containerHeight,
    contentWidth: p.contentWidth,
    contentHeight: p.contentHeight,
    x: p.scrollbarXActive,
    y: p.scrollbarYActive,
    left: f.el.scrollLeft,
    top: f.el.scrollTop,
    reach: p.reach,
    thumbX: Math.round(p.scrollbarX.getBoundingClientRect().width),
    thumbY: Math.round(p.scrollbarY.getBoundingClientRect().height),
  };
}
window.runScrollbars = async () => {
  const rows = [];
  let f = box();
  rows.push(snapshot(f));
  await scrollAfter(f.el, () => f.el.scrollTo(60, 100));
  rows.push(snapshot(f));
  let ev = new WheelEvent("wheel", {
    deltaY: 50,
    cancelable: true,
    bubbles: true,
  });
  await scrollAfter(f.el, () => f.el.dispatchEvent(ev));
  rows.push([f.el.scrollTop, ev.defaultPrevented]);
  assert(f.el.scrollTop === 150, "wheel scroll");

  await scrollAfter(f.el, () => f.el.scrollTo(60, 600));
  ev = new WheelEvent("wheel", { deltaY: 50, cancelable: true, bubbles: true });
  f.el.dispatchEvent(ev);
  rows.push(ev.defaultPrevented);
  assert(!ev.defaultPrevented, "boundary propagation");
  const input = document.createElement("input");
  f.content.append(input);
  input.focus({ preventScroll: true });
  input.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Home",
      keyCode: 36,
      bubbles: true,
      cancelable: true,
    }),
  );
  assert(f.el.scrollTop === 600, "input keys preserved");
  f.close();
  for (const opts of [
    { suppressScrollX: true },
    { suppressScrollY: true },
    { minScrollbarLength: 80 },
    { maxScrollbarLength: 25 },
    { scrollXMarginOffset: 400, scrollYMarginOffset: 700 },
  ]) {
    f = box(opts);
    rows.push(snapshot(f));
    f.close();
  }
  f = box({ wheelPropagation: false });
  f.el.scrollTop = 600;
  f.p.update();
  ev = new WheelEvent("wheel", { deltaY: 10, cancelable: true });
  f.el.dispatchEvent(ev);
  assert(ev.defaultPrevented, "propagation disabled");
  f.close();
  rows.push("contained");
  f = box();
  await scrollAfter(f.el, () => f.el.scrollTo(0, 100));
  f.p.update();
  const rect = f.p.scrollbarYRail.getBoundingClientRect();
  await scrollAfter(f.el, () =>
    f.p.scrollbarYRail.dispatchEvent(
      new MouseEvent("mousedown", {
        clientX: rect.x + 4,
        clientY: rect.bottom - 5,
        bubbles: true,
        cancelable: true,
        button: 0,
      }),
    ),
  );
  rows.push(f.el.scrollTop);
  assert(f.el.scrollTop === 300, "rail page");
  f.close();
  // Public lifecycle pattern used by FuseScrollbars, including StrictMode cleanup.
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  let instances = [];
  function Caller() {
    const ref = React.useRef(null);
    React.useEffect(() => {
      const p = new Ps(ref.current, {
        wheelPropagation: true,
        suppressScrollX: true,
      });
      instances.push(p);
      return () => p.destroy();
    }, []);
    return React.createElement(
      "div",
      { ref, style: { position: "relative", width: 300, height: 200 } },
      React.createElement(
        "div",
        { style: { height: 800, width: 400 } },
        "Caller",
      ),
    );
  }
  flushSync(() =>
    root.render(
      React.createElement(React.StrictMode, null, React.createElement(Caller)),
    ),
  );
  assert(
    host.querySelectorAll(".ps__rail-y").length === 1,
    "strict mode one rail",
  );
  flushSync(() => root.unmount());
  assert(
    instances.every((p) => !p.isAlive),
    "caller teardown",
  );
  host.remove();
  rows.push("caller cleanup");
  return rows;
};
let drag;
window.prepareDrag = () => {
  drag = box();
  const r = drag.p.scrollbarY.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
window.finishDrag = () => {
  const top = drag.el.scrollTop;
  assert(top > 0, "thumb drag moved content");
  drag.close();
  return top;
};
window.checkOwnership = async () => {
  const reentrant = box();
  let changes = 0;
  reentrant.el.addEventListener("ps-scroll-y", () => {
    changes++;
    assert(changes < 4, "scroll callbacks must not recurse");
    reentrant.p.update();
  });
  await scrollAfter(reentrant.el, () => reentrant.el.scrollTo(0, 200));
  await new Promise(requestAnimationFrame);
  assert(
    changes === 1 && reentrant.p.lastScrollTop === 200,
    "reentrant update preserves one movement",
  );
  reentrant.close();
  const direction = box();
  const oldDirection = document.documentElement.getAttribute("dir");
  document.documentElement.dir = "rtl";
  await expectRefresh(() => direction.p.isRtl, "ancestor direction refresh");
  direction.close();
  if (oldDirection === null) document.documentElement.removeAttribute("dir");
  else document.documentElement.setAttribute("dir", oldDirection);

  let f = box();
  f.content.style.height = "1200px";
  await expectRefresh(
    () => f.p.contentHeight === 1200,
    "automatic content resize",
  );
  for (const [left, top] of [
    [0, 200],
    [300, 1000],
    [71, 345],
    [0, 0],
  ]) {
    await scrollAfter(f.el, () => f.el.scrollTo(left, top));
    assert(
      f.el.scrollTop === top && f.el.scrollLeft === left,
      "native position",
    );
    const bounds = f.el.getBoundingClientRect();
    for (const [axis, edge, value] of [
      ["Y", "top", top],
      ["X", "left", left],
    ]) {
      const rail = f.p["scrollbar" + axis + "Rail"].getBoundingClientRect();
      const drift = rail[edge] - bounds[edge];
      assert(
        Math.abs(drift) < 1,
        `${axis} rail drifted ${drift}px after scroll to (${left}, ${top})`,
      );
      const thumb = f.p["scrollbar" + axis];
      assert(
        thumb.getAttribute("role") === "scrollbar" &&
          thumb.getAttribute("aria-valuenow") === String(value),
        `${axis} scrollbar accessibility at ${value}`,
      );
    }
  }
  f.close();
  f = box();
  f.el.style.direction = "rtl";
  f.p.update();
  await scrollAfter(f.el, () => f.el.scrollTo(-150, 0));
  assert(f.p.isRtl && f.el.scrollLeft === -150, "RTL native position");
  const tr = f.p.scrollbarX.getBoundingClientRect(),
    er = f.el.getBoundingClientRect();
  assert(
    tr.left >= er.left - 1 && tr.right <= er.right + 1,
    "RTL thumb bounds",
  );
  f.close();
  const iframe = document.createElement("iframe");
  document.body.append(iframe);
  const doc = iframe.contentDocument;
  const link = doc.createElement("link");
  link.rel = "stylesheet";
  link.href = "/vpm/scrollbar.css";
  doc.head.append(link);
  await new Promise((r) => (link.onload = r));
  f = box({}, doc);
  let count = 0;
  f.el.addEventListener("ps-scroll-y", () => count++);
  await scrollAfter(f.el, () =>
    f.el.dispatchEvent(
      new iframe.contentWindow.WheelEvent("wheel", {
        deltaY: 30,
        cancelable: true,
      }),
    ),
  );
  assert(f.el.scrollTop === 30 && count === 1, "owner realm scroll");
  f.close();
  iframe.remove();
  f = box();
  const el = f.el;
  f.p.destroy();
  el.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, cancelable: true }));
  assert(el.scrollTop === 0, "destroy removes handlers");
  f.close();
  return true;
};

let keyboard;
window.prepareKeyboard = () => {
  keyboard = box();
  keyboard.p.scrollbarY.focus({ preventScroll: true });
};
window.finishKeyboard = () => {
  const top = keyboard.el.scrollTop;
  keyboard.close();
  return top;
};

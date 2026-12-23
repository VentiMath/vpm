"use strict";
// Events belong to the target's window. The three bits are bubbles,
// cancelable and composed, respectively.
const table = new Map();
function family(type, flags, names) {
  for (const name of names.split(" ")) table.set(name, [type, flags]);
}
family(
  "MouseEvent",
  7,
  "click dblClick contextMenu mouseDown mouseUp mouseMove mouseOver mouseOut",
);
family("MouseEvent", 0, "mouseEnter mouseLeave");
family(
  "PointerEvent",
  7,
  "pointerDown pointerUp pointerMove pointerOver pointerOut",
);
family("PointerEvent", 0, "pointerEnter pointerLeave");
family("PointerEvent", 5, "pointerCancel gotPointerCapture lostPointerCapture");
family("FocusEvent", 1, "focus blur");
family("FocusEvent", 5, "focusIn focusOut");
family("Event", 4, "change");
family("Event", 6, "submit reset");
family("Event", 2, "invalid");
family("InputEvent", 5, "input");
family("KeyboardEvent", 7, "keyDown keyUp keyPress");
family(
  "CompositionEvent",
  7,
  "compositionStart compositionEnd compositionUpdate",
);
family("TouchEvent", 7, "touchStart touchEnd touchMove");
family("TouchEvent", 5, "touchCancel");
family("ClipboardEvent", 7, "cut copy paste");
family("DragEvent", 7, "drag dragStart dragEnter dragOver dragExit drop");
family("DragEvent", 5, "dragEnd dragLeave");
family("WheelEvent", 7, "wheel");
family("Event", 0, "scroll resize load error abort");
family(
  "Event",
  4,
  "animationStart animationEnd animationIteration transitionEnd",
);
family("Event", 7, "select");
function assignTarget(node, props) {
  for (const [key, value] of Object.entries(props)) {
    if (key === "files") {
      Object.defineProperty(node, key, {
        value,
        configurable: true,
        enumerable: true,
        writable: true,
      });
    } else if (key === "value") {
      // React tracks edits through an own setter. Use the actual control
      // setter so its change detector sees the edit when we dispatch.
      let proto = Object.getPrototypeOf(node),
        setter;
      while (proto && !setter) {
        setter = Object.getOwnPropertyDescriptor(proto, key)?.set;
        proto = Object.getPrototypeOf(proto);
      }
      if (setter) setter.call(node, value);
      else if (Object.getOwnPropertyDescriptor(node, key)?.set)
        node.value = value;
      else throw new Error("The target has no value setter");
    } else node[key] = value;
  }
}
function createEvent(type, node, init = {}, options = {}) {
  if (!node) throw new TypeError("An event needs a target");
  const win =
    node.ownerDocument?.defaultView ||
    node.defaultView ||
    node.window ||
    globalThis.window;
  const { target, ...extra } = init;
  if (target) assignTarget(node, target);
  const Ctor = win[options.EventType] || win.Event;
  const event = new Ctor(type, { ...options.defaultInit, ...extra });
  for (const prop of ["dataTransfer", "clipboardData"])
    if (extra[prop] && event[prop] !== extra[prop])
      Object.defineProperty(event, prop, {
        value: extra[prop],
        configurable: true,
      });
  return event;
}
function events(config) {
  function fireEvent(node, event) {
    if (!node || !event) throw new TypeError("Expected a target and an event");
    return config.eventWrapper(() => node.dispatchEvent(event));
  }
  for (const [method, [EventType, flags]] of table) {
    const defaultInit = {
      bubbles: !!(flags & 4),
      cancelable: !!(flags & 2),
      composed: !!(flags & 1),
    };
    if (method === "click") defaultInit.button = 0;
    createEvent[method] = (node, init) =>
      createEvent(method.toLowerCase(), node, init, { EventType, defaultInit });
    fireEvent[method] = (node, init) =>
      fireEvent(node, createEvent[method](node, init));
  }
  createEvent.doubleClick = createEvent.dblClick;
  fireEvent.doubleClick = fireEvent.dblClick;
  return { fireEvent, createEvent };
}
module.exports = events;

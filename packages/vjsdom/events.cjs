"use strict";
// Event paths are fixed before the first listener. Each phase takes a fresh
// snapshot so listeners added during capture can participate in bubbling.
module.exports = function events(report) {
  const running = new WeakSet();
  const keys =
    "detail view data inputType dataTransfer clipboardData key code keyCode charCode location repeat isComposing altKey ctrlKey metaKey shiftKey which button buttons clientX clientY screenX screenY pageX pageY movementX movementY relatedTarget pointerId pointerType isPrimary pressure width height deltaX deltaY deltaZ deltaMode touches targetTouches changedTouches key oldValue newValue url storageArea state origin source ports propertyName elapsedTime animationName submitter persisted error message reason loaded total lengthComputable".split(
      " ",
    );
  class Event {
    constructor(type, init = {}) {
      this.type = String(type);
      this.bubbles = !!init.bubbles;
      this.cancelable = !!init.cancelable;
      this.composed = !!init.composed;
      this.timeStamp = Date.now();
      this.isTrusted = false;
      this.defaultPrevented = false;
      this.target = this.currentTarget = null;
      this.eventPhase = 0;
      for (const key of keys) if (key in init) this[key] = init[key];
    }
    initEvent(type, bubbles, cancelable) {
      if (!running.has(this))
        Object.assign(this, new Event(type, { bubbles, cancelable }));
    }
    stopPropagation() {
      this._stop = true;
    }
    stopImmediatePropagation() {
      this._stop = this._immediate = true;
    }
    preventDefault() {
      if (this.cancelable && !this._passive) this.defaultPrevented = true;
    }
    get returnValue() {
      return !this.defaultPrevented;
    }
    set returnValue(v) {
      if (!v) this.preventDefault();
    }
    get srcElement() {
      return this.target;
    }
    get cancelBubble() {
      return !!this._stop;
    }
    set cancelBubble(v) {
      if (v) this.stopPropagation();
    }
    composedPath() {
      return this._path?.slice() || [];
    }
  }
  for (const o of [Event, Event.prototype])
    Object.assign(o, {
      NONE: 0,
      CAPTURING_PHASE: 1,
      AT_TARGET: 2,
      BUBBLING_PHASE: 3,
    });
  class CustomEvent extends Event {
    constructor(type, o) {
      super(type, o);
      this.detail = o?.detail ?? null;
    }
    initCustomEvent(type, b, c, detail) {
      this.initEvent(type, b, c);
      this.detail = detail;
    }
  }
  class UIEvent extends Event {
    constructor(type, o) {
      super(type, o);
      this.detail ??= 0;
      this.view ??= null;
    }
    getModifierState(key) {
      return !!this[
        { Control: "ctrl", Alt: "alt", Meta: "meta", Shift: "shift" }[key] +
          "Key"
      ];
    }
  }
  class MouseEvent extends UIEvent {
    constructor(t, o) {
      super(t, o);
      for (const k of [
        "screenX",
        "screenY",
        "clientX",
        "clientY",
        "button",
        "buttons",
        "movementX",
        "movementY",
      ])
        this[k] ??= 0;
      this.x = this.clientX;
      this.y = this.clientY;
      this.pageX ??= this.x;
      this.pageY ??= this.y;
      this.relatedTarget ??= null;
    }
    initMouseEvent(
      t,
      b,
      c,
      view,
      detail,
      screenX,
      screenY,
      clientX,
      clientY,
      ctrlKey,
      altKey,
      shiftKey,
      metaKey,
      button,
      relatedTarget,
    ) {
      Object.assign(
        this,
        new MouseEvent(t, {
          bubbles: b,
          cancelable: c,
          view,
          detail,
          screenX,
          screenY,
          clientX,
          clientY,
          ctrlKey,
          altKey,
          shiftKey,
          metaKey,
          button,
          relatedTarget,
        }),
      );
    }
  }
  class KeyboardEvent extends UIEvent {
    constructor(t, o) {
      super(t, o);
      this.key ??= "";
      this.code ??= "";
      this.keyCode ??= 0;
      this.charCode ??= 0;
      this.which ??= 0;
      this.repeat ??= false;
    }
  }
  for (const key of ["altKey", "metaKey", "ctrlKey", "shiftKey"])
    UIEvent.prototype[key] = false;
  class EventTarget {
    addEventListener(type, callback, options) {
      if (callback == null) return;
      const capture =
        typeof options === "boolean" ? options : !!options?.capture;
      const signal = options?.signal;
      if (signal?.aborted) return;
      const map = (this._listeners ??= new Map());
      let list = map.get(type);
      if (!list) map.set(type, (list = []));
      if (list.some((x) => x.callback === callback && x.capture === capture))
        return;
      const entry = {
        callback,
        capture,
        once: !!options?.once,
        passive: !!options?.passive,
        signal,
      };
      list.push(entry);
      if (signal) {
        entry.abort = () => this.removeEventListener(type, callback, capture);
        signal.addEventListener("abort", entry.abort, { once: true });
      }
    }
    removeEventListener(type, callback, options) {
      const list = this._listeners?.get(type);
      if (!list) return;
      const capture =
        typeof options === "boolean" ? options : !!options?.capture;
      const i = list.findIndex(
        (x) => x.callback === callback && x.capture === capture,
      );
      if (i < 0) return;
      const [entry] = list.splice(i, 1);
      entry.removed = true;
      if (entry.signal) entry.signal.removeEventListener("abort", entry.abort);
      if (!list.length) this._listeners.delete(type);
    }
    dispatchEvent(event) {
      if (!event?.type || running.has(event))
        throw new DOMException("Cannot dispatch event", "InvalidStateError");
      const path = [this],
        retarget = new Map();
      let visibleTarget = this;
      for (let item = this; ;) {
        item =
          item.parentNode ||
          (event.composed && item.host ? item.host : null) ||
          (item.nodeType === 9 && event.type !== "load"
            ? item.defaultView
            : null);
        if (!item) break;
        if (path.at(-1).host === item) visibleTarget = item;
        path.push(item);
        if (visibleTarget !== this) retarget.set(item, visibleTarget);
      }
      if (!(event instanceof Event)) {
        for (const key of [
          "target",
          "currentTarget",
          "eventPhase",
          "defaultPrevented",
          "stopPropagation",
          "stopImmediatePropagation",
          "preventDefault",
          "composedPath",
        ])
          Object.defineProperty(event, key, {
            configurable: true,
            writable: true,
            value:
              key === "defaultPrevented"
                ? !!event.defaultPrevented
                : Event.prototype[key],
          });
      }
      running.add(event);
      event._path = path;
      event._immediate = event._stop = false;
      event.target = this;
      const win = path.at(-1),
        prior = win.event;
      if (win.window === win) win.event = event;
      // A click on the text or SVG inside a label activates the label. A click on
      // its own input must stop there instead of activating the label recursively.
      const activation =
        event.type === "click" && event instanceof MouseEvent
          ? path.find(
              (n) =>
                n._activate || (n.localName === "a" && n.hasAttribute("href")),
            )
          : null;
      const undo = activation?._toggle?.();
      function fire(item, capture, phase) {
        event.eventPhase = phase;
        event.currentTarget = item;
        event.target = retarget.get(item) ?? path[0];
        const list = item._listeners?.get(event.type);
        if (list)
          for (const entry of list.slice()) {
            if (entry.removed || entry.capture !== capture) continue;
            const cb = entry.callback;
            if (entry.once) item.removeEventListener(event.type, cb, capture);
            event._passive = entry.passive;
            try {
              if (typeof cb === "function") cb.call(item, event);
              else cb.handleEvent(event);
            } catch (e) {
              report(e);
            }
            event._passive = false;
            if (event._immediate) break;
          }
        if (!capture && !event._immediate) {
          const listener = item["on" + event.type];
          if (typeof listener === "function")
            try {
              if (listener.call(item, event) === false) event.preventDefault();
            } catch (e) {
              report(e);
            }
        }
      }
      try {
        for (let i = path.length - 1; i > 0 && !event._stop; i--)
          fire(path[i], true, 1);
        if (!event._stop) {
          fire(this, true, 2);
          if (!event._immediate) fire(this, false, 2);
        }
        if (event.bubbles)
          for (let i = 1; i < path.length && !event._stop; i++)
            fire(path[i], false, 3);
      } finally {
        event.target = visibleTarget;
        event.eventPhase = 0;
        event.currentTarget = event._path = null;
        event._stop = event._immediate = false;
        running.delete(event);
        if (win.window === win) win.event = prior;
      }
      if (event.type === "click") {
        if (event.defaultPrevented) undo?.();
        else activation?._activate?.(event, undo);
      }
      return !event.defaultPrevented;
    }
  }
  // Expose handler slots for feature detection before any listener is registered.
  for (const name of "input beforeinput change click focus blur keydown keyup submit reset load error scroll wheel pointerdown pointerup pointermove mousedown mouseup touchstart touchmove touchend".split(
    " ",
  ))
    EventTarget.prototype["on" + name] = null;
  const types = {
    Event,
    EventTarget,
    CustomEvent,
    UIEvent,
    MouseEvent,
    KeyboardEvent,
  };
  for (const name of "InputEvent FocusEvent CompositionEvent TouchEvent PointerEvent WheelEvent DragEvent HashChangeEvent MessageEvent PopStateEvent StorageEvent SubmitEvent ProgressEvent ErrorEvent CloseEvent TransitionEvent AnimationEvent PageTransitionEvent".split(
    " ",
  )) {
    const base = /Pointer|Wheel|Drag/.test(name)
      ? MouseEvent
      : /Input|Focus|Touch|Composition/.test(name)
        ? UIEvent
        : Event;
    types[name] = class extends base {};
    Object.defineProperty(types[name], "name", { value: name });
  }
  return types;
};

import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
const root = createRoot(document.getElementById("root"));
const refs = Object.values(icons).map(() => React.createRef());
let calls = 0;
window.update = (size) => {
  flushSync(() =>
    root.render(
      Object.entries(icons).map(([name, Icon], i) => {
        const mark = ["Heart", "Star", "Circle"].includes(name);
        return (
          <button key={name} aria-label={name} onClick={() => calls++}>
            <Icon
              ref={refs[i]}
              size={size}
              color={mark ? "#cf6742" : "currentColor"}
              fill={mark ? "currentColor" : "none"}
              className={mark ? "marked" : undefined}
              strokeWidth={name === "Move" ? 1.5 : 2}
              aria-hidden={true}
            />
            <span>{name}</span>
          </button>
        );
      }),
    ),
  );
  return refs.every(
    ({ current }, i) =>
      current === document.querySelectorAll("svg")[i] && current !== null,
  );
};
window.end = () => {
  flushSync(() => root.unmount());
  return [calls, refs.every((r) => r.current === null)];
};
window.update(16);

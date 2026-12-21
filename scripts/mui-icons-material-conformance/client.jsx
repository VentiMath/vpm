import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
const root = createRoot(document.getElementById("root"));
const refs = Object.fromEntries(
  Object.keys(icons).map((n) => [n, React.createRef()]),
);
let count = 0;
window.update = (large = false) => {
  flushSync(() =>
    root.render(
      Object.entries(icons).map(([name, Icon], i) => (
        <button key={name} aria-label={name} onClick={() => count++}>
          <Icon
            ref={refs[name]}
            color={i % 3 === 0 ? "primary" : "inherit"}
            titleAccess={i % 2 ? name : undefined}
            fontSize={large ? "large" : i % 3 === 0 ? "small" : "medium"}
            sx={{ mr: 0.5 }}
            data-icon={name}
          />
          <span>{name}</span>
        </button>
      )),
    ),
  );
  return Object.values(refs).every(
    ({ current }, i) => current === document.querySelectorAll("svg")[i],
  );
};
window.countClicks = () => count;
window.detach = () => {
  flushSync(() => root.unmount());
  return Object.values(refs).every((r) => r.current === null);
};
window.mounted = window.update();

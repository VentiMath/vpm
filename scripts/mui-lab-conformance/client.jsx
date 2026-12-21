import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Scene, makeTheme } from "./scene.jsx";
const host = document.querySelector("#root");
let root;
window.draw = (props) => {
  const tree = (
    <React.StrictMode>
      <Scene
        theme={makeTheme(props)}
        {...props}
        rootRef={(node) => {
          window.grid = node;
        }}
      />
    </React.StrictMode>
  );
  if (!root && host.hasChildNodes()) {
    root = hydrateRoot(host, tree);
    return;
  }
  root ??= createRoot(host);
  flushSync(() => root.render(tree));
};
window.stopLab = () => root.unmount();

import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Scene } from "./scene.jsx";
const root = createRoot(document.getElementById("root"));
let n = 0;
window.show = (opts) => {
  window.events = [];
  flushSync(() =>
    root.render(
      <React.StrictMode>
        <Scene
          {...opts}
          key={++n}
          record={(event, date) =>
            window.events.push([event, date?.toISOString() ?? null])
          }
        />
      </React.StrictMode>,
    ),
  );
};
window.finish = () => root.unmount();

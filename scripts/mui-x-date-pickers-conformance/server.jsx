import React from "react";
import { renderToString } from "react-dom/server";
import { Scene } from "./scene.jsx";
export const render = (opts) => renderToString(<Scene {...opts} />);

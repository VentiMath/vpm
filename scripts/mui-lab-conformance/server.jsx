import React from "react";
import { renderToString } from "react-dom/server";
import { Scene, makeTheme, Feed, Grid } from "./scene.jsx";
const theme = makeTheme();
export const render = (props) =>
  renderToString(<Scene theme={theme} {...props} />);
export const bare = (props) =>
  renderToString(
    props.view === "feed" ? <Feed {...props} /> : <Grid {...props} />,
  );

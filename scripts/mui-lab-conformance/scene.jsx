import React from "react";
import { ThemeProvider, createTheme } from "@theme";
import Masonry from "lab/Masonry";
import Timeline from "lab/Timeline";
import TimelineItem from "lab/TimelineItem";
import TimelineDot from "lab/TimelineDot";
import TimelineConnector from "lab/TimelineConnector";
import TimelineSeparator from "lab/TimelineSeparator";
import TimelineContent from "lab/TimelineContent";
import TimelineOppositeContent from "lab/TimelineOppositeContent";
const columns = { xs: 1, sm: 2, md: 3, lg: 4, xl: 5, xxl: 6 };
const values = { xs: 0, sm: 600, md: 960, lg: 1280, xl: 1920 };
const heights = [110, 50, 90, 40, 86, 40, 63, 39, 88, 60, 75, 99];
export function makeTheme({
  dark = false,
  expanded = false,
  rtl = false,
} = {}) {
  return createTheme({
    cssVariables: true,
    spacing: "0.5rem",
    breakpoints: { values: expanded ? { ...values, xxl: 2200 } : values },
    palette: { mode: dark ? "dark" : "light" },
    direction: rtl ? "rtl" : "ltr",
  });
}
export function Grid({ items = heights.map((_, i) => i), options, rootRef }) {
  return (
    <Masonry
      ref={rootRef}
      columns={columns}
      spacing={2}
      className="my-masonry-grid flex w-full"
      {...options}
    >
      {items.map((id) => (
        <article
          data-id={id}
          key={id}
          style={{ height: heights[id % heights.length] }}
        >
          <button>{id}</button>
        </article>
      ))}
    </Masonry>
  );
}
export function Feed({
  position = "right",
  opposite = false,
  app = true,
  count = 3,
}) {
  return (
    <Timeline
      position={position}
      className="px-0 py-6"
      sx={
        app
          ? { "& .MuiTimelineItem-root:before": { display: "none" } }
          : undefined
      }
    >
      {Array.from({ length: count }, (_, id) => (
        <TimelineItem key={id}>
          {opposite && (
            <TimelineOppositeContent>Day {id}</TimelineOppositeContent>
          )}
          <TimelineSeparator>
            <TimelineDot
              color={app ? "primary" : id === 1 ? "grey" : "secondary"}
              variant={!app && id === 1 ? "outlined" : "filled"}
              className="mt-2 flex h-9 w-9 items-center justify-center"
            >
              <span>+</span>
            </TimelineDot>
            {id < count - 1 && <TimelineConnector />}
          </TimelineSeparator>
          <TimelineContent className="flex flex-col items-start pb-8">
            <span>Event {id}</span>
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
export function Scene({ theme, view, ...props }) {
  return (
    <ThemeProvider theme={theme}>
      {view !== "grid" && <Feed {...props} />}
      {view !== "feed" && <Grid {...props} />}
    </ThemeProvider>
  );
}

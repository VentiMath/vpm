import type { Ref } from "react";
import Masonry, { type MasonryProps } from "vmui-lab/Masonry";
import Timeline from "vmui-lab/Timeline";
import {
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineItem,
  TimelineOppositeContent,
  TimelineSeparator,
  type TimelineProps,
} from "vmui-lab";
declare const root: Ref<HTMLDivElement>;
const props: MasonryProps = {
  children: "notes",
  spacing: 2,
  columns: { xs: 1, sm: 2, md: 3, lg: 4, xl: 5, xxl: 6 },
  ref: root,
};
Masonry(props);
Masonry({
  component: "section",
  id: "cards",
  spacing: [1, null, 2],
  children: null,
});
const feed: TimelineProps = {
  position: "right",
  sx: { "& .MuiTimelineItem-root:before": { display: "none" } },
};
Timeline(feed);
TimelineItem({ classes: { missingOppositeContent: "compact" } });
TimelineContent({ variant: "body1", component: "a", href: "#activity" });
TimelineOppositeContent({ color: "text.secondary" });
TimelineSeparator({});
TimelineConnector({});
TimelineDot({
  color: "primary",
  variant: "filled",
  sx: (t) => ({ color: t.palette.primary.main }),
});
// @ts-expect-error A number of columns cannot be a flag.
Masonry({ children: null, columns: false });
// @ts-expect-error Timeline positions are horizontal.
Timeline({ position: "bottom" });
// @ts-expect-error Dot variants are filled and outlined.
TimelineDot({ variant: "contained" });

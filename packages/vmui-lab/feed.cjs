"use strict";
const React = require("react");
const Typography = require("vmui-material/Typography").default;
const {
  slots,
  root,
  upper,
  positions: positionSlots,
} = require("./shared.cjs");
const h = React.createElement;
const Direction = React.createContext("right");
const positions = [...positionSlots.values()];
const classes = {};

function component(name, tag, rules, keys = [], resolve, context = false) {
  const api = slots(name, keys);
  Object.assign(classes, api.exports);
  const Root = root(name, tag, rules);
  const usePosition = keys.includes("positionLeft");
  const View = React.forwardRef((input, ref) => {
    const props = api.defaults(input);
    const inherited = React.useContext(Direction);
    const {
      classes: unused,
      className,
      position,
      children,
      component,
      ...pass
    } = props;
    const side = position ?? inherited;
    const active = usePosition
      ? [positionSlots.get(side) ?? "positionRight"]
      : [];
    const state = { ...props, position: side, labSlots: active };
    if (resolve) resolve(state, pass);
    const element = h(
      Root,
      {
        ...pass,
        ...(tag === Typography
          ? { component: component ?? "div" }
          : { as: component }),
        ref,
        ownerState: state,
        className: api.classes(props, active),
      },
      children,
    );
    return context ? h(Direction.Provider, { value: side }, element) : element;
  });
  View.displayName = name;
  return View;
}
const Timeline = component(
  "Timeline",
  "ul",
  {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    padding: "6px 16px",
  },
  positions,
  null,
  true,
);
const TimelineSeparator = component("TimelineSeparator", "div", {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  flex: 0,
});
const TimelineConnector = component(
  "TimelineConnector",
  "span",
  ({ theme }) => ({
    width: 2,
    flexGrow: 1,
    backgroundColor: (theme.vars ?? theme).palette.grey[400],
  }),
);
const text =
  (opposite) =>
  ({ ownerState: s }) => ({
    flex: 1,
    padding: "6px 16px",
    textAlign: (s.position === "left") !== opposite ? "right" : "left",
  });
const TimelineContent = component(
  "TimelineContent",
  Typography,
  text(false),
  positions,
);
const TimelineOppositeContent = component(
  "TimelineOppositeContent",
  Typography,
  text(true),
  positions,
);
TimelineOppositeContent.muiName = "TimelineOppositeContent";

function oppositeChild(children) {
  let found = false;
  React.Children.forEach(children, (node) => {
    if (!React.isValidElement(node)) return;
    if (node.type === React.Fragment)
      found ||= oppositeChild(node.props.children);
    else if (
      node.type === TimelineOppositeContent ||
      node.type?.muiName === "TimelineOppositeContent"
    )
      found = true;
  });
  return found;
}
const TimelineItem = component(
  "TimelineItem",
  "li",
  ({ ownerState: s }) => {
    const styles = {
      display: "flex",
      position: "relative",
      listStyle: "none",
      minHeight: 70,
    };
    if (s.missingOppositeContent)
      styles["&::before"] = { content: '""', flex: 1, padding: "6px 16px" };
    if (s.position === "left") styles.flexDirection = "row-reverse";
    if (s.position === "alternate" || s.position === "alternate-reverse") {
      const parity = s.position === "alternate" ? "even" : "odd";
      styles["&:nth-of-type(" + parity + ")"] = {
        flexDirection: "row-reverse",
        "& .MuiTimelineContent-root": { textAlign: "right" },
        "& .MuiTimelineOppositeContent-root": { textAlign: "left" },
      };
    }
    return styles;
  },
  [...positions, "missingOppositeContent"],
  (s) => {
    s.missingOppositeContent = !oppositeChild(s.children);
    if (s.missingOppositeContent) s.labSlots.push("missingOppositeContent");
  },
  true,
);

const TimelineDot = component(
  "TimelineDot",
  "span",
  ({ theme, ownerState: s }) => {
    const palette = (theme.vars ?? theme).palette;
    const grey = s.color === "grey";
    const tone = grey ? palette.grey[400] : palette[s.color]?.main;
    const filled = s.variant === "filled";
    return {
      display: "flex",
      alignSelf: "baseline",
      padding: 4,
      margin: "11.5px 0",
      borderRadius: "50%",
      border: "2px solid transparent",
      ...(filled
        ? {
            backgroundColor: tone,
            color: grey
              ? palette.background.paper
              : palette[s.color]?.contrastText,
            boxShadow: (theme.vars ?? theme).shadows[1],
          }
        : { borderColor: tone }),
    };
  },
  [
    "filled",
    "outlined",
    "filledPrimary",
    "outlinedPrimary",
    "filledGrey",
    "outlinedGrey",
    "filledSecondary",
    "outlinedSecondary",
  ],
  (s, pass) => {
    s.color ??= "grey";
    s.variant ??= "filled";
    s.labSlots.push(s.variant, s.variant + upper(s.color));
    delete pass.color;
    delete pass.variant;
  },
);
module.exports = {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineDot,
  TimelineContent,
  TimelineOppositeContent,
  TimelineConnector,
  ...classes,
};

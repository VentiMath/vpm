"use strict";
const React = require("react");
const { styled } = require("vmui-material/styles");
const { useAdapter } = require("./locale.cjs");
const {
  valid,
  midnight,
  sameDay,
  plusDays,
  daysIn,
  shift,
  error,
  clamp,
  wall,
  selectDay,
} = require("./dates.cjs");
const h = React.createElement;
const sequence = (n) => Array.from({ length: n }, (_, i) => i);
const pad = (n) => String(n).padStart(2, "0");
const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const Surface = styled("div")(({ theme }) => {
  const p = (theme.vars ?? theme).palette;
  return {
    font: "inherit",
    fontSize: 14,
    color: p.text.primary,
    fontVariantNumeric: "tabular-nums",
    "& *": { boxSizing: "border-box" },
    "& button": {
      font: "inherit",
      color: "inherit",
      background: "transparent",
      border: 0,
      borderRadius: 8,
      cursor: "pointer",
      minHeight: 36,
      padding: "4px 8px",
      lineHeight: "20px",
    },
    "& button:disabled": { color: p.text.disabled, cursor: "default" },
    "& button:enabled:hover": { backgroundColor: p.action.hover },
    "& button:focus-visible": {
      outline: "2px solid currentColor",
      outlineOffset: -3,
    },
    "& button[aria-current=date]": { border: "1px solid " + p.primary.main },
    "& button[aria-selected=true]": {
      backgroundColor: p.primary.main,
      color: p.primary.contrastText,
    },
    "& button[aria-selected=true]:enabled:hover": {
      backgroundColor: p.primary.dark,
    },
    "& .vx-body": { display: "flex", alignItems: "stretch" },
    "& .vx-calendar": {
      width: 320,
      maxWidth: "100%",
      padding: "10px 14px 14px",
    },
    "& .vx-header,& .vx-actions,& .vx-tabs": {
      display: "flex",
      alignItems: "center",
      gap: 4,
    },
    "& .vx-header": { marginBottom: 6 },
    "& .vx-header button:first-of-type": {
      fontWeight: 600,
      marginInlineEnd: "auto",
    },
    "& .vx-header button+button": {
      fontSize: 24,
      width: 36,
      borderRadius: "50%",
    },
    "& .vx-week": {
      display: "grid",
      gridTemplateColumns: "repeat(7,1fr)",
      justifyItems: "center",
      alignItems: "center",
      minHeight: 38,
    },
    "& [role=columnheader]": { fontSize: 12, color: p.text.secondary },
    "& [role=gridcell]": {
      width: "min(36px,100%)",
      borderRadius: "50%",
      padding: 0,
    },
    "& .vx-clock": {
      display: "flex",
      height: 320,
      borderInlineStart: "1px solid " + p.divider,
      padding: "8px 4px",
      flex: "1 0 auto",
    },
    "& .vx-clock [role=listbox]": {
      minWidth: 56,
      flex: 1,
      overflowY: "auto",
      overscrollBehavior: "contain",
      scrollbarWidth: "thin",
      padding: "2px 4px",
    },
    "& .vx-clock button": {
      display: "block",
      width: "100%",
      minHeight: 40,
      marginBottom: 3,
    },
    "& .vx-years": {
      height: 264,
      display: "grid",
      gridTemplateColumns: "repeat(3,1fr)",
      gap: 8,
      overflowY: "auto",
    },
    "& .vx-tabs": {
      padding: "8px 14px",
      justifyContent: "space-between",
      borderBottom: "1px solid " + p.divider,
    },
    "& .vx-tabs button[aria-pressed=true]": {
      backgroundColor: p.action.selected,
    },
    "& .vx-actions": {
      borderTop: "1px solid " + p.divider,
      justifyContent: "flex-end",
      padding: 8,
    },
    "& .vx-actions button, & .vx-tabs button": {
      fontWeight: 600,
      color: p.primary.main,
      minWidth: 64,
    },
    "& .vx-actions button:disabled": { color: p.text.disabled },
    "& [role=alert]": { padding: "0 16px 8px", color: p.error.main },
    "&[data-mobile]": { width: 320, maxWidth: "100%" },
    "&[data-mobile] .vx-clock": { border: 0 },
    "&[data-mobile] .vx-calendar": { paddingInline: 8 },
    "&[data-mobile] .vx-week": { minHeight: 40 },
  };
});
function focus(el) {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
}
function Calendar({
  value,
  range,
  select,
  cursor,
  go,
  years,
  setYears,
  today,
}) {
  const adapter = useAdapter();
  const y = cursor.getFullYear(),
    m = cursor.getMonth(),
    first = new Date(y, m, 1);
  const title = adapter.formatByString(first, "MMMM yyyy");
  const offset = first.getDay(),
    count = daysIn(y, m);
  const allowed = (day) => day >= range.first && day <= range.last;
  function move(event, day) {
    const delta = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -day.getDay(),
      End: 6 - day.getDay(),
    };
    let next;
    if (Object.hasOwn(delta, event.key)) next = plusDays(day, delta[event.key]);
    else if (event.key === "PageDown" || event.key === "PageUp")
      next = shift(
        day,
        (event.key === "PageDown" ? 1 : -1) * (event.shiftKey ? 12 : 1),
      );
    else return;
    event.preventDefault();
    go(clamp(next, range), true);
  }
  const rows = sequence(Math.ceil((offset + count) / 7)).map((r) =>
    h(
      "div",
      { role: "row", className: "vx-week", key: r },
      sequence(7).map((c) => {
        const n = r * 7 + c - offset + 1;
        if (n < 1 || n > count)
          return h("span", { key: c, "aria-hidden": true });
        const day = new Date(y, m, n);
        return h(
          "button",
          {
            type: "button",
            key: c,
            role: "gridcell",
            disabled: !allowed(day),
            "aria-selected": sameDay(day, value),
            "aria-current": sameDay(day, today) ? "date" : undefined,
            tabIndex: sameDay(day, cursor) ? 0 : -1,
            onFocus: () => go(day, false),
            onKeyDown: (e) => move(e, day),
            onClick: () => select(day),
          },
          n,
        );
      }),
    ),
  );
  const firstYear = range.first.getFullYear();
  const yearView = () =>
    h(
      "div",
      { role: "listbox", "aria-label": "Year", className: "vx-years" },
      sequence(Math.max(0, range.last.getFullYear() - firstYear + 1)).map(
        (i) => {
          const year = i + firstYear;
          return h(
            "button",
            {
              type: "button",
              role: "option",
              key: year,
              "aria-selected": year === y,
              tabIndex: year === y ? 0 : -1,
              onKeyDown: (e) => navigate(e, 3),
              onClick: () => {
                go(clamp(shift(cursor, 12 * (year - y)), range), true);
                setYears(false);
              },
            },
            year,
          );
        },
      ),
    );
  return h(
    "div",
    { className: "vx-calendar" },
    h(
      "div",
      { className: "vx-header" },
      h(
        "button",
        {
          type: "button",
          "aria-live": "polite",
          "aria-label": years
            ? "Switch to calendar view"
            : "Switch to year view",
          onClick: () => setYears(!years),
        },
        title,
        " ▾",
      ),
      !years &&
        [-1, 1].map((d) =>
          h(
            "button",
            {
              key: d,
              type: "button",
              "aria-label": d < 0 ? "Previous month" : "Next month",
              disabled:
                d < 0
                  ? first <= range.first
                  : new Date(y, m + 1, 1) > range.last,
              onClick: () => go(clamp(shift(cursor, d), range), false),
            },
            d < 0 ? "‹" : "›",
          ),
        ),
    ),
    years
      ? yearView()
      : h(
          "div",
          { role: "grid", "aria-label": title },
          h(
            "div",
            { role: "row", className: "vx-week" },
            weekdays.map((day) =>
              h(
                "span",
                { key: day, role: "columnheader", "aria-label": day },
                day[0],
              ),
            ),
          ),
          rows,
        ),
  );
}

function navigate(event, columns = 1) {
  const { key, currentTarget: target } = event;
  const items = Array.from(
    target.parentNode.querySelectorAll("button:enabled"),
  );
  const i = items.indexOf(target);
  const keys = {
    ArrowLeft: i - 1,
    ArrowRight: i + 1,
    ArrowDown: i + columns,
    ArrowUp: i - columns,
    Home: 0,
    End: items.length - 1,
  };
  if (!Object.hasOwn(keys, key)) return;
  event.preventDefault();
  const next = items[keys[key]];
  if (next) {
    target.tabIndex = -1;
    next.tabIndex = 0;
    focus(next);
  }
}
function Clock({ base, value, range, choose, step }) {
  const hour = base.getHours(),
    minute = base.getMinutes();
  const list = (name, options, index, change) => {
    const choices = options.map((label, i) => {
      const date = change(i);
      return { label, date, disabled: !!error(date, range) };
    });
    const active =
      choices[index] && !choices[index].disabled
        ? index
        : choices.findIndex((c) => !c.disabled);
    return h(
      "div",
      { role: "listbox", "aria-label": "Select " + name },
      choices.map(({ label, date, disabled }, i) =>
        h(
          "button",
          {
            type: "button",
            role: "option",
            key: label,
            tabIndex: i === active ? 0 : -1,
            disabled,
            "aria-selected": valid(value) && index === i,
            onKeyDown: (e) => navigate(e),
            onClick: () => choose(date),
          },
          label,
        ),
      ),
    );
  };
  return h(
    "div",
    { className: "vx-clock" },
    list(
      "hours",
      sequence(12).map((i) => pad(i || 12)),
      hour % 12,
      (i) => wall(base, base, i + (hour >= 12 ? 12 : 0)),
    ),
    list(
      "minutes",
      sequence(Math.ceil(60 / step)).map((i) => pad(i * step)),
      minute / step,
      (i) => wall(base, base, hour, i * step),
    ),
    list("meridiem", ["AM", "PM"], hour >= 12 ? 1 : 0, (i) =>
      wall(base, base, (hour % 12) + 12 * i),
    ),
  );
}

function Panel({ value, range, now, choose, finish, mobile, actions, step }) {
  const adapter = useAdapter();
  const ref = React.useRef(null);
  const start = valid(value) ? value : now;
  const [cursor, setCursor] = React.useState(() =>
    clamp(midnight(start), range),
  );
  const [years, setYears] = React.useState(false);
  const [clock, setClock] = React.useState(false);
  const [issue, setIssue] = React.useState("");
  const [target, setTarget] = React.useState("grid");
  const base = valid(value) ? value : selectDay(cursor, null, range);
  function go(day, move) {
    setCursor(day);
    if (move) setTarget("grid");
  }
  React.useEffect(() => {
    const root = ref.current;
    for (const item of root.querySelectorAll(
      ".vx-clock [aria-selected=true]",
    )) {
      item.parentNode.scrollTop =
        item.offsetTop - item.parentNode.offsetTop - 80;
    }
  }, [clock, years, mobile]);
  React.useEffect(() => {
    if (!target) return;
    const selector =
      target === "clock"
        ? ".vx-clock button"
        : target === "year"
          ? ".vx-years button"
          : "[role=gridcell]";
    const el = ref.current.querySelector(selector + '[tabindex="0"]:enabled');
    focus(el);
    setTarget(null);
  }, [target]);
  function select(day) {
    // A reminder may have been open for several minutes before the click.
    const current = range.now ? new Date() : null;
    const next = selectDay(day, value, { ...range, now: current });
    if (current && next < current) {
      setIssue("Choose a date that has not passed.");
      return;
    }
    if (!valid(next)) {
      setIssue(
        "That time does not exist on this date. Choose another time first.",
      );
      return;
    }
    setIssue("");
    go(day, false);
    choose(next);
    if (!mobile) setTarget("clock");
  }
  function switchView(next) {
    setYears(false);
    setClock(next);
    setTarget(next ? "clock" : "grid");
  }
  function pickTime(date) {
    if (range.now && date < new Date()) {
      setIssue("Choose a later time.");
      return;
    }
    setIssue("");
    choose(date);
  }
  const buttons = actions ?? ["cancel", mobile && !clock ? "next" : "accept"];
  const labels = {
    clear: "Clear",
    today: "Today",
    cancel: "Cancel",
    next: "Next",
    accept: "OK",
  };
  return h(
    Surface,
    { ref, "data-mobile": mobile ? "" : undefined },
    mobile &&
      h(
        "div",
        { className: "vx-tabs" },
        h(
          "button",
          {
            type: "button",
            "aria-pressed": !clock,
            "aria-label": "Pick date",
            onClick: () => switchView(false),
          },
          adapter.formatByString(base, "MMM d, yyyy"),
        ),
        h(
          "button",
          {
            type: "button",
            "aria-pressed": clock,
            "aria-label": "Pick time",
            onClick: () => switchView(true),
          },
          adapter.formatByString(base, "hh:mm a"),
        ),
      ),
    h(
      "div",
      { className: "vx-body" },
      (!mobile || !clock) &&
        h(Calendar, {
          range,
          value,
          cursor,
          go,
          select,
          today: now,
          years,
          setYears: (next) => {
            setYears(next);
            setTarget(next ? "year" : "grid");
          },
        }),
      (!mobile || clock) &&
        h(Clock, { base, value, range, step, choose: pickTime }),
    ),
    issue && h("div", { role: "alert" }, issue),
    h(
      "div",
      { className: "vx-actions" },
      buttons.map((action) =>
        h(
          "button",
          {
            type: "button",
            key: action,
            disabled:
              action === "accept"
                ? !!error(value, range)
                : action === "today"
                  ? !!error(now, range)
                  : false,
            onClick: () =>
              action === "next" ? switchView(true) : finish(action),
          },
          labels[action],
        ),
      ),
    ),
  );
}
module.exports = { Panel };

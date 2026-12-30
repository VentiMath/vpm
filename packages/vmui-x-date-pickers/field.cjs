"use strict";
const React = require("react");
const { daysIn } = require("./dates.cjs");
const h = React.createElement;
const units = ["Month", "Day", "Year", "Hour", "Minute", "Period"];
const placeholders = ["MM", "DD", "YYYY", "hh", "mm", "aa"];
const separators = ["/", "/", " ", ":", " ", ""];
const parts =
  /^(\d{2}|MM)\/(\d{2}|DD)\/(\d{4}|YYYY) (\d{2}|hh):(\d{2}|mm) (AM|PM|aa)$/;
const join = (values) => values.map((v, i) => v + separators[i]).join("");
const FieldContext = React.createContext(null);

// The control submits one native value. At rest each section is adjustable.
// Enter or typing switches to the same text input used for full-date paste.
const DateField = React.forwardRef(function DateField(props, ref) {
  const { commit, changeText, range, name } = React.useContext(FieldContext);
  const [typing, setTyping] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const values = parts.exec(props.value)?.slice(1);
  const segmented = values && !props.disabled && !props.readOnly && !typing;
  const input = h("input", {
    ...props,
    ref,
    // The group is one tab stop. F2/Enter switches to native editing.
    tabIndex: segmented ? -1 : props.tabIndex,
    onFocus: (event) => {
      setTyping(true);
      props.onFocus?.(event);
    },
    onBlur: (event) => {
      setTyping(false);
      props.onBlur?.(event);
    },
    style: {
      ...props.style,
      gridArea: "1 / 1",
      ...(segmented && { opacity: 0 }),
    },
  });
  let row;
  if (segmented) {
    const [month, , year] = values;
    const lastDay =
      Number(month) && Number(year) ? daysIn(+year, +month - 1) : 31;
    const minima = [1, 1, range.first.getFullYear(), 1, 0, 0];
    const maxima = [12, lastDay, range.last.getFullYear(), 12, 59, 1];
    const cells = values.map((part, i) => {
      const min = minima[i],
        max = maxima[i];
      const n =
        part === placeholders[i]
          ? undefined
          : i === 5
            ? Number(part === "PM")
            : +part;
      function typeInSection(cell, replacement) {
        const native = cell.parentElement.nextElementSibling;
        const start = join(values.slice(0, i)).length;
        native.focus();
        if (replacement === undefined) {
          native.setSelectionRange(start, start + part.length);
        } else {
          native.setRangeText(replacement, start, start + part.length, "end");
          changeText(native.value);
        }
      }
      function keydown(event) {
        const key = event.key;
        const cell = event.currentTarget;
        if (event.altKey && key === "ArrowDown")
          return props.onKeyDown?.(event);
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (key === "ArrowRight" || key === "ArrowLeft") {
          event.preventDefault();
          const cells = cell.parentElement.querySelectorAll(
            '[role="spinbutton"]',
          );
          cells[
            (i + (key === "ArrowRight" ? 1 : -1) + values.length) %
              values.length
          ].focus();
          return;
        }
        if (key === "Enter" || key === "F2" || /^\d$/.test(key)) {
          event.preventDefault();
          typeInSection(cell, key.length === 1 ? key : undefined);
          return;
        }
        let next;
        switch (key) {
          case "Backspace":
          case "Delete":
            break;
          case "Home":
            next = min;
            break;
          case "End":
            next = max;
            break;
          case "ArrowUp":
            next = n === undefined || n >= max ? min : n + 1;
            break;
          case "ArrowDown":
            next = n === undefined || n <= min ? max : n - 1;
            break;
          case "a":
          case "A":
          case "p":
          case "P":
            if (i !== 5) return;
            next = Number(key.toLowerCase() === "p");
            break;
          default:
            return;
        }
        event.preventDefault();
        const fields = values.slice();
        fields[i] =
          next === undefined
            ? placeholders[i]
            : i === 5
              ? next
                ? "PM"
                : "AM"
              : String(next).padStart(part.length, "0");
        if ((i === 0 || i === 2) && +fields[0] && +fields[2] && +fields[1]) {
          fields[1] = String(
            Math.min(+fields[1], daysIn(+fields[2], +fields[0] - 1)),
          ).padStart(2, "0");
        }
        commit(join(fields));
      }
      return h(
        React.Fragment,
        { key: units[i] },
        h(
          "span",
          {
            role: "spinbutton",
            tabIndex: i === active ? 0 : -1,
            "aria-label": units[i],
            "aria-valuemin": min,
            "aria-valuemax": max,
            "aria-valuenow": n,
            "aria-valuetext": n === undefined ? "Empty" : part,
            "aria-invalid": props["aria-invalid"],
            "aria-describedby": props["aria-describedby"],
            onKeyDown: keydown,
            onFocus: () => setActive(i),
            onClick: (e) => e.currentTarget.focus(),
            onDoubleClick: (e) => typeInSection(e.currentTarget),
            style: { cursor: "text" },
          },
          part,
        ),
        separators[i],
      );
    });
    row = h(
      "span",
      {
        className: props.className,
        role: "group",
        "aria-label": name,
        onPaste: (event) => {
          const text = event.clipboardData.getData("text/plain").trim();
          if (!text) return;
          event.preventDefault();
          event.currentTarget.nextElementSibling.focus();
          changeText(text);
        },
        style: {
          gridArea: "1 / 1",
          zIndex: 1,
          whiteSpace: "pre",
          overflowX: "auto",
          scrollbarWidth: "none",
          fontVariantNumeric: "tabular-nums",
        },
      },
      cells,
    );
  }
  return h(
    "span",
    {
      style: {
        display: "grid",
        gridTemplateColumns: "minmax(0,1fr)",
        flex: 1,
        minWidth: 0,
      },
    },
    row,
    input,
  );
});
module.exports = { DateField, FieldContext };

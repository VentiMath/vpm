"use strict";
const React = require("react");
const TextField = require("vmui-material/TextField").default;
const IconButton = require("vmui-material/IconButton").default;
const Popover = require("vmui-material/Popover").default;
const Dialog = require("vmui-material/Dialog").default;
const useMediaQuery = require("vmui-material/useMediaQuery").default;
const { useAdapter } = require("./locale.cjs");
const { Panel } = require("./panel.cjs");
const { valid, same, error, bounds } = require("./dates.cjs");
const h = React.createElement;

const calendar = h(
  "svg",
  {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    "aria-hidden": true,
  },
  h("rect", { x: 3, y: 5, width: 18, height: 16, rx: 3 }),
  h("path", { d: "M3 10h18 M8 3v4 M16 3v4 M7 14h3 M13 14h3 M7 17h3" }),
);
const formatHint = "MM/DD/YYYY hh:mm AM";
const messages = {
  invalidDate: "Enter a valid local date and time.",
  minDate: "Choose a later date.",
  maxDate: "Choose an earlier date.",
  disablePast: "Choose a time that has not passed.",
};
const steps = (value) =>
  Number.isInteger(value) && value >= 1 && value <= 60 ? value : 5;
const layout =
  typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;

const DateTimePicker = React.forwardRef(function DateTimePicker(props, ref) {
  const {
    value: controlled,
    defaultValue = null,
    onChange,
    onAccept,
    open: openProp,
    onOpen,
    onClose,
    disabled = false,
    readOnly = false,
    slotProps = {},
    className,
    label,
    name,
    inputRef,
    sx,
    desktopModeMediaQuery = "@media (pointer: fine)",
    timeSteps,
  } = props;
  const adapter = useAdapter();
  const [local, setLocal] = React.useState(defaultValue);
  const value = controlled === undefined ? local : controlled;
  const [visible, setVisible] = React.useState(false);
  const open = (openProp ?? visible) && !disabled && !readOnly;
  const anchor = React.useRef(null);
  const previous = React.useRef(value);
  const fine = useMediaQuery(desktopModeMediaQuery, { defaultMatches: true });
  const wide = useMediaQuery("(min-width: 540px)", { defaultMatches: true });
  const desktop = fine && wide;
  const id = React.useId();
  const [draft, setDraft] = React.useState(null);
  const [problem, setProblem] = React.useState(null);
  const formatted = adapter.field(value);
  const now = new Date();
  const range = bounds(props, now);
  const field = slotProps.textField ?? {};
  const title = label ?? field.label;
  const titleText = typeof title === "string" ? title : "Date and time";
  const fieldLabel = titleText + (valid(value) ? ", " + formatted : "");
  const issue =
    problem ?? (draft === null && valid(value) ? error(value, range) : null);
  const html = field.slotProps?.htmlInput ?? field.inputProps;
  const input = field.slotProps?.input ?? field.InputProps;

  layout(() => {
    if (!open) previous.current = value;
  }, [open, value]);
  React.useEffect(() => {
    setDraft(null);
    setProblem(null);
  }, [formatted]);

  function publish(next) {
    setProblem(null);
    setDraft(null);
    if (same(next, value)) return;
    if (controlled === undefined) setLocal(next);
    onChange?.(next, { validationError: null });
  }
  function finish(action) {
    const next =
      action === "cancel"
        ? previous.current
        : action === "clear"
          ? null
          : action === "today"
            ? new Date()
            : value;
    if (action === "accept" && error(next, bounds(props, new Date()))) return;
    if (action === "today" && error(next, bounds(props, next))) return;
    if (
      action === "clear" ||
      action === "today" ||
      (action === "cancel" && (!next || valid(next)))
    )
      publish(next);
    if (
      action !== "cancel" &&
      !same(next, previous.current) &&
      (!next || valid(next))
    )
      onAccept?.(next, { validationError: null });
    if (openProp === undefined) setVisible(false);
    onClose?.();
  }
  function start() {
    if (disabled || readOnly || open) return;
    setProblem(null);
    setDraft(null);
    if (openProp === undefined) setVisible(true);
    onOpen?.();
  }
  function commit() {
    if (draft === null) return;
    const next = adapter.read(draft, value);
    const failure = error(next, bounds(props, new Date()));
    if (failure) {
      setProblem(failure);
      return;
    }
    publish(next);
  }
  function keys(event) {
    html?.onKeyDown?.(event);
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      disabled ||
      readOnly
    )
      return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (draft === null) start();
      else commit();
    } else if (event.key === "ArrowDown" && event.altKey) {
      event.preventDefault();
      start();
    } else if (event.key === "Escape" && draft !== null) {
      event.preventDefault();
      event.stopPropagation();
      setProblem(null);
      setDraft(null);
    }
  }
  const opener = h(
    IconButton,
    {
      type: "button",
      size: "small",
      disabled: disabled || readOnly,
      "aria-label": "Choose date, " + fieldLabel,
      "aria-haspopup": "dialog",
      "aria-expanded": open,
      "aria-controls": open ? id : undefined,
      onClick: start,
    },
    calendar,
  );
  const { startAdornment, ...fieldProps } = field;
  const box = h(TextField, {
    ...fieldProps,
    ref,
    label: title,
    name: name ?? field.name,
    inputRef: inputRef ?? field.inputRef,
    disabled,
    autoComplete: "off",
    className: [className, field.className].filter(Boolean).join(" "),
    sx: sx ?? field.sx,
    error: !!issue || field.error,
    helperText: messages[issue] ?? field.helperText,
    placeholder: formatHint,
    value: draft ?? formatted,
    onChange: (e) => {
      setDraft(e.target.value);
      setProblem(null);
    },
    onBlur: (e) => {
      commit();
      field.onBlur?.(e);
    },
    slotProps: {
      ...field.slotProps,
      input: {
        ...input,
        ref: anchor,
        startAdornment: startAdornment ?? input?.startAdornment,
        endAdornment: opener,
        readOnly,
      },
      htmlInput: {
        "aria-label": title ? undefined : titleText,
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        ...html,
        readOnly: readOnly || !desktop,
        onClick: (e) => {
          html?.onClick?.(e);
          if (!desktop && !e.defaultPrevented) start();
        },
        onKeyDown: keys,
      },
    },
  });
  if (!open) return h(React.Fragment, null, box, null);
  const body = h(Panel, {
    value,
    now,
    range,
    choose: publish,
    finish,
    mobile: !desktop,
    actions: slotProps.actionBar?.actions,
    step: steps(timeSteps?.minutes),
  });
  const paper = {
    id,
    "aria-label": titleText,
    role: "dialog",
    "aria-modal": true,
    style: {
      maxWidth: "calc(100vw - 24px)",
      maxHeight: "calc(100dvh - 24px)",
      margin: 0,
    },
  };
  const dismiss = () => finish("dismiss");
  const overlay = desktop
    ? h(
        Popover,
        {
          open,
          anchorEl: slotProps.popper?.anchorEl ?? (() => anchor.current),
          anchorOrigin: { horizontal: "left", vertical: "bottom" },
          transformOrigin: { horizontal: "left", vertical: "top" },
          marginThreshold: 12,
          transitionDuration: 0,
          onClose: dismiss,
          slotProps: { paper },
        },
        body,
      )
    : h(
        Dialog,
        {
          open,
          onClose: dismiss,
          transitionDuration: 0,
          maxWidth: false,
          slotProps: { paper },
        },
        body,
      );
  return h(React.Fragment, null, box, overlay);
});
module.exports = { DateTimePicker };

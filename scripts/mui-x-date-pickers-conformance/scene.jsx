import React from "react";
import { DateTimePicker } from "picker/DateTimePicker";
import { LocalizationProvider } from "picker/LocalizationProvider";
import { AdapterDateFns } from "picker/AdapterDateFns";
import { enUS } from "date-fns/locale/en-US";
import { ThemeProvider, createTheme } from "@mui/material/styles";
const theme = createTheme({ cssVariables: true, spacing: "0.5rem" });
export function Scene({
  note = false,
  mobile = false,
  pair = false,
  record = () => {},
  initial,
  options = {},
  dark = false,
}) {
  const bell = React.useRef(null);
  const [show, setShow] = React.useState(false);
  const [value, setValue] = React.useState(() =>
    initial === null || (note && initial === undefined)
      ? null
      : new Date(initial ?? "2028-02-14T13:35:17.123"),
  );
  const end = new Date(2028, 1, 24, 17, 10);
  const layout = mobile ? "@media (max-width: 0px)" : "@media (min-width: 0px)";
  const input = { textField: { size: "small", variant: "outlined" } };
  const slots = note
    ? {
        textField: { className: "hidden" },
        actionBar: { actions: ["clear", "today"] },
        popper: { anchorEl: () => bell.current },
      }
    : input;
  return (
    <ThemeProvider
      theme={dark ? createTheme({ palette: { mode: "dark" } }) : theme}
    >
      <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enUS}>
        {note && (
          <span ref={bell}>
            <button type="button" onClick={() => setShow(true)}>
              Set Reminder
            </button>
          </span>
        )}
        <DateTimePicker
          {...(note
            ? { open: show, disablePast: true }
            : {
                maxDate: end,
                label: "Start",
                className: "flex min-w-0 flex-auto",
              })}
          value={value}
          onChange={(v, context) => {
            record("change", v, context?.validationError);
            setValue(v);
            if (note) setShow(false);
          }}
          onAccept={(v) => record("accept", v)}
          onClose={() => {
            record("close");
            setShow(false);
          }}
          slotProps={slots}
          desktopModeMediaQuery={layout}
          reduceAnimations
          {...options}
        />
        {pair && (
          <DateTimePicker
            label="End"
            slotProps={input}
            desktopModeMediaQuery={layout}
            minDate={value}
            value={end}
            reduceAnimations
          />
        )}
      </LocalizationProvider>
    </ThemeProvider>
  );
}

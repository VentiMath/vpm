# vmui-x-date-pickers

A local date and time picker for VentiMath calendar events and note reminders.
The public surface covers the application's uses of MUI X 8.7.0 and 9.20.0.
It shares the app's React, `vmui-material` and `vdate-fns` instances.

```tsx
import { AdapterDateFns } from "vmui-x-date-pickers/AdapterDateFns";
import { LocalizationProvider } from "vmui-x-date-pickers/LocalizationProvider";
import { DateTimePicker } from "vmui-x-date-pickers/DateTimePicker";
import { enUS } from "vdate-fns/locale/en-US";

<LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enUS}>
  <DateTimePicker
    label="Start"
    value={start}
    maxDate={end}
    onChange={setStart}
    slotProps={{ textField: { size: "small", variant: "outlined" } }}
  />
</LocalizationProvider>
```

The same named exports are available from the package root. Use a local
`Date` or `null` as the value. Convert dates to ISO strings at the storage
boundary. `minDate` and `maxDate` include the entire local day. If a start
and end fall on the same day, the caller still owns their time ordering.

## Interaction

- Desktop has keyboard-editable date and time sections. Left and Right move
  between sections. Up and Down adjust a value, Home and End select its
  extremes, and Delete or Backspace clears it. Changing a month or year
  clamps the day to the last valid day.
- Enter or F2 in a section switches to text entry. Type or paste
  `MM/DD/YYYY hh:mm AM` and press Enter or leave the field to commit.
  Escape discards an uncommitted text edit. Alt+Down opens the popup.
  Arrow keys move between days, Home and End move
  within the week, and Page Up and Page Down move by month. Hold Shift for
  years. A month heading opens year selection.
- Touch and narrow layouts use a dialog with date and time steps. Pick a day
  and choose Next, or switch directly using the header. Time choices use
  lists on both layouts. Cancel restores the opening value. OK accepts
  changes. Escape and outside dismissal keep changes already reported.
- A reminder can hide the text field, supply `open` and `onClose`, anchor the
  popup through `slotProps.popper.anchorEl` and set
  `slotProps.actionBar.actions` to `["clear", "today"]`. Clear emits `null`
  when clearing a saved value. Today uses the current instant.

## Date handling

VentiMath saves a reminder on the first change. In both comparison versions,
selecting today's **day cell** on an empty reminder returned local midnight
even with `disablePast`. This implementation advances an elapsed same-day
choice to the current instant. Empty reminders on future days start at local
midnight. Changing the date of an existing event keeps the local time,
including seconds and milliseconds. Editing a repeated hour prefers the
original UTC offset. See [time zone guidance](../../docs/TIME-ZONES.md).

Clearing a section or committing invalid text sends `null` to `onChange`
with a `validationError` of `invalidDate`, `minDate`, `maxDate` or `disablePast`.
This clears the previous timestamp in the form. The field keeps the draft
for repair. Pass the null value back to the controlled field and keep
required actions disabled until it is valid. Clearing the entire input
reports `null` with no validation error. Invalid edits never call `onAccept`.

The field uses a native text input and desktop spinbuttons. It omits the
analog clock and MUI X's internal DOM and animation. The provider and adapter support
plain dates and en-US. Other adapters, named display zones, date-only,
time-only and range components are outside this scope.

See the [application and browser checks](../../scripts/mui-x-date-pickers-conformance)
and [server-rendering measurements](bench/results/README.md).

import { LocalizationProvider } from "vmui-x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "vmui-x-date-pickers/AdapterDateFns";
import {
  DateTimePicker,
  type DateTimePickerProps,
} from "vmui-x-date-pickers/DateTimePicker";
import { DateTimePicker as FromRoot } from "vmui-x-date-pickers";
import { enUS } from "vdate-fns/locale/en-US";
LocalizationProvider({
  dateAdapter: AdapterDateFns,
  adapterLocale: enUS,
  children: null,
});
declare const button: HTMLSpanElement;
const note: DateTimePickerProps = {
  value: null,
  disablePast: true,
  open: true,
  onClose() {},
  onChange: (v) => {
    v?.toISOString();
  },
  slotProps: {
    textField: { className: "hidden" },
    actionBar: { actions: ["clear", "today"] },
    popper: { anchorEl: () => button },
  },
};
DateTimePicker(note);
FromRoot({
  value: new Date(),
  onChange(value, { validationError }) {
    if (!validationError) value?.toISOString();
  },
  onAccept(value, { validationError }) {
    const ok: null = validationError;
    value?.toISOString();
  },
  maxDate: new Date(),
  slotProps: { textField: { size: "small", variant: "outlined" } },
});
// @ts-expect-error ISO strings must be converted at the application boundary.
DateTimePicker({ value: "2026-11-01" });
// @ts-expect-error Action IDs are constrained.
DateTimePicker({ slotProps: { actionBar: { actions: ["save"] } } });

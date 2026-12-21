"use strict";
const React = require("react");
const { format } = require("vdate-fns/format");
const { enUS } = require("vdate-fns/locale/en-US");
const { parseField, valid } = require("./dates.cjs");

class AdapterDateFns {
  constructor({ locale = enUS } = {}) {
    if (locale.code !== "en-US")
      throw new RangeError("This date adapter supports en-US.");
    this.locale = locale;
  }
  formatByString(date, pattern) {
    return format(date, pattern, { locale: this.locale });
  }
  field(date) {
    return valid(date) ? this.formatByString(date, "MM/dd/yyyy hh:mm a") : "";
  }
  read(text, reference) {
    return parseField(text, reference);
  }
}
const Context = React.createContext(null);
function LocalizationProvider({
  dateAdapter = AdapterDateFns,
  adapterLocale = enUS,
  children,
}) {
  const adapter = React.useMemo(
    () => new dateAdapter({ locale: adapterLocale }),
    [dateAdapter, adapterLocale],
  );
  return React.createElement(Context.Provider, { value: adapter }, children);
}
function useAdapter() {
  const adapter = React.useContext(Context);
  if (!adapter) throw new Error("Wrap DateTimePicker in LocalizationProvider.");
  return adapter;
}
module.exports = { LocalizationProvider, AdapterDateFns, useAdapter };

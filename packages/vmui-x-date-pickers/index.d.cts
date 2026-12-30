import type * as React from "react";
import type { Locale } from "vdate-fns";
import type { SxProps, TextFieldProps } from "vmui-material";

export class AdapterDateFns {
  constructor(options?: { locale?: Locale });
  readonly locale: Locale;
  formatByString(date: Date, pattern: string): string;
  field(date: Date | null): string;
  read(text: string, reference?: Date | null): Date;
}
export interface LocalizationProviderProps {
  children?: React.ReactNode;
  dateAdapter?: typeof AdapterDateFns;
  adapterLocale?: Locale;
}
export function LocalizationProvider(
  props: LocalizationProviderProps,
): React.ReactElement;

type Action = "clear" | "today" | "cancel" | "next" | "accept";
type FieldError = "invalidDate" | "minDate" | "maxDate" | "disablePast";
type Change<Error = FieldError> = (
  value: Date | null,
  context: { validationError: Error | null },
) => void;
export interface DateTimePickerProps {
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: Change;
  onAccept?: Change<never>;
  minDate?: Date;
  maxDate?: Date;
  disablePast?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  open?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
  className?: string;
  label?: React.ReactNode;
  name?: string;
  sx?: SxProps;
  inputRef?: React.Ref<HTMLInputElement>;
  desktopModeMediaQuery?: string;
  reduceAnimations?: boolean;
  timeSteps?: { minutes?: number };
  slotProps?: {
    textField?: Pick<
      TextFieldProps,
      | "id"
      | "label"
      | "className"
      | "helperText"
      | "fullWidth"
      | "size"
      | "InputLabelProps"
      | "error"
      | "sx"
      | "inputProps"
      | "InputProps"
    > & { variant?: "outlined" | "standard"; startAdornment?: React.ReactNode };
    actionBar?: { actions?: readonly Action[] };
    popper?: { anchorEl?: HTMLElement | null | (() => HTMLElement | null) };
  };
}
export const DateTimePicker: React.ForwardRefExoticComponent<
  DateTimePickerProps & React.RefAttributes<HTMLDivElement>
>;

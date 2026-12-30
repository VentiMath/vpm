import type { Ref } from "react";
import {
  AccountCircle,
  Apple,
  ChevronLeft,
  type SvgIconComponent,
} from "vmui-icons-material";
import AppleIcon from "vmui-icons-material/Apple";
import Next from "vmui-icons-material/ChevronRight";
import Check from "vmui-icons-material/Check";
declare const ref: Ref<SVGSVGElement>;
const icons: SvgIconComponent[] = [
  AccountCircle,
  Apple,
  AppleIcon,
  ChevronLeft,
  Next,
  Check,
];
icons[0]({ ref, titleAccess: "Account", color: "primary", sx: { mr: 1 } });
Check({ fontSize: "small", htmlColor: "#009900", "aria-hidden": true });
// @ts-expect-error The ref must point to an SVG root.
Next({ ref: { current: document.createElement("button") } });
// @ts-expect-error This app-scoped package has no catalog-wide wildcard.
import Unknown from "vmui-icons-material/UnknownIcon";

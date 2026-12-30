import { createElement, createRef } from "react";
import {
  ALargeSmall,
  ArrowLeft,
  Bell,
  Globe2,
  Mail,
  Maximize,
  Minimize,
  Moon,
  NotebookPen,
  PenLine,
  Pencil,
  Sun,
  Timer,
  ChevronLeftIcon,
  Star,
  Circle,
  X,
  XIcon,
  FilePlus2,
  PersonStanding,
  type LucideIcon,
  type LucideProps,
} from "vlucide-react";
const controls: LucideIcon[] = [
  ALargeSmall,
  ArrowLeft,
  Bell,
  Globe2,
  Mail,
  Maximize,
  Minimize,
  Moon,
  NotebookPen,
  PenLine,
  Pencil,
  Sun,
  Timer,
  ChevronLeftIcon,
  XIcon,
  X,
  FilePlus2,
  PersonStanding,
];
const props: LucideProps = {
  size: "1em",
  "aria-hidden": true,
  strokeWidth: 1.5,
};
createElement(controls[0], { ...props, ref: createRef<SVGSVGElement>() });
createElement(Star, { size: 14, fill: "currentColor", className: "cq-star" });
createElement(Circle, { size: 16, color: "green", fill: "green" });
// @ts-expect-error the root is SVG
createElement(X, { ref: createRef<HTMLButtonElement>() });
// @ts-expect-error use a number or CSS dimension
createElement(X, { size: true });
// @ts-expect-error this symbol is outside the application scope
import { UnknownIcon } from "vlucide-react";

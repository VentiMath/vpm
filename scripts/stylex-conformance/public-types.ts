import { stack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { props, attrs, type StyleXStyles } from "@stylexjs/stylex";
import type { ComponentProps } from "react";

const layout = stack({ direction: "vertical", gap: 2, crossAlign: "center" });
const composed: StyleXStyles = [layout, false, undefined];
const button: ComponentProps<typeof Button>["xstyle"] = composed;
const line: ComponentProps<typeof Text>["xstyle"] = button;
const panel: ComponentProps<typeof Stack>["xstyle"] = line;
const classes: string | undefined = props(...layout, panel).className;
const html: string | undefined = attrs(composed).class;
void classes;
void html;

import { spacingVars } from "./node_modules/@astryxdesign/core/dist/theme/tokens.stylex.js";
import { pressVars } from "./node_modules/@astryxdesign/core/dist/utils/interactionOverlay.stylex.js";
const press: string = pressVars["--astryx-press-alpha"];
const space: string = spacingVars["--spacing-2"];
props(layout, { "--press": press, "--space": space });

import colors from "vkleur";
import { $, red } from "vkleur/colors";
colors.enabled = true;
$.enabled = true;
const text: string = red(colors.gray().bold(3));
